// app/api/resume-analyzer/route.js

import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

export async function POST(req) {
    try {
        const formData = await req.formData();
        const file = formData.get("resume");
        const jobRole = formData.get("jobRole") ?? "";
        const jobDesc = formData.get("jobDescription") ?? "";

        if (!file) return NextResponse.json({ error: "No file uploaded" }, { status: 400 });

        // ── Read file content ─────────────────────────────────────────────────
        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);
        let resumeText = "";

        if (file.name.endsWith(".txt")) {
            resumeText = buffer.toString("utf-8");
        } else if (file.name.endsWith(".pdf")) {
            // Send as base64 to Gemini — it can read PDFs natively
            const base64 = buffer.toString("base64");
            resumeText = `[PDF FILE - base64 encoded for Gemini to read directly]`;

            // Use Gemini's file reading capability for PDF
            const pdfPrompt = buildAnalysisPrompt(jobRole, jobDesc, "");
            const result = await model.generateContent([
                { inlineData: { data: base64, mimeType: "application/pdf" } },
                pdfPrompt,
            ]);
            const rawText = result.response.text();
            return parseAndReturn(rawText, file.name);

        } else if (file.name.endsWith(".docx")) {
            // For DOCX, extract text using basic XML parsing
            try {
                const { extractDocxText } = await import("./docxParser.js").catch(() => null) ?? {};
                if (extractDocxText) {
                    resumeText = await extractDocxText(buffer);
                } else {
                    // Fallback: send buffer as base64 and let Gemini try
                    resumeText = buffer.toString("utf-8").replace(/[^\x20-\x7E\n\r\t]/g, " ").substring(0, 8000);
                }
            } catch {
                resumeText = buffer.toString("utf-8").replace(/[^\x20-\x7E\n\r\t]/g, " ").substring(0, 8000);
            }
        }

        // ── Analyze with Gemini ────────────────────────────────────────────────
        const prompt = buildAnalysisPrompt(jobRole, jobDesc, resumeText);
        const result = await model.generateContent(prompt);
        const rawText = result.response.text();
        return parseAndReturn(rawText, file.name);

    } catch (err) {
        console.error("[resume-analyzer]", err.message);
        return NextResponse.json({ error: "Analysis failed: " + err.message }, { status: 500 });
    }
}

function buildAnalysisPrompt(jobRole, jobDesc, resumeText) {
    const roleContext = jobRole ? `Target Role: ${jobRole}` : "No specific role provided — give general analysis";
    const jdContext = jobDesc ? `\n\nJOB DESCRIPTION TO MATCH AGAINST:\n${jobDesc.substring(0, 2000)}` : "";

    return `You are an expert ATS (Applicant Tracking System) analyst and career coach with 15+ years of experience. Analyze the resume below and provide a comprehensive, honest report.

${roleContext}${jdContext}

${resumeText ? `RESUME CONTENT:\n${resumeText.substring(0, 6000)}` : "Analyze the uploaded PDF resume file."}

Provide a STRICT, HONEST ATS analysis. Do NOT inflate scores. Be specific and actionable.

SCORING CRITERIA:
- ATS Score: How well will this pass ATS filters? Consider keywords, formatting, structure, completeness
- Be realistic: most resumes score 40-70. Only exceptional ones score 80+
- Section scores: Rate each section independently

Return ONLY valid JSON, no markdown:
{
  "atsScore": <0-100 strict score>,
  "scoreSummary": "2-3 honest sentences explaining the score and main factors",
  "sectionScores": {
    "contact": <0-100>,
    "summary": <0-100>,
    "experience": <0-100>,
    "skills": <0-100>,
    "education": <0-100>,
    "formatting": <0-100>
  },
  "keywords": {
    "present": ["keyword1","keyword2"],
    "missing": ["critical missing keyword1","missing2"],
    "recommended": ["recommended addition1","recommended2"]
  },
  "improvements": [
    {
      "section": "Section name",
      "priority": "high|medium|low",
      "tip": "Specific actionable improvement",
      "example": "Before: X → After: Y (concrete example)"
    }
  ],
  "strengths": ["specific strength 1","strength 2","strength 3"],
  "formattingTips": [
    "Specific ATS formatting issue 1",
    "Specific formatting issue 2"
  ],
  "readyContent": {
    "professionalSummary": "Write a powerful 3-4 sentence professional summary tailored to ${jobRole || 'their background'} that the candidate can copy directly into their resume",
    "bulletPoints": [
      "• Achieved [specific result] by [action] using [tool/method], resulting in [measurable impact]",
      "• Led [initiative] that [outcome] — provide 5 strong achievement-focused bullet points they can adapt"
    ],
    "skillsToAdd": ["skill1","skill2","skill3","skill4","skill5","skill6","skill7","skill8"],
    "coverLetterOpening": "Write a compelling 3-4 sentence opening paragraph for a cover letter they can use",
    "linkedInHeadline": "Write a powerful LinkedIn headline under 220 characters"
  },
  "nextSteps": [
    "Specific action step 1 — be very concrete",
    "Action step 2",
    "Action step 3",
    "Action step 4"
  ]
}`;
}

function parseAndReturn(rawText, fileName) {
    const cleaned = rawText.replace(/```json|```/g, "").trim();
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("Could not parse analysis response");
    const data = JSON.parse(match[0]);
    console.log("[resume-analyzer] ✅ ATS Score:", data.atsScore, "for:", fileName);
    return NextResponse.json(data);
}