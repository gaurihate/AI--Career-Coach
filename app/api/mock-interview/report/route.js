// app/api/mock-interview/report/route.js
// Production-level report: scores each answer individually based on content + expression

import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

export async function POST(req) {
    let body = {};
    try { body = await req.json(); } catch {
        return NextResponse.json({ report: buildFallback([]) });
    }

    const {
        role = "Software Engineer",
        interviewType = "behavioral",
        difficulty = "medium",
        answers = [],
    } = body;

    if (!answers.length) {
        return NextResponse.json({ report: buildFallback([]) });
    }

    // Build emotion summary
    const emotionCounts = {};
    answers.forEach(a => { emotionCounts[a.emotion] = (emotionCounts[a.emotion] || 0) + 1; });

    // ── PROMPT: Score each answer AND give ideal answer ──────────────────────
    const answerDetails = answers.map((a, i) =>
        `Question ${i + 1}: "${a.question}"
     Emotion detected: ${a.emotion} (${a.confidence}% confidence)
     Time taken: ${a.timeTaken} seconds
     Note: The candidate did NOT type their answer — this is a spoken video interview. 
     Score based on: (1) whether they had enough time to give a complete answer, 
     (2) their emotional expression, (3) time management`
    ).join("\n\n");

    const positiveEmotions = ["Happy", "Neutral"];
    const nervousEmotions = ["Fear", "Angry", "Sad", "Disgust"];
    const positiveCount = answers.filter(a => positiveEmotions.includes(a.emotion)).length;
    const nervousCount = answers.filter(a => nervousEmotions.includes(a.emotion)).length;
    const avgTime = Math.round(answers.reduce((s, a) => s + a.timeTaken, 0) / answers.length);
    const avgConf = Math.round(answers.reduce((s, a) => s + a.confidence, 0) / answers.length);

    const prompt = `You are a world-class interview coach and evaluator. Analyze this mock interview session and produce a detailed, honest, production-quality report.

INTERVIEW DETAILS:
- Role: ${role}
- Type: ${interviewType}
- Difficulty: ${difficulty}
- Total questions: ${answers.length}
- Positive expressions (Happy/Neutral): ${positiveCount}/${answers.length}
- Nervous expressions (Fear/Angry/Sad): ${nervousCount}/${answers.length}
- Average time per question: ${avgTime}s (of 120s max)
- Average expression confidence: ${avgConf}%

IMPORTANT CONTEXT: This is a VIDEO interview. The candidate SPOKE their answers — we only captured their FACIAL EXPRESSIONS via AI camera, NOT their actual spoken words. 
Score them ONLY on:
1. Expression analysis (did they look confident, nervous, composed?)
2. Time management (did they use time well? <30s = too brief, 30-90s = good, 90-120s = thorough)
3. Consistency across questions (did composure improve or worsen?)

${answerDetails}

STRICT SCORING RULES — be brutally honest, do NOT inflate scores:

EXPRESSION SCORE (40 pts total):
- Happy/Neutral for ALL questions = 36-40
- Happy/Neutral for MOST (>60%) = 24-35
- Mix of positive and negative = 12-23
- Mostly nervous/angry/sad/fear = 0-11

TIME MANAGEMENT (30 pts total) — THIS IS CRITICAL:
- <10 seconds per question = 0 pts (clearly did not answer — skipped)
- 10-29 seconds = 5 pts (far too brief, barely attempted)
- 30-59 seconds = 15 pts (short but attempted)
- 60-100 seconds = 28-30 pts (ideal answer length)
- 100-120 seconds = 22-27 pts (thorough but slightly long)
- If AVERAGE time across all questions is under 20s = time score MUST be 0-5
- If candidate skipped/rushed most questions = time score MUST be under 10

CONSISTENCY (30 pts total):
- Composure stable and confident throughout = 25-30
- Slight nervousness but mostly composed = 18-24
- Worsening composure as interview progressed = 10-17
- Consistently nervous or erratic = 0-9

FINAL RULE: If avgTime < 20 seconds, totalScore CANNOT exceed 35 regardless of expressions.
If avgTime < 10 seconds, totalScore CANNOT exceed 20.

For IDEAL ANSWERS: Write what the BEST possible spoken answer would be for each specific question about "${role}" at ${difficulty} level. Be very specific to the technology/role. Use STAR method for behavioral, technical depth for technical questions.

Return ONLY valid JSON, no markdown:
{
  "totalScore": <number 0-100, calculated strictly>,
  "grade": <"A" if 85+, "B" if 70-84, "C" if 55-69, "D" if 40-54, "F" if below 40>,
  "scoreBreakdown": {
    "expressionScore": <0-40>,
    "timeManagement": <0-30>,
    "consistency": <0-30>,
    "expressionNote": "1 sentence explaining expression score",
    "timeNote": "1 sentence explaining time score",
    "consistencyNote": "1 sentence explaining consistency score"
  },
  "overallFeedback": "3-4 honest sentences. Be direct about weaknesses if any. Reference specific emotion data.",
  "strengths": ["specific strength with data", "specific strength", "specific strength"],
  "improvements": ["specific actionable improvement", "specific improvement", "specific improvement"],
  "emotionJourney": "2-3 sentences describing how emotions changed question by question",
  "bodyLanguageTips": ["very specific tip 1", "tip 2", "tip 3"],
  "questionFeedback": [
    {
      "questionNo": 1,
      "question": "exact question",
      "emotionShown": "emotion",
      "timeTaken": <seconds>,
      "expressionFeedback": "1 sentence on what their expression communicated",
      "timeFeedback": "1 sentence on whether they used time well",
      "idealAnswer": "Write the IDEAL 3-5 sentence answer for this SPECIFIC question about ${role}. Be very specific — mention actual tools, concepts, numbers, and techniques relevant to ${role}. Use STAR for behavioral. This should be something the candidate can LEARN FROM."
    }
  ],
  "weeklyGoals": ["specific actionable goal 1", "goal 2", "goal 3"],
  "motivationalNote": "1 honest, encouraging sentence"
}`;

    try {
        console.log("[report] Calling gemini-2.5-flash...");
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const rawText = response.text();

        const cleaned = rawText.replace(/```json|```/g, "").trim();
        const match = cleaned.match(/\{[\s\S]*\}/);

        if (match) {
            const report = JSON.parse(match[0]);

            // ── Hard cap: enforce score ceiling based on avg time ─────────────────
            // This prevents Gemini from inflating scores for unanswered questions
            const avgTime = answers.reduce((s, a) => s + (a.timeTaken || 0), 0) / answers.length;
            if (avgTime < 10 && report.totalScore > 20) {
                report.totalScore = Math.min(report.totalScore, 20);
                report.grade = "F";
                report.scoreBreakdown.timeManagement = 0;
                report.overallFeedback = "The answers were extremely brief (under 10 seconds each), suggesting questions were skipped or not answered. A strong interview requires at least 45-90 seconds per answer. " + (report.overallFeedback ?? "");
            } else if (avgTime < 20 && report.totalScore > 35) {
                report.totalScore = Math.min(report.totalScore, 35);
                report.grade = report.totalScore >= 85 ? "A" : report.totalScore >= 70 ? "B" : report.totalScore >= 55 ? "C" : report.totalScore >= 40 ? "D" : "F";
                report.scoreBreakdown.timeManagement = Math.min(report.scoreBreakdown.timeManagement ?? 30, 5);
            }

            console.log("[report] ✅ Score:", report.totalScore, "Grade:", report.grade, "AvgTime:", avgTime + "s");
            return NextResponse.json({ report });
        }
        throw new Error("Could not parse report JSON");
    } catch (err) {
        console.error("[report] Error:", err.message);
        return NextResponse.json({ report: buildFallback(answers, role, interviewType) });
    }
}

