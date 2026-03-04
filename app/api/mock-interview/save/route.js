// app/api/mock-interview/save/route.js

import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/prisma";

export async function POST(req) {
    try {
        const { userId } = await auth();
        if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const user = await db.user.findUnique({ where: { clerkUserId: userId } });
        if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

        if (!db.mockInterview) {
            console.error("[save] db.mockInterview undefined — run: npx prisma migrate dev --name add_mock_interview && npx prisma generate");
            return NextResponse.json({ error: "Run prisma migration first" }, { status: 500 });
        }

        const body = await req.json();
        const { role, interviewType, difficulty, answers, report } = body;

        if (!answers?.length) {
            return NextResponse.json({ error: "No answers provided" }, { status: 400 });
        }

        // Use the score from the AI report (already calculated properly)
        const score = report?.totalScore ?? 0;
        const grade = report?.grade ?? "F";

        // Build emotion summary
        const emotionCounts = {};
        answers.forEach(a => { emotionCounts[a.emotion] = (emotionCounts[a.emotion] || 0) + 1; });
        const total = answers.length;
        const emotionSummary = {};
        Object.entries(emotionCounts).forEach(([k, v]) => {
            emotionSummary[k] = Math.round((v / total) * 100);
        });
        const dominantEmotion = Object.entries(emotionSummary).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "Neutral";

        const interview = await db.mockInterview.create({
            data: {
                userId: user.id,
                role: role ?? "Unknown",
                interviewType: interviewType ?? "behavioral",
                difficulty: difficulty ?? "medium",
                totalQuestions: answers.length,
                score,
                grade,
                dominantEmotion,
                emotionSummary,
                report: report ?? {},
                answers: {
                    create: answers.map(a => ({
                        questionNo: a.questionNo,
                        question: a.question,
                        emotion: a.emotion ?? "Neutral",
                        confidence: a.confidence ?? 0,
                        timeTaken: a.timeTaken ?? 0,
                    })),
                },
            },
        });

        console.log("[save] ✅ Interview saved:", interview.id, "score:", score, "grade:", grade);
        return NextResponse.json({ success: true, interviewId: interview.id, score, grade });
    } catch (err) {
        console.error("[save] Error:", err.message);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}