"use client";
// app/mock-interview/history/page.jsx
// Dashboard showing all past interviews, score trend, emotion breakdown, improvement

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
    TrendingUp, Video, BarChart2, Calendar,
    ChevronRight, RotateCcw, Zap, Award,
} from "lucide-react";

const GRADE_COLOR = {
    A: "text-emerald-400 bg-emerald-500/10 border-emerald-500/30",
    B: "text-cyan-400 bg-cyan-500/10 border-cyan-500/30",
    C: "text-amber-400 bg-amber-500/10 border-amber-500/30",
    D: "text-orange-400 bg-orange-500/10 border-orange-500/30",
    F: "text-red-400 bg-red-500/10 border-red-500/30",
};
const EMOTION_EMOJI = { Happy: "😊", Neutral: "😐", Surprise: "😲", Fear: "😨", Sad: "😞", Angry: "😠", Disgust: "🤨" };

function ScoreSparkline({ scores }) {
    if (scores.length < 2) return null;
    const max = 100, min = 0, h = 48, w = 180;
    const pts = scores.map((s, i) => {
        const x = (i / (scores.length - 1)) * w;
        const y = h - ((s - min) / (max - min)) * h;
        return `${x},${y}`;
    }).join(" ");
    const trend = scores[scores.length - 1] - scores[0];
    return (
        <div className="flex items-end gap-3">
            <svg width={w} height={h} className="overflow-visible">
                <polyline fill="none" stroke="#06b6d4" strokeWidth="2" strokeLinejoin="round" points={pts} />
                {scores.map((s, i) => {
                    const x = (i / (scores.length - 1)) * w;
                    const y = h - ((s - min) / (max - min)) * h;
                    return <circle key={i} cx={x} cy={y} r="3" fill="#06b6d4" />;
                })}
            </svg>
            <span className={`text-xs font-semibold ${trend >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                {trend >= 0 ? "+" : ""}{trend} pts
            </span>
        </div>
    );
}

export default function MockInterviewHistoryPage() {
    const router = useRouter();
    const [interviews, setInterviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState("all"); // all | behavioral | technical | hr

    useEffect(() => {
        fetch("/api/mock-interview/history")
            .then((r) => r.json())
            .then((d) => { setInterviews(d.interviews ?? []); setLoading(false); })
            .catch(() => setLoading(false));
    }, []);

    const filtered = filter === "all"
        ? interviews
        : interviews.filter((i) => i.interviewType === filter);

    // Stats
    const avgScore = interviews.length
        ? Math.round(interviews.reduce((s, i) => s + i.score, 0) / interviews.length)
        : 0;
    const bestScore = interviews.length ? Math.max(...interviews.map((i) => i.score)) : 0;
    const recentScores = [...interviews].reverse().slice(-8).map((i) => i.score);

    // Aggregate emotion across all interviews
    const allEmotions = {};
    interviews.forEach((iv) => {
        const es = iv.emotionSummary ?? {};
        Object.entries(es).forEach(([e, pct]) => {
            allEmotions[e] = (allEmotions[e] || 0) + pct;
        });
    });
    const emotionTotal = Object.values(allEmotions).reduce((a, b) => a + b, 0) || 1;
    const normalizedEmotions = Object.entries(allEmotions)
        .map(([e, v]) => [e, Math.round((v / emotionTotal) * 100)])
        .sort((a, b) => b[1] - a[1]);

    const TYPES = ["all", "behavioral", "technical", "system-design", "hr"];

    if (loading) {
        return (
            <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
                <div className="relative w-14 h-14">
                    <div className="absolute inset-0 rounded-full border-2 border-cyan-500/20" />
                    <div className="absolute inset-0 rounded-full border-2 border-t-cyan-400 animate-spin" />
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-zinc-950 text-zinc-100 pt-24 pb-16 px-4 relative">
            <div
                className="pointer-events-none fixed inset-0 opacity-[0.025]"
                style={{
                    backgroundImage: "linear-gradient(to right,#71717a 1px,transparent 1px),linear-gradient(to bottom,#71717a 1px,transparent 1px)",
                    backgroundSize: "48px 48px",
                }}
            />
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-cyan-500/4 blur-[120px] rounded-full" />
            </div>

            <div className="container mx-auto max-w-5xl relative space-y-8">

                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold">Interview History</h1>
                        <p className="text-zinc-500 text-sm mt-1">{interviews.length} session{interviews.length !== 1 ? "s" : ""} completed</p>
                    </div>
                    <Button className="gap-2 bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-bold"
                        onClick={() => router.push("/mock-interview")}>
                        <Video className="h-4 w-4" /> New Session
                    </Button>
                </div>

                {interviews.length === 0 ? (
                    /* Empty state */
                    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-16 text-center space-y-4">
                        <Video className="h-12 w-12 text-zinc-700 mx-auto" />
                        <p className="text-zinc-400 font-medium">No interviews yet</p>
                        <p className="text-zinc-600 text-sm">Complete your first mock interview to see your progress here.</p>
                        <Button className="bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-bold mt-2 gap-2"
                            onClick={() => router.push("/mock-interview")}>
                            Start First Interview <ChevronRight className="h-4 w-4" />
                        </Button>
                    </div>
                ) : (
                    <>
                        {/* Stats row */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            {[
                                { label: "Sessions", value: interviews.length, icon: Video, color: "text-cyan-400" },
                                { label: "Avg Score", value: `${avgScore}`, icon: BarChart2, color: "text-violet-400" },
                                { label: "Best Score", value: `${bestScore}`, icon: Award, color: "text-emerald-400" },
                                {
                                    label: "Improvement", value: recentScores.length >= 2
                                        ? `${recentScores[recentScores.length - 1] - recentScores[0] >= 0 ? "+" : ""}${recentScores[recentScores.length - 1] - recentScores[0]}`
                                        : "—",
                                    icon: TrendingUp, color: "text-amber-400"
                                },
                            ].map(({ label, value, icon: Icon, color }) => (
                                <div key={label} className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
                                    <Icon className={`h-4 w-4 ${color} mb-2`} />
                                    <p className="text-2xl font-bold text-zinc-100">{value}</p>
                                    <p className="text-xs text-zinc-500 mt-0.5">{label}</p>
                                </div>
                            ))}
                        </div>

                        <div className="grid md:grid-cols-2 gap-6">
                            {/* Score trend */}
                            {recentScores.length >= 2 && (
                                <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-3">
                                    <p className="text-xs font-semibold uppercase tracking-widest text-zinc-600">Score Trend</p>
                                    <ScoreSparkline scores={recentScores} />
                                    <p className="text-xs text-zinc-600">Last {recentScores.length} sessions</p>
                                </div>
                            )}

                            {/* Emotion summary */}
                            {normalizedEmotions.length > 0 && (
                                <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-3">
                                    <p className="text-xs font-semibold uppercase tracking-widest text-zinc-600">Overall Emotion Profile</p>
                                    {normalizedEmotions.slice(0, 5).map(([emotion, pct]) => (
                                        <div key={emotion} className="flex items-center gap-3">
                                            <span className="text-lg w-7">{EMOTION_EMOJI[emotion] ?? "😐"}</span>
                                            <div className="flex-1">
                                                <div className="flex justify-between text-xs mb-1">
                                                    <span className="text-zinc-400">{emotion}</span>
                                                    <span className="font-mono text-zinc-500">{pct}%</span>
                                                </div>
                                                <div className="h-1 rounded-full bg-zinc-800 overflow-hidden">
                                                    <div
                                                        className={`h-full rounded-full ${["Happy", "Neutral"].includes(emotion) ? "bg-emerald-400" : "bg-red-400"}`}
                                                        style={{ width: `${pct}%` }}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Filter tabs */}
                        <div className="flex gap-2 flex-wrap">
                            {TYPES.map((t) => (
                                <button key={t} onClick={() => setFilter(t)}
                                    className={`rounded-full border px-4 py-1.5 text-xs font-medium capitalize transition-all ${filter === t
                                            ? "border-cyan-500 bg-cyan-500/10 text-cyan-400"
                                            : "border-zinc-700 bg-zinc-900 text-zinc-500 hover:text-zinc-300"
                                        }`}>
                                    {t === "all" ? "All Types" : t}
                                </button>
                            ))}
                        </div>

                        {/* Interview list */}
                        <div className="space-y-3">
                            {filtered.map((iv) => {
                                const gc = GRADE_COLOR[iv.grade] ?? GRADE_COLOR.C;
                                const dominant = iv.dominantEmotion;
                                return (
                                    <div key={iv.id}
                                        onClick={() => router.push(`/mock-interview/result?id=${iv.id}`)}
                                        className="group flex items-center gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4 hover:border-zinc-600 hover:bg-zinc-900/70 transition-all cursor-pointer">

                                        {/* Grade badge */}
                                        <div className={`rounded-xl border w-12 h-12 flex items-center justify-center shrink-0 ${gc}`}>
                                            <span className="text-xl font-black">{iv.grade}</span>
                                        </div>

                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <p className="font-semibold text-zinc-200 text-sm">{iv.role}</p>
                                                <span className="text-xs rounded-full border border-zinc-700 bg-zinc-800 px-2 py-0.5 text-zinc-500 capitalize">{iv.interviewType}</span>
                                                <span className="text-xs rounded-full border border-zinc-700 bg-zinc-800 px-2 py-0.5 text-zinc-500 capitalize">{iv.difficulty}</span>
                                            </div>
                                            <div className="flex items-center gap-3 mt-1 text-xs text-zinc-600">
                                                <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{new Date(iv.completedAt).toLocaleDateString()}</span>
                                                <span>{iv.totalQuestions} questions</span>
                                                <span>{EMOTION_EMOJI[dominant] ?? "😐"} {dominant}</span>
                                            </div>
                                        </div>

                                        <div className="text-right shrink-0">
                                            <p className="text-xl font-bold text-zinc-100">{iv.score}<span className="text-xs text-zinc-600">/100</span></p>
                                            <ChevronRight className="h-4 w-4 text-zinc-600 ml-auto mt-1 group-hover:text-zinc-400 transition-colors" />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}