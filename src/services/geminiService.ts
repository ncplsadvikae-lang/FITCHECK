import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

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
  const prompt = `
    Extract professional details from the following resume text and organize them into four categories:
    1. Skills
    2. Experience
    3. Education
    4. Certifications

    Resume Text:
    ${text}

    Return the data in JSON format.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          skills: { type: Type.STRING },
          experience: { type: Type.STRING },
          education: { type: Type.STRING },
          certifications: { type: Type.STRING },
        },
        required: ["skills", "experience", "education", "certifications"],
      },
    },
  });

  if (!response.text) {
    throw new Error("Failed to parse resume");
  }

  return JSON.parse(response.text);
}

export async function evaluateCandidate(
  skills: string,
  experience: string,
  education: string,
  certifications: string,
  jobDescription: string
): Promise<EvaluationResult> {
  const prompt = `
    You are an expert AI recruitment system.

    Your task is to evaluate a candidate against a job description (JD) and classify them as:
    - Eligible
    - Not Eligible

    You must strictly compare candidate details with job requirements, especially YEARS OF EXPERIENCE and MUST-HAVE SKILLS.

    Candidate Profile:
    - Skills: ${skills}
    - Experience: ${experience} (include total years and domain)
    - Educational Qualification: ${education}
    - Certifications: ${certifications}

    Job Description:
    ${jobDescription}

    Instructions:
    STEP 1: Extract Job Requirements from JD:
    - Must-have skills
    - Optional skills
    - Minimum years of experience (MANDATORY)
    - Required education (degree/field)
    - Required certifications (if any)

    STEP 2: Candidate Comparison
    - Skills Analysis: Identify matched skills, missing MUST-HAVE skills (very important), and additional useful skills.
    - Experience Analysis: Extract candidate years of experience, compare with required minimum years, and check domain relevance.
    - Education Analysis: Check if candidate meets required degree/field.
    - Certification Analysis: Check relevance and presence.

    STEP 3: ELIGIBILITY DECISION (STRICT RULES)
    Mark "Eligible" ONLY IF:
    - Candidate meets or exceeds required YEARS OF EXPERIENCE (This is a hard blocker. If candidate years < required years, they are "Not Eligible" even if they have all skills.)
    - Candidate has ALL critical (must-have) skills
    - Candidate meets required education (if specified)

    Otherwise mark "Not Eligible". Also clearly provide REASONS for non-eligibility.

    STEP 4: SCORING
    Calculate fit score (0–100):
    - Skills → 50%
    - Experience → 25%
    - Education → 15%
    - Certifications → 10%

    Rules:
    - Be strict with years of experience.
    - Do NOT assume missing data.
    - Keep output valid JSON only.
    - Be concise and objective.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          fit_score: { type: Type.NUMBER },
          eligibility_status: { type: Type.STRING, enum: ["Eligible", "Not Eligible"] },
          eligibility_reason: { type: Type.STRING },
          experience_check: {
            type: Type.OBJECT,
            properties: {
              required_years: { type: Type.STRING },
              candidate_years: { type: Type.STRING },
              meets_requirement: { type: Type.BOOLEAN },
            },
            required: ["required_years", "candidate_years", "meets_requirement"],
          },
          skill_match: {
            type: Type.OBJECT,
            properties: {
              matched: { type: Type.ARRAY, items: { type: Type.STRING } },
              missing_mandatory: { type: Type.ARRAY, items: { type: Type.STRING } },
              additional_skills: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ["matched", "missing_mandatory", "additional_skills"],
          },
          education_match: { type: Type.STRING },
          certification_match: { type: Type.STRING },
          strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
          weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
          non_eligibility_factors: { type: Type.ARRAY, items: { type: Type.STRING } },
          improvement_suggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
          final_recommendation: {
            type: Type.STRING,
            enum: ["Shortlist", "Consider", "Reject"],
          },
        },
        required: [
          "fit_score",
          "eligibility_status",
          "eligibility_reason",
          "experience_check",
          "skill_match",
          "education_match",
          "certification_match",
          "strengths",
          "weaknesses",
          "non_eligibility_factors",
          "improvement_suggestions",
          "final_recommendation",
        ],
      },
    },
  });

  if (!response.text) {
    throw new Error("Failed to generate evaluation result");
  }

  return JSON.parse(response.text);
}
