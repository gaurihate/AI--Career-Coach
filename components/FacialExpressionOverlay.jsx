"use client";

/**
 * FacialExpressionOverlay.jsx
 * Place at: components/FacialExpressionOverlay.jsx
 *
 * NO TF.js needed — sends webcam frames to your Flask Python server
 * which runs best_emotion_model_v3.h5 directly using Keras.
 *
 * Props:
 *   videoRef            — ref to the <video> element
 *   onExpressionChange  — (emotion: string, confidence: number) => void
 *   intervalMs          — how often to capture & send a frame (default 600ms)
 */

import { useEffect, useRef, useState, useCallback } from "react";

// Exact label order from your main.py
const EXPRESSION_LABELS = ["Angry", "Disgust", "Fear", "Happy", "Sad", "Surprise", "Neutral"];

const EXPRESSION_META = {
    Happy: { emoji: "😊", label: "Confident", bar: "bg-emerald-400", ring: "ring-emerald-500/30", tip: "Great energy — keep it up!" },
    Neutral: { emoji: "😐", label: "Composed", bar: "bg-cyan-400", ring: "ring-cyan-500/30", tip: "Calm and professional." },
    Surprise: { emoji: "😲", label: "Surprised", bar: "bg-amber-400", ring: "ring-amber-500/30", tip: "Stay composed." },
    Fear: { emoji: "😨", label: "Nervous", bar: "bg-orange-400", ring: "ring-orange-500/30", tip: "Take a slow breath." },
    Sad: { emoji: "😞", label: "Uncertain", bar: "bg-indigo-400", ring: "ring-indigo-500/30", tip: "Project more confidence." },
    Angry: { emoji: "😠", label: "Tense", bar: "bg-red-400", ring: "ring-red-500/30", tip: "Relax your face and shoulders." },
    Disgust: { emoji: "🤨", label: "Discomfort", bar: "bg-violet-400", ring: "ring-violet-500/30", tip: "Try to stay neutral." },
};

