export interface EvaluationResult {
  fit_score: number;
  eligibility_status: "Eligible" | "Not Eligible";
  eligibility_reason: string;
  experience_check: {
    required_years: string;
    candidate_years: string;
    meets_requirement: boolean;
  };
  skill_match: {
    matched: string[];
    missing_mandatory: string[];
    additional_skills: string[];
  };
  education_match: string;
  certification_match: string;
  strengths: string[];
  weaknesses: string[];
  non_eligibility_factors: string[];
  improvement_suggestions: string[];
  final_recommendation: "Shortlist" | "Consider" | "Reject";
}

export interface ParsedResume {
  skills: string;
  experience: string;
  education: string;
  certifications: string;
}

export async function parseResume(text: string): Promise<ParsedResume> {
  const response = await fetch("/api/parse-resume", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || "Failed to parse resume");
  }

  return response.json();
}

export async function evaluateCandidate(
  skills: string,
  experience: string,
  education: string,
  certifications: string,
  jobDescription: string
): Promise<EvaluationResult> {
  const response = await fetch("/api/evaluate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      skills,
      experience,
      education,
      certifications,
      jobDescription,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || "Failed to evaluate candidate");
  }

  return response.json();
}