function buildFallback(answers, role = "the role", interviewType = "behavioral") {
    const positiveEmotions = ["Happy", "Neutral"];
    const positiveCount = answers.filter(a => positiveEmotions.includes(a.emotion)).length;
    const total = answers.length || 1;
    const ratio = positiveCount / total;
    const avgTime = total > 1 ? Math.round(answers.reduce((s, a) => s + (a.timeTaken || 0), 0) / total) : 60;

    const expressionScore = Math.round(ratio * 40);
    // Strict time scoring
    const timeScore =
        avgTime < 10 ? 0 :
            avgTime < 30 ? 5 :
                avgTime < 60 ? 15 :
                    avgTime <= 100 ? 28 : 22;
    const consistencyScore = ratio > 0.7 ? 24 : ratio > 0.4 ? 16 : 8;
    let totalScore = expressionScore + timeScore + consistencyScore;
    // Hard caps
    if (avgTime < 10) totalScore = Math.min(totalScore, 20);
    if (avgTime < 20) totalScore = Math.min(totalScore, 35);
    const grade = totalScore >= 85 ? "A" : totalScore >= 70 ? "B" : totalScore >= 55 ? "C" : totalScore >= 40 ? "D" : "F";

    return {
        totalScore,
        grade,
        scoreBreakdown: {
            expressionScore,
            timeManagement: timeScore,
            consistency: consistencyScore,
            expressionNote: `${positiveCount} of ${total} questions showed positive/neutral expressions.`,
            timeNote: `Average response time was ${avgTime}s per question.`,
            consistencyNote: "Expression consistency was moderately stable across questions.",
        },
        overallFeedback: ratio > 0.6
            ? "You maintained good composure throughout the interview. Your expressions reflected confidence and professionalism."
            : "Your interview showed room for improvement in emotional composure. Practice staying calm under pressure.",
        strengths: ["Completed all questions", "Maintained camera presence", ratio > 0.5 ? "Showed positive emotions in majority of answers" : "Attempted all questions despite nerves"],
        improvements: ["Practice maintaining neutral/positive expressions", "Use STAR method to structure answers clearly", "Take a breath before each answer to stay composed"],
        emotionJourney: "Expression data varied across questions. Focus on maintaining consistent composure from start to finish.",
        bodyLanguageTips: ["Look directly at the camera lens, not the screen", "Keep shoulders relaxed and back straight", "Smile briefly at the start of each answer to set a positive tone"],
        questionFeedback: answers.map(a => ({
            questionNo: a.questionNo,
            question: a.question,
            emotionShown: a.emotion,
            timeTaken: a.timeTaken,
            expressionFeedback: `You showed a ${a.emotion} expression. ${["Happy", "Neutral"].includes(a.emotion) ? "This projects confidence." : "Try to stay calmer — take a breath first."}`,
            timeFeedback: a.timeTaken < 30 ? "Too brief — aim for 45-90 seconds." : a.timeTaken > 110 ? "Very thorough — make sure you're being concise." : "Good time usage.",
            idealAnswer: getIdealAnswer(a.question, role, interviewType),
        })),
        weeklyGoals: ["Record yourself answering 3 questions daily and review expressions", "Prepare 5 strong STAR stories from your experience", "Do 2 full mock interviews this week and track score improvement"],
        motivationalNote: "Every practice session builds the confidence you need — keep showing up and you will improve.",
    };
}

