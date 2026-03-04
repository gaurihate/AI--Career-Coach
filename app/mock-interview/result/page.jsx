"use client";
// app/mock-interview/result/page.jsx

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
    CheckCircle2, RotateCcw, BarChart2, ChevronRight,
    Star, TrendingUp, AlertCircle, Target, Zap,
    Lightbulb, Clock, ChevronDown,
} from "lucide-react";

const GRADE_CONFIG = {
    A: { color: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/30", label: "Excellent" },
    B: { color: "text-cyan-400", bg: "bg-cyan-500/10", border: "border-cyan-500/30", label: "Good" },
    C: { color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/30", label: "Average" },
    D: { color: "text-orange-400", bg: "bg-orange-500/10", border: "border-orange-500/30", label: "Needs Work" },
    F: { color: "text-red-400", bg: "bg-red-500/10", border: "border-red-500/30", label: "Keep Practicing" },
};

const EMOTION_EMOJI = { Happy: "😊", Neutral: "😐", Surprise: "😲", Fear: "😨", Sad: "😞", Angry: "😠", Disgust: "🤨" };
const EMOTION_COLOR = {
    Happy: "bg-emerald-400", Neutral: "bg-cyan-400",
    Surprise: "bg-amber-400", Fear: "bg-orange-400",
    Sad: "bg-indigo-400", Angry: "bg-red-400",
    Disgust: "bg-violet-400",
};

function ScoreRing({ score }) {
    const r = 54;
    const circ = 2 * Math.PI * r;
    const dash = (score / 100) * circ;
    const color = score >= 85 ? "#34d399" : score >= 70 ? "#22d3ee" : score >= 55 ? "#fbbf24" : "#f87171";
    return (
        <svg width="140" height="140" className="mx-auto">
            <circle cx="70" cy="70" r={r} fill="none" stroke="#27272a" strokeWidth="10" />
            <circle cx="70" cy="70" r={r} fill="none" stroke={color} strokeWidth="10"
                strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
                transform="rotate(-90 70 70)" style={{ transition: "stroke-dasharray 1s ease" }} />
            <text x="70" y="65" textAnchor="middle" fill={color} fontSize="26" fontWeight="800">{score}</text>
            <text x="70" y="83" textAnchor="middle" fill="#71717a" fontSize="11">/100</text>
        </svg>
    );
}

export default function ResultPage() {
    const params = useSearchParams();
    const router = useRouter();
    const id = params.get("id");
    const hasError = params.get("error");

    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [openQ, setOpenQ] = useState(null);

    useEffect(() => {
        if (!id) { setLoading(false); return; }
        fetch(`/api/mock-interview/result?id=${id}`)
            .then(r => r.json())
            .then(d => { setData(d); setLoading(false); })
            .catch(() => setLoading(false));
    }, [id]);

    if (loading) return (
        <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
            <div className="relative w-14 h-14">
                <div className="absolute inset-0 rounded-full border-2 border-violet-500/20" />
                <div className="absolute inset-0 rounded-full border-2 border-t-violet-400 animate-spin" />
            </div>
        </div>
    );

    if (!data?.interview || hasError) return (
        <div className="min-h-screen bg-zinc-950 flex items-center justify-center text-center px-4">
            <div className="space-y-4">
                <AlertCircle className="h-12 w-12 text-red-400 mx-auto" />
                <p className="text-zinc-300 font-semibold">Could not load result</p>
                <p className="text-zinc-600 text-sm">The interview may not have saved. Make sure the Prisma migration has been run.</p>
                <Button onClick={() => router.push("/mock-interview")} className="bg-cyan-500 text-zinc-950 font-bold">
                    Try Again
                </Button>
            </div>
        </div>
    );

    const { interview } = data;
    const report = interview.report ?? {};
    const score = report.totalScore ?? interview.score ?? 0;
    const grade = report.grade ?? interview.grade ?? "F";
    const gc = GRADE_CONFIG[grade] ?? GRADE_CONFIG.C;
    const emotions = interview.emotionSummary ?? {};
    const breakdown = report.scoreBreakdown ?? {};

    return (
        <div className="min-h-screen bg-zinc-950 text-zinc-100 pt-24 pb-16 px-4 relative">
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-violet-500/5 blur-[120px] rounded-full" />
            </div>

            <div className="container mx-auto max-w-3xl relative space-y-6">

                {/* Header */}
                <div className="text-center space-y-2">
                    <div className="w-14 h-14 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mx-auto">
                        <CheckCircle2 className="h-7 w-7 text-emerald-400" />
                    </div>
                    <h1 className="text-3xl font-bold">Interview Complete</h1>
                    <p className="text-zinc-500 text-sm capitalize">
                        {interview.role} · {interview.interviewType} · {interview.difficulty}
                    </p>
                </div>

                {/* Score ring + grade */}
                <div className={`rounded-2xl border ${gc.border} ${gc.bg} p-6`}>
                    <div className="flex flex-col md:flex-row items-center gap-6">
                        <ScoreRing score={score} />
                        <div className="flex-1 space-y-3 text-center md:text-left">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500 mb-1">Grade</p>
                                <span className={`text-5xl font-black ${gc.color}`}>{grade}</span>
                                <span className={`ml-2 text-lg font-semibold ${gc.color}`}>{gc.label}</span>
                            </div>
                            {/* Score breakdown bars */}
                            {breakdown.expressionScore !== undefined && (
                                <div className="space-y-2">
                                    {[
                                        { label: "Expression", score: breakdown.expressionScore, max: 40, note: breakdown.expressionNote },
                                        { label: "Time Management", score: breakdown.timeManagement, max: 30, note: breakdown.timeNote },
                                        { label: "Consistency", score: breakdown.consistency, max: 30, note: breakdown.consistencyNote },
                                    ].map(({ label, score: s, max, note }) => (
                                        <div key={label}>
                                            <div className="flex justify-between text-xs mb-1">
                                                <span className="text-zinc-400">{label}</span>
                                                <span className="text-zinc-300 font-mono font-bold">{s}/{max}</span>
                                            </div>
                                            <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                                                <div className={`h-full rounded-full ${gc.color.replace("text-", "bg-")}`}
                                                    style={{ width: `${(s / max) * 100}%` }} />
                                            </div>
                                            {note && <p className="text-[10px] text-zinc-600 mt-0.5">{note}</p>}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Overall feedback */}
                {report.overallFeedback && (
                    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
                        <p className="text-xs font-bold uppercase tracking-widest text-zinc-500 mb-3">Overall Feedback</p>
                        <p className="text-sm text-zinc-300 leading-relaxed">{report.overallFeedback}</p>
                    </div>
                )}

                {/* Emotion breakdown */}
                <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-3">
                    <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">Emotion Analysis</p>
                    {Object.entries(emotions).sort((a, b) => b[1] - a[1]).map(([emotion, pct]) => (
                        <div key={emotion} className="flex items-center gap-3">
                            <span className="text-xl w-7">{EMOTION_EMOJI[emotion] ?? "😐"}</span>
                            <div className="flex-1">
                                <div className="flex justify-between text-xs mb-1">
                                    <span className="text-zinc-400">{emotion}</span>
                                    <span className="text-zinc-500 font-mono">{pct}%</span>
                                </div>
                                <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                                    <div className={`h-full rounded-full ${EMOTION_COLOR[emotion] ?? "bg-zinc-500"}`}
                                        style={{ width: `${pct}%` }} />
                                </div>
                            </div>
                        </div>
                    ))}
                    {report.emotionJourney && (
                        <p className="text-sm text-zinc-400 border-t border-zinc-800 pt-3 leading-relaxed">
                            {report.emotionJourney}
                        </p>
                    )}
                </div>

                {/* Strengths + Improvements */}
                {(report.strengths || report.improvements) && (
                    <div className="grid md:grid-cols-2 gap-4">
                        {report.strengths && (
                            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-3">
                                <p className="text-xs font-bold uppercase tracking-widest text-emerald-400 flex items-center gap-1.5">
                                    <Star className="h-3.5 w-3.5" /> Strengths
                                </p>
                                {report.strengths.map((s, i) => (
                                    <div key={i} className="flex gap-2 text-sm text-zinc-300">
                                        <span className="text-emerald-500 shrink-0 mt-0.5">✓</span>{s}
                                    </div>
                                ))}
                            </div>
                        )}
                        {report.improvements && (
                            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-3">
                                <p className="text-xs font-bold uppercase tracking-widest text-amber-400 flex items-center gap-1.5">
                                    <TrendingUp className="h-3.5 w-3.5" /> Areas to Improve
                                </p>
                                {report.improvements.map((s, i) => (
                                    <div key={i} className="flex gap-2 text-sm text-zinc-300">
                                        <span className="text-amber-500 shrink-0 mt-0.5">→</span>{s}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* Body language tips */}
                {report.bodyLanguageTips?.length > 0 && (
                    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-2">
                        <p className="text-xs font-bold uppercase tracking-widest text-cyan-400 flex items-center gap-1.5 mb-3">
                            <Zap className="h-3.5 w-3.5" /> Body Language Tips
                        </p>
                        {report.bodyLanguageTips.map((tip, i) => (
                            <div key={i} className="flex gap-2 text-sm text-zinc-300">
                                <Zap className="h-3.5 w-3.5 text-cyan-500 mt-0.5 shrink-0" />{tip}
                            </div>
                        ))}
                    </div>
                )}

                {/* ── PER-QUESTION: feedback + ideal answer ── */}
                {report.questionFeedback?.length > 0 && (
                    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-3">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">
                                Per-Question Feedback & Ideal Answers
                            </p>
                            <p className="text-xs text-zinc-600 mt-1">
                                👆 Click any question to expand the ideal answer
                            </p>
                        </div>

                        {report.questionFeedback.map((qf, i) => (
                            <div key={i} className="rounded-xl border border-zinc-800 overflow-hidden">
                                {/* Clickable header */}
                                <button
                                    onClick={() => setOpenQ(openQ === i ? null : i)}
                                    className="w-full flex items-start gap-3 p-4 text-left hover:bg-zinc-800/50 transition-colors"
                                >
                                    <span className="rounded-lg border border-zinc-700 bg-zinc-800 px-2 py-0.5 text-xs font-mono text-zinc-400 shrink-0 mt-0.5">
                                        Q{qf.questionNo}
                                    </span>
                                    <div className="flex-1 min-w-0 space-y-1">
                                        <p className="text-sm font-medium text-zinc-200 leading-snug">{qf.question}</p>
                                        <div className="flex flex-wrap gap-3 text-xs text-zinc-500">
                                            <span>{EMOTION_EMOJI[qf.emotionShown] ?? "😐"} {qf.emotionShown}</span>
                                            <span className="flex items-center gap-1">
                                                <Clock className="h-3 w-3" />{qf.timeTaken}s
                                            </span>
                                        </div>
                                        <p className="text-xs text-zinc-500">{qf.expressionFeedback}</p>
                                        <p className="text-xs text-zinc-600">{qf.timeFeedback}</p>
                                    </div>
                                    <ChevronDown className={`h-4 w-4 text-zinc-600 shrink-0 transition-transform duration-200 ${openQ === i ? "rotate-180" : ""}`} />
                                </button>

                                {/* Ideal answer — expanded */}
                                {openQ === i && (
                                    <div className="border-t border-zinc-800 bg-emerald-500/5 p-4 space-y-2">
                                        <p className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                                            <Lightbulb className="h-3.5 w-3.5" /> Ideal Answer for this Question
                                        </p>
                                        <p className="text-sm text-zinc-300 leading-relaxed">{qf.idealAnswer}</p>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}

                {/* Weekly goals */}
                {report.weeklyGoals?.length > 0 && (
                    <div className="rounded-2xl border border-violet-500/20 bg-violet-500/5 p-5 space-y-3">
                        <p className="text-xs font-bold uppercase tracking-widest text-violet-400 flex items-center gap-1.5">
                            <Target className="h-3.5 w-3.5" /> This Week's Goals
                        </p>
                        {report.weeklyGoals.map((g, i) => (
                            <div key={i} className="flex gap-3 text-sm text-zinc-300 items-start">
                                <span className="rounded-full bg-violet-500/20 text-violet-400 text-[11px] font-bold w-5 h-5 flex items-center justify-center shrink-0 mt-0.5">{i + 1}</span>
                                {g}
                            </div>
                        ))}
                    </div>
                )}

                {/* Motivational */}
                {report.motivationalNote && (
                    <div className="rounded-2xl border border-cyan-500/20 bg-cyan-500/5 px-5 py-4 text-center">
                        <p className="text-sm text-cyan-300 italic">"{report.motivationalNote}"</p>
                    </div>
                )}

                {/* Actions */}
                <div className="flex gap-3 pt-2">
                    <Button variant="outline" onClick={() => router.push("/mock-interview")}
                        className="flex-1 border-zinc-700 text-zinc-300 hover:bg-zinc-800 gap-2">
                        <RotateCcw className="h-4 w-4" /> Try Again
                    </Button>
                    <Button variant="outline" onClick={() => router.push("/mock-interview/history")}
                        className="flex-1 border-zinc-700 text-zinc-300 hover:bg-zinc-800 gap-2">
                        <BarChart2 className="h-4 w-4" /> History
                    </Button>
                    <Button onClick={() => router.push("/dashboard")}
                        className="flex-1 bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-bold gap-2">
                        Dashboard <ChevronRight className="h-4 w-4" />
                    </Button>
                </div>
            </div>
        </div>
    );
}