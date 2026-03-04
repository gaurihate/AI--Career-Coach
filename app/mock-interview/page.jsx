"use client";
// app/mock-interview/page.jsx
// SETUP PAGE — user picks role, type, difficulty before starting

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Video, Brain, Smile, Mic, Eye,
    Clock, ChevronRight, ShieldCheck, Zap,
} from "lucide-react";

const INTERVIEW_TYPES = [
    { value: "behavioral", label: "Behavioral" },
    { value: "technical", label: "Technical" },
    { value: "system-design", label: "System Design" },
    { value: "hr", label: "HR / Culture Fit" },
];

const DIFFICULTY_LEVELS = [
    { value: "easy", label: "Entry", sublabel: "0–2 yrs" },
    { value: "medium", label: "Mid", sublabel: "3–5 yrs" },
    { value: "hard", label: "Senior", sublabel: "6+ yrs" },
];

const FEATURES = [
    {
        icon: Brain,
        title: "AI-Powered Questions",
        desc: "Tailored questions for your exact role, interview type, and seniority.",
        accent: "text-violet-400", bg: "bg-violet-500/10",
    },
    {
        icon: Smile,
        title: "Facial Expression Analysis",
        desc: "Your CNN model tracks confidence, nervousness, and composure in real time.",
        accent: "text-cyan-400", bg: "bg-cyan-500/10",
    },
    {
        icon: Mic,
        title: "Questions Read Aloud",
        desc: "Every question is spoken aloud automatically so you can stay focused.",
        accent: "text-amber-400", bg: "bg-amber-500/10",
    },
    {
        icon: Eye,
        title: "Full AI Report & Score",
        desc: "Score out of 100, grade, strengths, improvements, and weekly goals after each session.",
        accent: "text-emerald-400", bg: "bg-emerald-500/10",
    },
];

// Difficulty button with explicit active styling (no data-[] needed)
function DifficultyBtn({ level, selected, onClick }) {
    const activeStyle = {
        easy: "border-emerald-400 bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/30",
        medium: "border-amber-400  bg-amber-500/10  text-amber-400  ring-1 ring-amber-500/30",
        hard: "border-red-400    bg-red-500/10    text-red-400    ring-1 ring-red-500/30",
    };
    const idleStyle = "border-zinc-700 bg-zinc-800/40 text-zinc-500 hover:border-zinc-500 hover:text-zinc-300";

    return (
        <button
            type="button"
            onClick={onClick}
            className={`rounded-xl border px-3 py-3 text-center transition-all w-full
        ${selected ? activeStyle[level.value] : idleStyle}`}
        >
            <p className="text-sm font-semibold leading-tight">{level.label}</p>
            <p className="text-[11px] opacity-60 mt-0.5">{level.sublabel}</p>
        </button>
    );
}

