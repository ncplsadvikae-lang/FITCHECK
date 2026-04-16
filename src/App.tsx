import { useState, ChangeEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Search, 
  Briefcase, 
  GraduationCap, 
  Award, 
  FileText, 
  CheckCircle2, 
  XCircle, 
  AlertCircle,
  Loader2,
  TrendingUp,
  BrainCircuit,
  Lightbulb,
  ArrowRight,
  RefreshCcw,
  Upload,
  FileUp,
  Download,
  Link,
  Globe,
  ShieldCheck
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { evaluateCandidate, EvaluationResult, parseResume } from "./services/geminiService";
import { extractTextFromFile } from "./lib/fileParser";
import { generateEvaluationPDF } from "./lib/pdfGenerator";

export default function App() {
  const [skills, setSkills] = useState("");
  const [experience, setExperience] = useState("");
  const [education, setEducation] = useState("");
  const [certifications, setCertifications] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [jdUrl, setJdUrl] = useState("");
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isFetchingJd, setIsFetchingJd] = useState(false);
  const [result, setResult] = useState<EvaluationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleEvaluate = async () => {
    if (!skills || !experience || !jobDescription) {
      setError("Please fill in at least Skills, Experience, and Job Description.");
      return;
    }

    setIsEvaluating(true);
    setError(null);
    try {
      const evaluation = await evaluateCandidate(
        skills,
        experience,
        education,
        certifications,
        jobDescription
      );
      setResult(evaluation);
    } catch (err) {
      console.error(err);
      const errorMessage = err instanceof Error ? err.message : "";
      if (errorMessage.includes("quota") || errorMessage.includes("429") || errorMessage.includes("RESOURCE_EXHAUSTED")) {
        setError("AI Quota exceeded. Please wait a moment and try again, or check your API limits.");
      } else {
        setError("Failed to evaluate candidate. Please try again.");
      }
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleFetchJd = async () => {
    if (!jdUrl) {
      setError("Please enter a valid URL.");
      return;
    }

    setIsFetchingJd(true);
    setError(null);
    try {
      const response = await fetch("/api/fetch-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: jdUrl }),
      });
      
      const data = await response.json();
      if (data.error) throw new Error(data.error);
      
      setJobDescription(data.text);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Failed to fetch job description.");
    } finally {
      setIsFetchingJd(false);
    }
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setError(null);
    try {
      const text = await extractTextFromFile(file);
      const parsed = await parseResume(text);
      setSkills(parsed.skills);
      setExperience(parsed.experience);
      setEducation(parsed.education);
      setCertifications(parsed.certifications);
    } catch (err) {
      console.error(err);
      const errorMessage = err instanceof Error ? err.message : "";
      if (errorMessage.includes("quota") || errorMessage.includes("429") || errorMessage.includes("RESOURCE_EXHAUSTED")) {
        setError("AI Quota exceeded during extraction. Please wait a moment and try again.");
      } else {
        setError(err instanceof Error ? err.message : "Failed to process file.");
      }
    } finally {
      setIsUploading(false);
    }
  };

  const resetForm = () => {
    setResult(null);
    setSkills("");
    setExperience("");
    setEducation("");
    setCertifications("");
    setJobDescription("");
  };

  const getRecommendationColor = (rec: string) => {
    switch (rec) {
      case "Shortlist": return "bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-400";
      case "Consider": return "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400";
      case "Reject": return "bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-400";
      default: return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#0A0A0A] text-foreground p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-primary rounded-lg">
                <BrainCircuit className="w-6 h-6 text-primary-foreground" />
              </div>
              <h1 className="text-3xl font-bold tracking-tight">FitCheck AI</h1>
            </div>
            <p className="text-muted-foreground">Expert AI-powered candidate evaluation and fit prediction.</p>
          </div>
          {result && (
            <div className="flex items-center gap-2">
              <Button 
                variant="outline" 
                onClick={() => generateEvaluationPDF(result)}
                className="w-fit"
              >
                <Download className="w-4 h-4 mr-2" />
                Download PDF
              </Button>
              <Button variant="outline" onClick={resetForm} className="w-fit">
                <RefreshCcw className="w-4 h-4 mr-2" />
                New Evaluation
              </Button>
            </div>
          )}
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Input Section */}
          <div className={`lg:col-span-5 space-y-6 ${result ? 'hidden lg:block' : 'lg:col-span-12 max-w-4xl mx-auto w-full'}`}>
            <Card className="border-none shadow-sm bg-white dark:bg-[#111111]">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <FileText className="w-5 h-5 text-primary" />
                  Candidate Profile
                </CardTitle>
                <CardDescription>Upload a resume or enter details manually.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="relative group">
                  <label 
                    htmlFor="resume-upload"
                    className={`flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer transition-colors
                      ${isUploading ? 'bg-muted/50 border-muted' : 'bg-muted/20 border-border hover:bg-muted/30 hover:border-primary/50'}`}
                  >
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      {isUploading ? (
                        <>
                          <Loader2 className="w-8 h-8 mb-3 text-primary animate-spin" />
                          <p className="text-sm text-muted-foreground">Extracting details...</p>
                        </>
                      ) : (
                        <>
                          <FileUp className="w-8 h-8 mb-3 text-muted-foreground group-hover:text-primary transition-colors" />
                          <p className="text-sm text-muted-foreground">
                            <span className="font-semibold">Click to upload</span> or drag and drop
                          </p>
                          <p className="text-xs text-muted-foreground/60">PDF or DOCX (Max 5MB)</p>
                        </>
                      )}
                    </div>
                    <input 
                      id="resume-upload" 
                      type="file" 
                      className="hidden" 
                      accept=".pdf,.docx"
                      onChange={handleFileUpload}
                      disabled={isUploading}
                    />
                  </label>
                </div>

                <div className="flex items-center gap-4 py-2">
                  <Separator className="flex-1" />
                  <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">OR MANUALLY ENTER</span>
                  <Separator className="flex-1" />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="skills">Skills</Label>
                  <Textarea 
                    id="skills" 
                    placeholder="e.g. Python, React, SQL, Project Management..." 
                    className="min-h-[80px] resize-none"
                    value={skills}
                    onChange={(e) => setSkills(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="experience">Experience</Label>
                  <Textarea 
                    id="experience" 
                    placeholder="e.g. 5 years as Senior Software Engineer at TechCorp..." 
                    className="min-h-[80px] resize-none"
                    value={experience}
                    onChange={(e) => setExperience(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="education">Education</Label>
                    <Input 
                      id="education" 
                      placeholder="e.g. MS in Computer Science" 
                      value={education}
                      onChange={(e) => setEducation(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="certifications">Certifications</Label>
                    <Input 
                      id="certifications" 
                      placeholder="e.g. AWS Solutions Architect" 
                      value={certifications}
                      onChange={(e) => setCertifications(e.target.value)}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm bg-white dark:bg-[#111111]">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <Briefcase className="w-5 h-5 text-primary" />
                  Job Description
                </CardTitle>
                <CardDescription>Paste a URL or the full text of the job description.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="jd-url">Job URL (Optional)</Label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Globe className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                      <Input 
                        id="jd-url" 
                        placeholder="https://careers.example.com/job/123" 
                        className="pl-9"
                        value={jdUrl}
                        onChange={(e) => setJdUrl(e.target.value)}
                      />
                    </div>
                    <Button 
                      variant="secondary" 
                      onClick={handleFetchJd}
                      disabled={isFetchingJd || !jdUrl}
                    >
                      {isFetchingJd ? <Loader2 className="w-4 h-4 animate-spin" /> : "Fetch"}
                    </Button>
                  </div>
                </div>

                <div className="flex items-center gap-4 py-2">
                  <Separator className="flex-1" />
                  <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">OR PASTE TEXT</span>
                  <Separator className="flex-1" />
                </div>

                <Textarea 
                  placeholder="Paste the full job description here..." 
                  className="min-h-[200px] resize-none"
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                />
                
                {error && (
                  <div className="flex items-center gap-2 p-3 text-sm text-destructive bg-destructive/10 rounded-md">
                    <AlertCircle className="w-4 h-4" />
                    {error}
                  </div>
                )}

                <Button 
                  className="w-full h-12 text-lg font-semibold" 
                  onClick={handleEvaluate}
                  disabled={isEvaluating}
                >
                  {isEvaluating ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Analyzing Fit...
                    </>
                  ) : (
                    <>
                      Evaluate Fit
                      <ArrowRight className="w-5 h-5 ml-2" />
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Result Section */}
          <AnimatePresence>
            {result && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="lg:col-span-7 space-y-6"
              >
                {/* Score Overview */}
                <Card className="border-none shadow-md bg-white dark:bg-[#111111] overflow-hidden">
                  <div className={`h-2 w-full ${getRecommendationColor(result.final_recommendation).split(' ')[0]}`} />
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-2xl font-bold">Evaluation Summary</CardTitle>
                      <Badge variant="outline" className={`px-3 py-1 text-sm font-semibold ${getRecommendationColor(result.final_recommendation)}`}>
                        {result.final_recommendation}
                      </Badge>
                    </div>
                    <div className="flex gap-2 mt-2">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="text-xs h-8"
                        onClick={() => generateEvaluationPDF(result)}
                      >
                        <Download className="w-3 h-3 mr-1" />
                        Download PDF
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="text-xs h-8"
                        onClick={() => {
                          const report = `
FitCheck AI Evaluation Report
----------------------------
Fit Score: ${result.fit_score}%
Recommendation: ${result.final_recommendation}

Strengths:
${result.strengths.map(s => `- ${s}`).join('\n')}

Weaknesses:
${result.weaknesses.map(w => `- ${w}`).join('\n')}

Improvement Suggestions:
${result.improvement_suggestions.map((s, i) => `${i+1}. ${s}`).join('\n')}
                          `.trim();
                          navigator.clipboard.writeText(report);
                        }}
                      >
                        <FileText className="w-3 h-3 mr-1" />
                        Copy Text Report
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-8">
                    <div className="flex flex-col md:flex-row items-center gap-8 py-4">
                      <div className="relative flex items-center justify-center w-40 h-40">
                        <svg className="w-full h-full transform -rotate-90">
                          <circle
                            cx="80"
                            cy="80"
                            r="70"
                            stroke="currentColor"
                            strokeWidth="12"
                            fill="transparent"
                            className="text-muted/20"
                          />
                          <motion.circle
                            cx="80"
                            cy="80"
                            r="70"
                            stroke="currentColor"
                            strokeWidth="12"
                            fill="transparent"
                            strokeDasharray={440}
                            initial={{ strokeDashoffset: 440 }}
                            animate={{ strokeDashoffset: 440 - (440 * result.fit_score) / 100 }}
                            transition={{ duration: 1.5, ease: "easeOut" }}
                            className="text-primary"
                          />
                        </svg>
                        <div className="absolute flex flex-col items-center justify-center">
                          <span className="text-4xl font-bold">{result.fit_score}%</span>
                          <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Fit Score</span>
                        </div>
                      </div>

                      <div className="flex-1 w-full space-y-4">
                        <div className="flex flex-wrap gap-3 items-center justify-between">
                          <div>
                            <h3 className="text-xl font-bold text-foreground">Evaluation Summary</h3>
                            <p className="text-sm text-muted-foreground">Based on AI-driven strict requirement analysis</p>
                          </div>
                          <div className="flex gap-2">
                            <Badge variant={result.eligibility_status === "Eligible" ? "default" : "destructive"} className="px-3 py-1">
                              {result.eligibility_status}
                            </Badge>
                            <Badge variant="outline" className="px-3 py-1 border-primary/30 text-primary">
                              {result.final_recommendation}
                            </Badge>
                          </div>
                        </div>
                        
                        <div className="p-4 rounded-xl bg-muted/30 border border-border/50">
                          <p className="text-sm italic text-muted-foreground">
                            "{result.eligibility_reason}"
                          </p>
                        </div>
                      </div>
                    </div>

                    <Tabs defaultValue="analysis" className="w-full">
                      <TabsList className="grid w-full grid-cols-4">
                        <TabsTrigger value="analysis">Detailed Analysis</TabsTrigger>
                        <TabsTrigger value="skills">Skill Match</TabsTrigger>
                        <TabsTrigger value="growth">Improvement</TabsTrigger>
                        <TabsTrigger value="eligibility">Eligibility</TabsTrigger>
                      </TabsList>
                      
                      <TabsContent value="analysis" className="pt-4 space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-4">
                            <div className="flex items-center gap-2 text-green-600 dark:text-green-400 font-semibold">
                              <CheckCircle2 className="w-5 h-5" />
                              Strengths
                            </div>
                            <ul className="space-y-2">
                              {result.strengths.map((s, i) => (
                                <li key={i} className="text-sm flex gap-2">
                                  <span className="text-primary">•</span>
                                  {s}
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div className="space-y-4">
                            <div className="flex items-center gap-2 text-red-600 dark:text-red-400 font-semibold">
                              <XCircle className="w-5 h-5" />
                              Weaknesses
                            </div>
                            <ul className="space-y-2">
                              {result.weaknesses.map((w, i) => (
                                <li key={i} className="text-sm flex gap-2">
                                  <span className="text-primary">•</span>
                                  {w}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        <Separator />

                        <div className="space-y-4">
                          <div className="flex items-center gap-2 font-semibold">
                            <TrendingUp className="w-5 h-5 text-primary" />
                            Contextual Analysis
                          </div>
                          <div className="grid gap-4 text-sm">
                            <div className="p-3 bg-muted/50 rounded-lg border border-border/50">
                              <p className="font-medium mb-1">Education Match</p>
                              <p className="text-muted-foreground">{result.education_match}</p>
                            </div>
                            <div className="p-3 bg-muted/50 rounded-lg border border-border/50">
                              <p className="font-medium mb-1">Certification Match</p>
                              <p className="text-muted-foreground">{result.certification_match}</p>
                            </div>
                          </div>
                        </div>
                      </TabsContent>

                      <TabsContent value="skills" className="pt-4 space-y-6">
                        <div className="space-y-4">
                          <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Matched Skills</h4>
                          <div className="flex flex-wrap gap-2">
                            {result.skill_match.matched.map((s, i) => (
                              <Badge key={i} variant="secondary" className="bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400 border-none">
                                {s}
                              </Badge>
                            ))}
                          </div>
                        </div>
                        <div className="space-y-4">
                          <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Missing Mandatory Skills</h4>
                          <div className="flex flex-wrap gap-2">
                            {result.skill_match.missing_mandatory.map((s, i) => (
                              <Badge key={i} variant="secondary" className="bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400 border-none">
                                {s}
                              </Badge>
                            ))}
                          </div>
                        </div>
                        <div className="space-y-4">
                          <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Additional Skills</h4>
                          <div className="flex flex-wrap gap-2">
                            {result.skill_match.additional_skills.map((s, i) => (
                              <Badge key={i} variant="secondary" className="bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400 border-none">
                                {s}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </TabsContent>

                      <TabsContent value="growth" className="pt-4 space-y-4">
                        <div className="flex items-center gap-2 font-semibold mb-2">
                          <Lightbulb className="w-5 h-5 text-yellow-500" />
                          Suggestions for Candidate
                        </div>
                        <div className="space-y-3">
                          {result.improvement_suggestions.map((s, i) => (
                            <div key={i} className="flex gap-3 p-3 bg-yellow-50 dark:bg-yellow-900/10 border border-yellow-100 dark:border-yellow-900/20 rounded-lg text-sm">
                              <span className="text-yellow-600 dark:text-yellow-400 font-bold">{i + 1}.</span>
                              <p className="text-muted-foreground">{s}</p>
                            </div>
                          ))}
                        </div>
                      </TabsContent>

                      <TabsContent value="eligibility" className="pt-4 space-y-6">
                        <div className="flex flex-col items-center justify-center p-8 rounded-xl border-2 border-dashed bg-muted/10 space-y-4">
                          <div className={`p-4 rounded-full ${
                            result.eligibility_status === "Eligible" ? "bg-green-100 text-green-600" : "bg-red-100 text-red-600"
                          }`}>
                            <ShieldCheck className="w-12 h-12" />
                          </div>
                          <div className="text-center space-y-2">
                            <h3 className="text-2xl font-bold">{result.eligibility_status}</h3>
                            <p className="text-muted-foreground max-w-md mx-auto">
                              {result.eligibility_reason}
                            </p>
                          </div>
                          <Badge className={
                            result.eligibility_status === "Eligible" ? "bg-green-500" : "bg-red-500"
                          }>
                            {result.eligibility_status}
                          </Badge>
                        </div>

                        {result.non_eligibility_factors.length > 0 && (
                          <div className="p-4 rounded-lg border border-red-200 bg-red-50 dark:bg-red-900/10 space-y-3">
                            <h4 className="text-sm font-semibold flex items-center gap-2 text-red-600">
                              <XCircle className="w-4 h-4" />
                              Non-Eligibility Factors
                            </h4>
                            <ul className="space-y-1">
                              {result.non_eligibility_factors.map((f, i) => (
                                <li key={i} className="text-xs text-red-700 dark:text-red-400 flex gap-2">
                                  <span>•</span>
                                  {f}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        <div className="p-4 rounded-lg border bg-card space-y-3">
                          <h4 className="text-sm font-semibold flex items-center gap-2">
                            <Briefcase className="w-4 h-4 text-primary" />
                            Experience Requirement Check
                          </h4>
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div className="space-y-1">
                              <p className="text-muted-foreground">Required Years</p>
                              <p className="font-medium">{result.experience_check.required_years}</p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-muted-foreground">Candidate Years</p>
                              <p className="font-medium">{result.experience_check.candidate_years}</p>
                            </div>
                          </div>
                          <div className={`flex items-center gap-2 text-sm font-medium ${result.experience_check.meets_requirement ? 'text-green-600' : 'text-red-600'}`}>
                            {result.experience_check.meets_requirement ? (
                              <CheckCircle2 className="w-4 h-4" />
                            ) : (
                              <XCircle className="w-4 h-4" />
                            )}
                            {result.experience_check.meets_requirement ? 'Meets experience requirement' : 'Does not meet experience requirement'}
                          </div>
                        </div>
                      </TabsContent>
                    </Tabs>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
