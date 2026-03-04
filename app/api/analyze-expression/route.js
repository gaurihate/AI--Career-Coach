// app/api/analyze-expression/route.js
// Proxies webcam frames to your Flask Python server

import { NextResponse } from "next/server";

const FLASK_URL = process.env.FLASK_URL || "http://localhost:5000";

export async function POST(req) {
    try {
        const body = await req.json();

        // Flask not started yet — return neutral so UI doesn't crash
        if (!body.image) {
            return NextResponse.json({
                emotion: "Neutral",
                confidence: 0,
                all_scores: {},
                face_detected: false,
            });
        }

        const flaskRes = await fetch(`${FLASK_URL}/analyze`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(3000),
        });

        if (!flaskRes.ok) {
            throw new Error(`Flask returned ${flaskRes.status}`);
        }

        const data = await flaskRes.json();
        return NextResponse.json(data);

    } catch (err) {
        // Flask not running — return neutral gracefully
        return NextResponse.json({
            emotion: "Neutral",
            confidence: 0,
            all_scores: {},
            face_detected: false,
            error: "Flask server not running. Start with: python emotion_server.py",
        });
    }
}