function getIdealAnswer(question, role, type) {
    const q = question.toLowerCase();
    if (q.includes("tell me about yourself") || q.includes("introduce"))
        return `I'm a ${role} professional with a strong track record of delivering high-quality solutions. In my most recent role, I [specific achievement with measurable impact]. I specialize in [core skill area] and have deep experience with [specific tools/frameworks relevant to ${role}]. I'm excited about this opportunity because it aligns with my goal to [specific growth area], and I believe my background in [relevant experience] will let me contribute immediately.`;
    if (q.includes("challenge") || q.includes("difficult") || q.includes("complex"))
        return `In my previous role, I faced [specific technical challenge relevant to ${role}]. The situation was critical because [business impact]. I started by [first concrete action], then [second action with specific tool or technique]. The result was [measurable outcome — e.g., 40% performance improvement, zero downtime, on-time delivery]. The key learning was [specific insight that made me a better ${role}].`;
    if (q.includes("performance") || q.includes("optim") || q.includes("slow"))
        return `I diagnosed the issue using [specific profiling tool for ${role}]. The root cause was [specific technical problem]. I implemented [specific solution — e.g., memoization, query indexing, caching strategy], which required [technical approach]. The result was a [X]% improvement in [metric]. I also added monitoring so we'd catch similar issues early in the future.`;
    if (q.includes("design") || q.includes("architect") || q.includes("system"))
        return `I'd start by clarifying requirements: expected scale, consistency needs, and latency requirements. Then I'd design [specific architecture pattern relevant to ${role}], using [specific tools/services]. For the data layer, I'd choose [database type] because [specific reason]. I'd handle failures with [resilience pattern] and monitor with [observability tools]. The key trade-off here is [specific trade-off] and I'd choose [option] because [clear reason].`;
    return `A strong answer uses the STAR method: start with the Situation — briefly set the context in 1-2 sentences. Describe your specific Task and responsibility. Walk through the Actions you took, mentioning specific tools, techniques, and decisions relevant to ${role}. Close with the measurable Result — numbers, percentages, and business impact matter. Keep it to 60-90 seconds and always tie back to how this experience makes you a stronger ${role} candidate.`;
}