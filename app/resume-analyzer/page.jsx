"use client";
// app/resume-analyzer/page.jsx

import { useState, useRef, useCallback } from "react";
import {
    Upload, FileText, CheckCircle2, AlertCircle, TrendingUp,
    Target, Zap, Star, ChevronDown, ChevronRight, RotateCcw,
    Download, Sparkles, Shield, Eye, BarChart3, Plus, Copy, Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";

// ── Score ring ──────────────────────────────────────────────────────────────
function ScoreRing({ score, size = 160 }) {
    const r = size * 0.38;
    const circ = 2 * Math.PI * r;
    const dash = (score / 100) * circ;
    const color =
        score >= 80 ? "#34d399" :
            score >= 60 ? "#22d3ee" :
                score >= 40 ? "#fbbf24" : "#f87171";
    const label =
        score >= 80 ? "Excellent" :
            score >= 60 ? "Good" :
                score >= 40 ? "Average" : "Needs Work";

    return (
        <div className="flex flex-col items-center gap-2">
            <svg width={size} height={size}>
                <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#27272a" strokeWidth="10" />
                <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth="10"
                    strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
                    transform={`rotate(-90 ${size / 2} ${size / 2})`}
                    style={{ transition: "stroke-dasharray 1.2s ease" }} />
                <text x={size / 2} y={size / 2 - 8} textAnchor="middle" fill={color} fontSize={size * 0.22} fontWeight="800">{score}</text>
                <text x={size / 2} y={size / 2 + 14} textAnchor="middle" fill="#71717a" fontSize={size * 0.09}>/100</text>
            </svg>
            <span style={{ color }} className="text-sm font-bold">{label}</span>
        </div>
    );
}

// ── Collapsible section ──────────────────────────────────────────────────────
function Section({ title, icon: Icon, color = "text-zinc-400", children, defaultOpen = false }) {
    const [open, setOpen] = useState(defaultOpen);
    return (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 overflow-hidden">
            <button onClick={() => setOpen(v => !v)}
                className="w-full flex items-center justify-between px-5 py-4 hover:bg-zinc-800/40 transition-colors">
                <div className="flex items-center gap-2.5">
                    <Icon className={`h-4 w-4 ${color}`} />
                    <p className="text-sm font-semibold text-zinc-200">{title}</p>
                </div>
                <ChevronDown className={`h-4 w-4 text-zinc-600 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
            </button>
            {open && <div className="px-5 pb-5 border-t border-zinc-800/60">{children}</div>}
        </div>
    );
}

// ── Copy button ──────────────────────────────────────────────────────────────
function CopyBtn({ text }) {
    const [copied, setCopied] = useState(false);
    const copy = () => {
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };
    return (
        <button onClick={copy} className="p-1.5 rounded-lg hover:bg-zinc-700 transition-colors text-zinc-500 hover:text-zinc-300">
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
        </button>
    );
}

// ── Main page ────────────────────────────────────────────────────────────────
export default function ResumeAnalyzerPage() {
    const fileInputRef = useRef(null);
    const [file, setFile] = useState(null);
    const [jobRole, setJobRole] = useState("");
    const [jobDesc, setJobDesc] = useState("");
    const [phase, setPhase] = useState("upload"); // upload | analyzing | result
    const [result, setResult] = useState(null);
    const [error, setError] = useState(null);
    const [dragging, setDragging] = useState(false);

    const handleFile = (f) => {
        if (!f) return;
        const allowed = ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "text/plain"];
        if (!allowed.includes(f.type) && !f.name.endsWith(".pdf") && !f.name.endsWith(".docx") && !f.name.endsWith(".txt")) {
            setError("Please upload a PDF, DOCX, or TXT file.");
            return;
        }
        if (f.size > 5 * 1024 * 1024) { setError("File must be under 5MB."); return; }
        setFile(f);
        setError(null);
    };

    const onDrop = useCallback((e) => {
        e.preventDefault(); setDragging(false);
        handleFile(e.dataTransfer.files[0]);
    }, []);

    const analyze = async () => {
        if (!file) return;
        setPhase("analyzing");
        setError(null);
        try {
            const formData = new FormData();
            formData.append("resume", file);
            if (jobRole) formData.append("jobRole", jobRole);
            if (jobDesc) formData.append("jobDescription", jobDesc);

            const res = await fetch("/api/resume-analyzer", { method: "POST", body: formData });
            const data = await res.json();
            if (data.error) throw new Error(data.error);
            setResult(data);
            setPhase("result");
        } catch (err) {
            setError(err.message || "Analysis failed. Please try again.");
            setPhase("upload");
        }
    };

    const reset = () => { setFile(null); setJobRole(""); setJobDesc(""); setResult(null); setError(null); setPhase("upload"); };

    // ── UPLOAD PHASE ───────────────────────────────────────────────────────────
    if (phase === "upload") return (
        <div className="min-h-screen bg-zinc-950 text-zinc-100 pt-24 pb-20 px-4 relative overflow-hidden">
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
                <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[700px] h-[400px] rounded-full bg-emerald-500/5 blur-[120px]" />
                <div className="absolute bottom-0 right-0 w-[400px] h-[400px] rounded-full bg-cyan-500/5 blur-[120px]" />
                <div className="absolute inset-0 opacity-[0.03]"
                    style={{ backgroundImage: "linear-gradient(to right,#71717a 1px,transparent 1px),linear-gradient(to bottom,#71717a 1px,transparent 1px)", backgroundSize: "48px 48px" }} />
            </div>

            <div className="container mx-auto max-w-4xl relative">
                {/* Hero */}
                <div className="text-center mb-12">
                    <div className="inline-flex items-center gap-2 border border-emerald-500/30 bg-emerald-500/5 text-emerald-400 rounded-full px-4 py-1.5 text-sm font-medium mb-5">
                        <Sparkles className="h-3.5 w-3.5" /> AI Resume Analyzer · ATS Score · Gemini 2.5
                    </div>
                    <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">
                        Get Your Resume<br />
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400">ATS-Ready in Minutes</span>
                    </h1>
                    <p className="text-zinc-400 max-w-xl mx-auto">Upload your resume and get an instant ATS score, keyword analysis, improvement tips, and ready-to-use content to boost your chances.</p>
                </div>

                <div className="grid lg:grid-cols-3 gap-6">
                    {/* Upload form */}
                    <div className="lg:col-span-2 space-y-5">
                        {/* Drop zone */}
                        <div
                            onDragOver={e => { e.preventDefault(); setDragging(true); }}
                            onDragLeave={() => setDragging(false)}
                            onDrop={onDrop}
                            onClick={() => !file && fileInputRef.current?.click()}
                            className={`relative rounded-2xl border-2 border-dashed transition-all duration-200 cursor-pointer
                ${file ? "border-emerald-500/50 bg-emerald-500/5" : dragging ? "border-cyan-400 bg-cyan-500/5" : "border-zinc-700 bg-zinc-900/40 hover:border-zinc-600 hover:bg-zinc-900/60"}`}>
                            <input ref={fileInputRef} type="file" accept=".pdf,.docx,.txt" className="hidden"
                                onChange={e => handleFile(e.target.files[0])} />

                            {file ? (
                                <div className="flex items-center gap-4 p-6">
                                    <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-3">
                                        <FileText className="h-8 w-8 text-emerald-400" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="font-semibold text-emerald-300 truncate">{file.name}</p>
                                        <p className="text-sm text-zinc-500 mt-0.5">{(file.size / 1024).toFixed(1)} KB · Ready to analyze</p>
                                    </div>
                                    <button onClick={e => { e.stopPropagation(); setFile(null); }}
                                        className="rounded-lg p-2 hover:bg-zinc-700 text-zinc-500 hover:text-red-400 transition-colors">
                                        <RotateCcw className="h-4 w-4" />
                                    </button>
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center py-14 gap-4">
                                    <div className="rounded-2xl bg-zinc-800 border border-zinc-700 p-5">
                                        <Upload className="h-10 w-10 text-zinc-400" />
                                    </div>
                                    <div className="text-center">
                                        <p className="font-semibold text-zinc-300">Drop your resume here</p>
                                        <p className="text-sm text-zinc-600 mt-1">or click to browse · PDF, DOCX, TXT · Max 5MB</p>
                                    </div>
                                </div>
                            )}
                        </div>

                        {error && (
                            <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/5 px-4 py-3 text-sm text-red-400">
                                <AlertCircle className="h-4 w-4 shrink-0" />{error}
                            </div>
                        )}

                        {/* Optional fields */}
                        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-4">
                            <div>
                                <p className="text-xs font-bold uppercase tracking-widest text-zinc-500 mb-3">
                                    Optional — for better results
                                </p>
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wide">
                                    Target Job Role / Technology
                                </label>
                                <input value={jobRole} onChange={e => setJobRole(e.target.value)}
                                    placeholder="e.g. React Developer, Data Scientist, Product Manager…"
                                    className="w-full rounded-xl bg-zinc-800/60 border border-zinc-700 px-4 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/30" />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wide">
                                    Job Description <span className="text-zinc-600 font-normal normal-case">(paste for ATS keyword matching)</span>
                                </label>
                                <textarea value={jobDesc} onChange={e => setJobDesc(e.target.value)}
                                    placeholder="Paste the job description here for precise ATS keyword matching…"
                                    rows={4}
                                    className="w-full rounded-xl bg-zinc-800/60 border border-zinc-700 px-4 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/30 resize-none" />
                            </div>
                        </div>

                        <button onClick={analyze} disabled={!file}
                            className={`w-full flex items-center justify-center gap-2 rounded-xl h-13 py-3.5 text-sm font-bold transition-all duration-200
                ${file ? "bg-emerald-500 hover:bg-emerald-400 text-zinc-950 shadow-lg shadow-emerald-500/25 cursor-pointer" : "bg-zinc-800 text-zinc-600 cursor-not-allowed"}`}>
                            <Sparkles className="h-4 w-4" />
                            {file ? "Analyze My Resume →" : "Upload a resume to continue"}
                        </button>
                    </div>

                    {/* What you get */}
                    <div className="space-y-3">
                        <p className="text-[11px] font-bold uppercase tracking-widest text-zinc-600">What you'll get</p>
                        {[
                            { icon: BarChart3, color: "text-emerald-400", bg: "bg-emerald-500/10", title: "ATS Score /100", desc: "Instant score showing how well your resume passes ATS systems" },
                            { icon: Target, color: "text-cyan-400", bg: "bg-cyan-500/10", title: "Keyword Analysis", desc: "Missing keywords from the job description with priority ranking" },
                            { icon: TrendingUp, color: "text-violet-400", bg: "bg-violet-500/10", title: "Section Scores", desc: "Individual scores for Experience, Skills, Education, Format" },
                            { icon: Zap, color: "text-amber-400", bg: "bg-amber-500/10", title: "Improvement Tips", desc: "Specific, actionable tips for each section of your resume" },
                            { icon: Star, color: "text-pink-400", bg: "bg-pink-500/10", title: "Ready-to-Use Content", desc: "Bullet points, summaries, and skills you can copy-paste directly" },
                            { icon: Shield, color: "text-orange-400", bg: "bg-orange-500/10", title: "ATS Formatting Tips", desc: "Format fixes to ensure ATS systems can read your resume" },
                        ].map(({ icon: Icon, color, bg, title, desc }) => (
                            <div key={title} className="flex gap-3 rounded-xl border border-zinc-800/60 bg-zinc-900/30 p-3.5 hover:border-zinc-700 transition-colors">
                                <div className={`rounded-lg ${bg} p-2 h-fit shrink-0`}><Icon className={`h-4 w-4 ${color}`} /></div>
                                <div>
                                    <p className="text-sm font-semibold text-zinc-200">{title}</p>
                                    <p className="text-xs text-zinc-500 mt-0.5 leading-relaxed">{desc}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );

    // ── ANALYZING PHASE ────────────────────────────────────────────────────────
    if (phase === "analyzing") return (
        <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
            <div className="text-center space-y-6">
                <div className="relative mx-auto w-20 h-20">
                    <div className="absolute inset-0 rounded-full border-2 border-emerald-500/20" />
                    <div className="absolute inset-0 rounded-full border-2 border-t-emerald-400 animate-spin" />
                    <div className="absolute inset-3 rounded-full border-2 border-cyan-500/20" />
                    <div className="absolute inset-3 rounded-full border-2 border-b-cyan-400 animate-spin" style={{ animationDirection: "reverse", animationDuration: "1.5s" }} />
                    <Sparkles className="absolute inset-0 m-auto h-6 w-6 text-emerald-400" />
                </div>
                <div>
                    <p className="text-xl font-bold text-zinc-100">Analyzing your resume…</p>
                    <p className="text-sm text-zinc-500 mt-2">scoring, and generating improvements</p>
                </div>
                <div className="flex flex-col gap-2 text-xs text-zinc-600 items-center">
                    {["Parsing resume content", "Running ATS simulation", "Checking keyword density", "Scoring each section", "Generating improvement content"].map((s, i) => (
                        <div key={i} className="flex items-center gap-2">
                            <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" style={{ animationDelay: `${i * 0.3}s` }} />
                            {s}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );

    // ── RESULT PHASE ───────────────────────────────────────────────────────────
    if (phase === "result" && result) {
        const r = result;
        return (
            <div className="min-h-screen bg-zinc-950 text-zinc-100 pt-24 pb-20 px-4 relative">
                <div className="pointer-events-none absolute inset-0 overflow-hidden">
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-emerald-500/5 blur-[120px] rounded-full" />
                </div>

                <div className="container mx-auto max-w-4xl relative space-y-5">
                    {/* Header */}
                    <div className="flex items-center justify-between">
                        <div>
                            <h1 className="text-2xl font-bold">Resume Analysis Report</h1>
                            <p className="text-zinc-500 text-sm mt-0.5">{file?.name}{jobRole ? ` · ${jobRole}` : ""}</p>
                        </div>
                        <button onClick={reset}
                            className="flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800/60 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-700 transition-colors">
                            <RotateCcw className="h-3.5 w-3.5" /> New Analysis
                        </button>
                    </div>

                    {/* Score overview */}
                    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
                        <div className="flex flex-col md:flex-row items-center gap-8">
                            <ScoreRing score={r.atsScore} />
                            <div className="flex-1 space-y-4 w-full">
                                <div>
                                    <p className="text-xs font-bold uppercase tracking-widest text-zinc-500 mb-1">ATS Score</p>
                                    <p className="text-sm text-zinc-300 leading-relaxed">{r.scoreSummary}</p>
                                </div>
                                {/* Section scores */}
                                {r.sectionScores && (
                                    <div className="grid grid-cols-2 gap-3">
                                        {Object.entries(r.sectionScores).map(([section, score]) => {
                                            const color = score >= 80 ? "bg-emerald-500" : score >= 60 ? "bg-cyan-500" : score >= 40 ? "bg-amber-500" : "bg-red-500";
                                            const textColor = score >= 80 ? "text-emerald-400" : score >= 60 ? "text-cyan-400" : score >= 40 ? "text-amber-400" : "text-red-400";
                                            return (
                                                <div key={section}>
                                                    <div className="flex justify-between text-xs mb-1">
                                                        <span className="text-zinc-400 capitalize">{section}</span>
                                                        <span className={`font-mono font-bold ${textColor}`}>{score}/100</span>
                                                    </div>
                                                    <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                                                        <div className={`h-full rounded-full ${color} transition-all duration-1000`} style={{ width: `${score}%` }} />
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Keywords */}
                    {r.keywords && (
                        <Section title="Keyword Analysis" icon={Target} color="text-cyan-400" defaultOpen>
                            <div className="pt-4 space-y-5">
                                {r.keywords.present?.length > 0 && (
                                    <div>
                                        <p className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-2.5">✓ Found in your resume ({r.keywords.present.length})</p>
                                        <div className="flex flex-wrap gap-2">
                                            {r.keywords.present.map(k => (
                                                <span key={k} className="rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 px-3 py-1 text-xs font-medium">{k}</span>
                                            ))}
                                        </div>
                                    </div>
                                )}
                                {r.keywords.missing?.length > 0 && (
                                    <div>
                                        <p className="text-xs font-bold text-red-400 uppercase tracking-widest mb-2.5">✗ Missing — Add these ({r.keywords.missing.length})</p>
                                        <div className="flex flex-wrap gap-2">
                                            {r.keywords.missing.map(k => (
                                                <span key={k} className="rounded-full border border-red-500/30 bg-red-500/10 text-red-300 px-3 py-1 text-xs font-medium">{k}</span>
                                            ))}
                                        </div>
                                    </div>
                                )}
                                {r.keywords.recommended?.length > 0 && (
                                    <div>
                                        <p className="text-xs font-bold text-amber-400 uppercase tracking-widest mb-2.5">⊕ Recommended keywords to add</p>
                                        <div className="flex flex-wrap gap-2">
                                            {r.keywords.recommended.map(k => (
                                                <span key={k} className="rounded-full border border-amber-500/30 bg-amber-500/10 text-amber-300 px-3 py-1 text-xs font-medium">{k}</span>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </Section>
                    )}

                    {/* Improvement tips */}
                    {r.improvements?.length > 0 && (
                        <Section title="Improvement Tips" icon={TrendingUp} color="text-violet-400" defaultOpen>
                            <div className="pt-4 space-y-3">
                                {r.improvements.map((tip, i) => (
                                    <div key={i} className={`rounded-xl border p-4 ${tip.priority === "high" ? "border-red-500/20 bg-red-500/5" :
                                        tip.priority === "medium" ? "border-amber-500/20 bg-amber-500/5" :
                                            "border-zinc-700/50 bg-zinc-800/30"}`}>
                                        <div className="flex items-start gap-3">
                                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase shrink-0 mt-0.5
                        ${tip.priority === "high" ? "bg-red-500/20 text-red-400" : tip.priority === "medium" ? "bg-amber-500/20 text-amber-400" : "bg-zinc-700 text-zinc-400"}`}>
                                                {tip.priority}
                                            </span>
                                            <div className="flex-1">
                                                <p className="text-sm font-semibold text-zinc-200">{tip.section}</p>
                                                <p className="text-sm text-zinc-400 mt-0.5 leading-relaxed">{tip.tip}</p>
                                                {tip.example && (
                                                    <div className="mt-2 flex items-start gap-2 rounded-lg bg-zinc-900 border border-zinc-700/50 px-3 py-2">
                                                        <Zap className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
                                                        <p className="text-xs text-zinc-400 leading-relaxed">{tip.example}</p>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </Section>
                    )}

                    {/* Ready-to-use content */}
                    {r.readyContent && (
                        <Section title="Ready-to-Use Content — Copy & Paste" icon={Sparkles} color="text-emerald-400" defaultOpen>
                            <div className="pt-4 space-y-5">

                                {/* Professional summary */}
                                {r.readyContent.professionalSummary && (
                                    <div className="rounded-xl border border-zinc-700/50 bg-zinc-900/40 overflow-hidden">
                                        <div className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-800">
                                            <p className="text-xs font-bold text-emerald-400 uppercase tracking-widest">Professional Summary</p>
                                            <CopyBtn text={r.readyContent.professionalSummary} />
                                        </div>
                                        <p className="px-4 py-3 text-sm text-zinc-300 leading-relaxed">{r.readyContent.professionalSummary}</p>
                                    </div>
                                )}

                                {/* Bullet points */}
                                {r.readyContent.bulletPoints?.length > 0 && (
                                    <div className="rounded-xl border border-zinc-700/50 bg-zinc-900/40 overflow-hidden">
                                        <div className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-800">
                                            <p className="text-xs font-bold text-cyan-400 uppercase tracking-widest">Achievement Bullet Points</p>
                                            <CopyBtn text={r.readyContent.bulletPoints.join("\n")} />
                                        </div>
                                        <ul className="px-4 py-3 space-y-2">
                                            {r.readyContent.bulletPoints.map((b, i) => (
                                                <li key={i} className="flex items-start gap-2 text-sm text-zinc-300">
                                                    <span className="text-cyan-500 shrink-0 mt-0.5">•</span>{b}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {/* Skills to add */}
                                {r.readyContent.skillsToAdd?.length > 0 && (
                                    <div className="rounded-xl border border-zinc-700/50 bg-zinc-900/40 overflow-hidden">
                                        <div className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-800">
                                            <p className="text-xs font-bold text-violet-400 uppercase tracking-widest">Skills to Add</p>
                                            <CopyBtn text={r.readyContent.skillsToAdd.join(", ")} />
                                        </div>
                                        <div className="px-4 py-3 flex flex-wrap gap-2">
                                            {r.readyContent.skillsToAdd.map(s => (
                                                <span key={s} className="rounded-full border border-violet-500/30 bg-violet-500/10 text-violet-300 px-3 py-1 text-xs font-medium">{s}</span>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Cover letter opening */}
                                {r.readyContent.coverLetterOpening && (
                                    <div className="rounded-xl border border-zinc-700/50 bg-zinc-900/40 overflow-hidden">
                                        <div className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-800">
                                            <p className="text-xs font-bold text-amber-400 uppercase tracking-widest">Cover Letter Opening Paragraph</p>
                                            <CopyBtn text={r.readyContent.coverLetterOpening} />
                                        </div>
                                        <p className="px-4 py-3 text-sm text-zinc-300 leading-relaxed">{r.readyContent.coverLetterOpening}</p>
                                    </div>
                                )}

                                {/* LinkedIn headline */}
                                {r.readyContent.linkedInHeadline && (
                                    <div className="rounded-xl border border-zinc-700/50 bg-zinc-900/40 overflow-hidden">
                                        <div className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-800">
                                            <p className="text-xs font-bold text-pink-400 uppercase tracking-widest">LinkedIn Headline</p>
                                            <CopyBtn text={r.readyContent.linkedInHeadline} />
                                        </div>
                                        <p className="px-4 py-3 text-sm text-zinc-300 font-medium">{r.readyContent.linkedInHeadline}</p>
                                    </div>
                                )}
                            </div>
                        </Section>
                    )}

                    {/* ATS formatting */}
                    {r.formattingTips?.length > 0 && (
                        <Section title="ATS Formatting Issues" icon={Shield} color="text-orange-400">
                            <div className="pt-4 space-y-2">
                                {r.formattingTips.map((tip, i) => (
                                    <div key={i} className="flex items-start gap-2.5 text-sm text-zinc-300 py-1">
                                        <AlertCircle className="h-4 w-4 text-orange-400 shrink-0 mt-0.5" />
                                        {tip}
                                    </div>
                                ))}
                            </div>
                        </Section>
                    )}

                    {/* Strengths */}
                    {r.strengths?.length > 0 && (
                        <Section title="Resume Strengths" icon={Star} color="text-emerald-400">
                            <div className="pt-4 space-y-2">
                                {r.strengths.map((s, i) => (
                                    <div key={i} className="flex items-start gap-2.5 text-sm text-zinc-300 py-1">
                                        <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                                        {s}
                                    </div>
                                ))}
                            </div>
                        </Section>
                    )}

                    {/* Next steps */}
                    {r.nextSteps?.length > 0 && (
                        <div className="rounded-2xl border border-violet-500/20 bg-violet-500/5 p-5 space-y-3">
                            <p className="text-xs font-bold uppercase tracking-widest text-violet-400 flex items-center gap-1.5">
                                <ChevronRight className="h-3.5 w-3.5" /> Recommended Next Steps
                            </p>
                            {r.nextSteps.map((s, i) => (
                                <div key={i} className="flex gap-3 text-sm text-zinc-300 items-start">
                                    <span className="rounded-full bg-violet-500/20 text-violet-400 text-[11px] font-bold w-5 h-5 flex items-center justify-center shrink-0 mt-0.5">{i + 1}</span>
                                    {s}
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="flex gap-3 pt-2">
                        <button onClick={reset}
                            className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800/60 px-4 py-3 text-sm font-semibold text-zinc-300 hover:bg-zinc-700 transition-colors">
                            <RotateCcw className="h-4 w-4" /> Analyze Another
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return null;
}