export default function MockInterviewPage() {
    const router = useRouter();

    const [jobRole, setJobRole] = useState("");
    const [interviewType, setInterviewType] = useState("");
    const [difficulty, setDifficulty] = useState("");
    const [questionCount, setQuestionCount] = useState("5");

    // ALL three must be filled for the button to activate
    const roleOk = jobRole.trim().length > 0;
    const typeOk = interviewType !== "";
    const levelOk = difficulty !== "";
    const isReady = roleOk && typeOk && levelOk;

    const estimatedMin = parseInt(questionCount) * 3;
    const estimatedMax = parseInt(questionCount) * 5;

    function handleStart() {
        if (!isReady) return;
        const params = new URLSearchParams({
            role: jobRole.trim(),
            type: interviewType,
            difficulty: difficulty,
            count: questionCount,
        });
        router.push(`/mock-interview/session?${params.toString()}`);
    }

    return (
        <div className="min-h-screen bg-zinc-950 text-zinc-100 pt-24 pb-20 px-4 relative overflow-hidden">

            {/* ── Background ── */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
                <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[600px] h-[400px] rounded-full bg-cyan-500/5 blur-[120px]" />
                <div className="absolute bottom-0 left-0 w-[400px] h-[400px] rounded-full bg-violet-500/5 blur-[120px]" />
                <div className="absolute inset-0 opacity-[0.03]"
                    style={{
                        backgroundImage: "linear-gradient(to right,#71717a 1px,transparent 1px),linear-gradient(to bottom,#71717a 1px,transparent 1px)",
                        backgroundSize: "48px 48px",
                    }}
                />
            </div>

            <div className="container mx-auto max-w-5xl relative">

                {/* ── Hero ── */}
                <div className="text-center mb-12">
                    <div className="inline-flex items-center gap-2 border border-cyan-500/30 bg-cyan-500/5 text-cyan-400 rounded-full px-4 py-1.5 text-sm font-medium mb-5">
                        <Zap className="h-3.5 w-3.5" />
                        AI Mock Interview · Facial Expression Detection
                    </div>
                    <h1 className="text-4xl md:text-5xl font-bold tracking-tight leading-tight mb-4">
                        Practice Like It&apos;s Real.
                        <br />
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-violet-400">
                            Perform When It Matters.
                        </span>
                    </h1>
                    <p className="text-zinc-400 text-base max-w-lg mx-auto">
                        Configure your session below, then hit Start — your camera, AI questions, and expression analysis will all launch together.
                    </p>
                </div>

                {/* ── Two-column layout ── */}
                <div className="grid lg:grid-cols-5 gap-8 items-start">

                    {/* ── LEFT: Setup form ── */}
                    <div className="lg:col-span-2">
                        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6 space-y-5">

                            <div className="flex items-center gap-2 mb-1">
                                <ChevronRight className="h-4 w-4 text-cyan-400 shrink-0" />
                                <div>
                                    <p className="text-sm font-semibold text-zinc-100">Set Up Your Session</p>
                                    <p className="text-xs text-zinc-600">Fill all 3 required fields to unlock start</p>
                                </div>
                            </div>

                            {/* ── Job Role ── */}
                            <div className="space-y-1.5">
                                <Label className="text-zinc-400 text-xs font-semibold uppercase tracking-wide">
                                    Job Role <span className="text-cyan-400 normal-case font-normal">required</span>
                                </Label>
                                <Input
                                    placeholder="e.g. Frontend Engineer, Data Scientist…"
                                    value={jobRole}
                                    onChange={(e) => setJobRole(e.target.value)}
                                    className="bg-zinc-800/60 border-zinc-700 text-zinc-100 placeholder:text-zinc-600 focus-visible:ring-cyan-500 focus-visible:border-cyan-500 h-10"
                                />
                                {roleOk && (
                                    <p className="text-[11px] text-emerald-500 flex items-center gap-1">
                                        <span>✓</span> {jobRole.trim()}
                                    </p>
                                )}
                            </div>

                            {/* ── Interview Type ── */}
                            <div className="space-y-1.5">
                                <Label className="text-zinc-400 text-xs font-semibold uppercase tracking-wide">
                                    Interview Type <span className="text-cyan-400 normal-case font-normal">required</span>
                                </Label>
                                <Select value={interviewType} onValueChange={setInterviewType}>
                                    <SelectTrigger className="bg-zinc-800/60 border-zinc-700 text-zinc-300 h-10">
                                        <SelectValue placeholder="Choose a type…" />
                                    </SelectTrigger>
                                    <SelectContent className="bg-zinc-900 border-zinc-800">
                                        {INTERVIEW_TYPES.map((t) => (
                                            <SelectItem
                                                key={t.value}
                                                value={t.value}
                                                className="text-zinc-300 focus:bg-zinc-800 focus:text-zinc-100 cursor-pointer"
                                            >
                                                {t.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {typeOk && (
                                    <p className="text-[11px] text-emerald-500 flex items-center gap-1">
                                        <span>✓</span> {INTERVIEW_TYPES.find(t => t.value === interviewType)?.label}
                                    </p>
                                )}
                            </div>

                            {/* ── Experience Level ── */}
                            <div className="space-y-1.5">
                                <Label className="text-zinc-400 text-xs font-semibold uppercase tracking-wide">
                                    Experience Level <span className="text-cyan-400 normal-case font-normal">required</span>
                                </Label>
                                <div className="grid grid-cols-3 gap-2">
                                    {DIFFICULTY_LEVELS.map((d) => (
                                        <DifficultyBtn
                                            key={d.value}
                                            level={d}
                                            selected={difficulty === d.value}
                                            onClick={() => setDifficulty(d.value)}
                                        />
                                    ))}
                                </div>
                                {!levelOk && (
                                    <p className="text-[11px] text-zinc-600">Click one to select</p>
                                )}
                            </div>

                            {/* ── Question Count ── */}
                            <div className="space-y-1.5">
                                <Label className="text-zinc-400 text-xs font-semibold uppercase tracking-wide">
                                    Number of Questions
                                </Label>
                                <div className="grid grid-cols-4 gap-2">
                                    {["3", "5", "8", "10"].map((n) => (
                                        <button
                                            key={n}
                                            type="button"
                                            onClick={() => setQuestionCount(n)}
                                            className={`rounded-xl border py-2.5 text-sm font-bold transition-all
                        ${questionCount === n
                                                    ? "border-cyan-500 bg-cyan-500/10 text-cyan-400"
                                                    : "border-zinc-700 bg-zinc-800/40 text-zinc-500 hover:text-zinc-300 hover:border-zinc-600"
                                                }`}
                                        >
                                            {n}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* ── Info strips ── */}
                            <div className="space-y-2">
                                <div className="flex items-center gap-2 text-xs text-zinc-500 bg-zinc-800/40 rounded-lg px-3 py-2">
                                    <Clock className="h-3.5 w-3.5 text-zinc-600 shrink-0" />
                                    Estimated time: {estimatedMin}–{estimatedMax} minutes
                                </div>
                                <div className="flex items-start gap-2 text-xs text-zinc-500 bg-zinc-800/40 rounded-lg px-3 py-2">
                                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
                                    Camera &amp; mic access requested when session starts
                                </div>
                            </div>

                            {/* ── What's missing checklist ── */}
                            {!isReady && (
                                <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 px-4 py-3 space-y-1.5">
                                    <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">Complete to unlock:</p>
                                    {!roleOk && <p className="text-xs text-zinc-500 flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-zinc-600 shrink-0" />Enter a job role</p>}
                                    {!typeOk && <p className="text-xs text-zinc-500 flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-zinc-600 shrink-0" />Choose interview type</p>}
                                    {!levelOk && <p className="text-xs text-zinc-500 flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-zinc-600 shrink-0" />Select experience level</p>}
                                </div>
                            )}

                            {/* ── START BUTTON ── */}
                            <button
                                type="button"
                                onClick={handleStart}
                                disabled={!isReady}
                                className={`w-full flex items-center justify-center gap-2 rounded-xl h-12 text-sm font-bold transition-all duration-200
                  ${isReady
                                        ? "bg-cyan-500 hover:bg-cyan-400 text-zinc-950 shadow-lg shadow-cyan-500/25 cursor-pointer"
                                        : "bg-zinc-800 text-zinc-600 cursor-not-allowed"
                                    }`}
                            >
                                <Video className="h-4 w-4" />
                                {isReady ? "Start Mock Interview →" : "Fill all fields to start"}
                            </button>

                        </div>
                    </div>

                    {/* ── RIGHT: Features ── */}
                    <div className="lg:col-span-3 space-y-4">
                        <p className="text-[11px] font-semibold uppercase tracking-widest text-zinc-600">
                            What happens in your session
                        </p>
                        {FEATURES.map(({ icon: Icon, title, desc, accent, bg }) => (
                            <div key={title} className="flex gap-4 rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-4 hover:border-zinc-700 transition-colors">
                                <div className={`shrink-0 rounded-xl ${bg} p-2.5 h-fit mt-0.5`}>
                                    <Icon className={`h-5 w-5 ${accent}`} />
                                </div>
                                <div>
                                    <p className="font-semibold text-sm text-zinc-200">{title}</p>
                                    <p className="text-zinc-500 text-sm mt-0.5 leading-relaxed">{desc}</p>
                                </div>
                            </div>
                        ))}

                        <div className="rounded-2xl border border-cyan-500/20 bg-cyan-500/5 px-5 py-4 mt-2">
                            <p className="text-xs font-semibold text-cyan-400 uppercase tracking-widest mb-1">Your CNN Model</p>
                            <p className="text-sm text-zinc-400 leading-relaxed">
                                <code className="text-cyan-400/80 font-mono text-xs">best_emotion_model_v3.h5</code> runs
                                on your local Flask server — no conversion needed, full accuracy preserved.
                            </p>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
}