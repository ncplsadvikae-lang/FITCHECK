import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import axios from "axios";
import * as cheerio from "cheerio";
import { GoogleGenAI, Type } from "@google/genai";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

  // API route to fetch and extract text from a URL
  app.post("/api/fetch-url", async (req, res) => {
    const { url } = req.body;

    if (!url) {
      return res.status(400).json({ error: "URL is required" });
    }

    try {
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        },
        timeout: 10000
      });

      const $ = cheerio.load(response.data);
      
      // Remove script and style elements
      $('script, style, nav, footer, header').remove();
      
      // Get text content
      const text = $('body').text()
        .replace(/\s\s+/g, ' ') // Replace multiple spaces/newlines with a single space
        .trim();

      res.json({ text });
    } catch (error) {
      console.error("Error fetching URL:", error);
      res.status(500).json({ error: "Failed to fetch content from the provided URL. It might be protected or inaccessible." });
    }
  });

  app.post("/api/parse-resume", async (req, res) => {
    const { text } = req.body;
    if (!text) return res.status(400).json({ error: "Text is required" });

    if (!process.env.GEMINI_API_KEY) {
      console.error("GEMINI_API_KEY is missing");
      return res.status(500).json({ error: "GEMINI_API_KEY is not configured. Please add it to your .env file." });
    }

    try {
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
        model: "gemini-1.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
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
        throw new Error("AI response was empty");
      }

      res.json(JSON.parse(response.text));
    } catch (error) {
      console.error("Error parsing resume:", error);
      res.status(500).json({ error: error instanceof Error ? error.message : "Failed to parse resume" });
    }
  });

  app.post("/api/evaluate", async (req, res) => {
    const { skills, experience, education, certifications, jobDescription } = req.body;

    if (!process.env.GEMINI_API_KEY) {
      console.error("GEMINI_API_KEY is missing");
      return res.status(500).json({ error: "GEMINI_API_KEY is not configured. Please add it to your .env file." });
    }

    try {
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
        model: "gemini-1.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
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
        throw new Error("AI response was empty");
      }

      res.json(JSON.parse(response.text));
    } catch (error) {
      console.error("Error evaluating candidate:", error);
      res.status(500).json({ error: error instanceof Error ? error.message : "Failed to evaluate candidate" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