export default function FacialExpressionOverlay({
    videoRef,
    onExpressionChange,
    intervalMs = 600,
}) {
    const canvasRef = useRef(null);
    const timerRef = useRef(null);

    const [status, setStatus] = useState("connecting"); // connecting | ready | error | no-face
    const [expression, setExpression] = useState("Neutral");
    const [confidence, setConfidence] = useState(0);
    const [allScores, setAllScores] = useState({});
    const [history, setHistory] = useState([]);
    const [serverMsg, setServerMsg] = useState("");

    // Check Flask is alive on mount
    useEffect(() => {
        fetch("/api/analyze-expression", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ image: "" }),
        })
            .then(() => setStatus("ready"))
            .catch(() => {
                setStatus("error");
                setServerMsg("Flask server not running.");
            });
    }, []);

    // Capture current video frame as base64 JPEG
    const captureFrame = useCallback(() => {
        const video = videoRef?.current;
        const canvas = canvasRef.current;
        if (!video || !canvas || video.readyState < 2) return null;

        canvas.width = 320; // smaller = faster transfer
        canvas.height = 240;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(video, 0, 0, 320, 240);
        return canvas.toDataURL("image/jpeg", 0.7); // base64
    }, [videoRef]);

    // Send frame to Flask via Next.js API proxy
    const analyzeFrame = useCallback(async () => {
        const image = captureFrame();
        if (!image) return;

        try {
            const res = await fetch("/api/analyze-expression", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ image }),
            });

            const data = await res.json();

            if (data.error && !data.emotion) {
                setStatus("error");
                setServerMsg(data.error);
                return;
            }

            if (!data.face_detected) {
                setStatus("no-face");
                return;
            }

            setStatus("ready");
            setExpression(data.emotion);
            setConfidence(data.confidence);
            setAllScores(data.all_scores ?? {});
            setHistory((prev) => [...prev.slice(-14), data.emotion]);
            onExpressionChange?.(data.emotion, data.confidence);

        } catch (err) {
            setStatus("error");
            setServerMsg("Cannot reach Flask server.");
        }
    }, [captureFrame, onExpressionChange]);

    // Start interval once ready
    useEffect(() => {
        if (status === "error") return;
        timerRef.current = setInterval(analyzeFrame, intervalMs);
        return () => clearInterval(timerRef.current);
    }, [analyzeFrame, intervalMs, status]);

    const meta = EXPRESSION_META[expression] ?? EXPRESSION_META.Neutral;

    const dominantExpression = history.length
        ? Object.entries(
            history.reduce((acc, e) => { acc[e] = (acc[e] || 0) + 1; return acc; }, {})
        ).sort((a, b) => b[1] - a[1])[0][0]
        : expression;
    const dominantMeta = EXPRESSION_META[dominantExpression] ?? EXPRESSION_META.Neutral;

    // Hidden canvas for frame capture
    const hiddenCanvas = <canvas ref={canvasRef} className="hidden" />;

    // ── Error: Flask not running ──────────────────────────────────────────────
    if (status === "error") {
        return (
            <>
                {hiddenCanvas}
                <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-3 text-xs text-red-400 space-y-2">
                    <p className="font-semibold">⚠ Flask server not running</p>
                    <p className="text-red-500/60">{serverMsg}</p>
                    <p className="text-zinc-500">Start it in a new terminal:</p>
                    <pre className="text-[10px] bg-zinc-900 rounded-lg p-2 text-zinc-400 overflow-x-auto">
                        python emotion_server.py
                    </pre>
                </div>
            </>
        );
    }

    // ── Connecting ────────────────────────────────────────────────────────────
    if (status === "connecting") {
        return (
            <>
                {hiddenCanvas}
                <div className="flex items-center gap-2 text-xs text-zinc-500 py-2">
                    <div className="h-3 w-3 rounded-full border border-cyan-500 border-t-transparent animate-spin" />
                    Connecting to emotion server...
                </div>
            </>
        );
    }

    // ── No face detected ──────────────────────────────────────────────────────
    if (status === "no-face") {
        return (
            <>
                {hiddenCanvas}
                <div className="rounded-xl border border-zinc-700 bg-zinc-800/40 p-3 text-xs text-zinc-500 flex items-center gap-2">
                    <span className="text-xl">👤</span>
                    <span>No face detected — move closer to the camera.</span>
                </div>
            </>
        );
    }

    // ── Main UI ───────────────────────────────────────────────────────────────
    return (
        <div className="space-y-4">
            {hiddenCanvas}

            {/* Primary emotion badge */}
            <div className={`flex items-center gap-3 rounded-xl border border-zinc-700/60 bg-zinc-800/60 p-3 ring-1 ${meta.ring}`}>
                <span className="text-3xl select-none">{meta.emoji}</span>
                <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1.5">
                        <span className="text-sm font-bold text-zinc-100">{meta.label}</span>
                        <span className="text-xs font-mono text-zinc-400">{confidence}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-zinc-700 overflow-hidden">
                        <div
                            className={`h-full rounded-full ${meta.bar} transition-all duration-300`}
                            style={{ width: `${confidence}%` }}
                        />
                    </div>
                    <p className="text-[11px] text-zinc-500 mt-1.5">{meta.tip}</p>
                </div>
            </div>

            {/* All 7 emotion scores bar chart */}
            {Object.keys(allScores).length > 0 && (
                <div className="space-y-1.5 px-0.5">
                    {EXPRESSION_LABELS.map((label) => {
                        const score = allScores[label] ?? 0;
                        const m = EXPRESSION_META[label];
                        const isTop = label === expression;
                        return (
                            <div key={label} className="flex items-center gap-2">
                                <span className="text-sm w-5 select-none">{m.emoji}</span>
                                <div className="flex-1 h-1 rounded-full bg-zinc-800 overflow-hidden">
                                    <div
                                        className={`h-full rounded-full transition-all duration-300 ${m.bar} ${isTop ? "opacity-100" : "opacity-40"}`}
                                        style={{ width: `${score}%` }}
                                    />
                                </div>
                                <span className={`text-[10px] font-mono w-6 text-right ${isTop ? "text-zinc-300" : "text-zinc-600"}`}>
                                    {score}
                                </span>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Session dominant emotion */}
            {history.length >= 5 && (
                <div className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900/60 px-3 py-2">
                    <span className="text-[11px] text-zinc-500 uppercase tracking-wide font-medium">Session vibe</span>
                    <div className="flex items-center gap-1.5">
                        <span className="text-base">{dominantMeta.emoji}</span>
                        <span className="text-xs font-semibold text-zinc-300">{dominantMeta.label}</span>
                    </div>
                </div>
            )}

            {/* History trail */}
            {history.length > 2 && (
                <div className="flex gap-0.5 flex-wrap px-0.5">
                    {history.map((e, i) => (
                        <span
                            key={i}
                            className="text-sm"
                            style={{ opacity: 0.25 + (i / history.length) * 0.75 }}
                            title={e}
                        >
                            {EXPRESSION_META[e]?.emoji ?? "😐"}
                        </span>
                    ))}
                </div>
            )}
        </div>
    );
}