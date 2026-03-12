"use client";
// app/mock-interview/session/page.jsx

import { useEffect, useRef, useState, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
    Mic, MicOff, Video, VideoOff, ChevronRight,
    StopCircle, Clock, CheckCircle2,
    AlertTriangle, Volume2, VolumeX,
} from "lucide-react";
import FacialExpressionOverlay from "@/components/FacialExpressionOverlay";

function formatTime(s) {
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

// ── TTS ───────────────────────────────────────────────────────────────────────
function speakText(text, onEnd) {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 0.9; utter.pitch = 1; utter.volume = 1;
    const setVoice = () => {
        const voices = window.speechSynthesis.getVoices();
        const pick = voices.find(v => v.lang.startsWith("en") && v.name.includes("Google"))
            || voices.find(v => v.lang.startsWith("en"));
        if (pick) utter.voice = pick;
    };
    setVoice();
    if (window.speechSynthesis.getVoices().length === 0) {
        window.speechSynthesis.onvoiceschanged = setVoice;
    }
    if (onEnd) utter.onend = onEnd;
    window.speechSynthesis.speak(utter);
}

const QUESTION_TIME = 120;

export default function MockInterviewSession() {
    const params = useSearchParams();
    const router = useRouter();
    const role = params.get("role") ?? "Software Engineer";
    const type = params.get("type") ?? "behavioral";
    const difficulty = params.get("difficulty") ?? "medium";
    const count = parseInt(params.get("count") ?? "5");

    // ── Refs ──────────────────────────────────────────────────────────────────
    const videoRef = useRef(null);
    const streamRef = useRef(null);
    const timerRef = useRef(null);
    const questionStartTime = useRef(Date.now());
    const answersRef = useRef([]);

    // ── State ─────────────────────────────────────────────────────────────────
    const [camReady, setCamReady] = useState(false); // ← NEW: track when video is actually playing
    const [camOn, setCamOn] = useState(true);
    const [micOn, setMicOn] = useState(true);
    const [camError, setCamError] = useState(false);
    const [ttsOn, setTtsOn] = useState(true);
    const [isSpeaking, setIsSpeaking] = useState(false);

    const [questions, setQuestions] = useState([]);
    const [phase, setPhase] = useState("loading");
    const [currentIdx, setCurrentIdx] = useState(0);
    const [answers, setAnswers] = useState([]);
    const [timeLeft, setTimeLeft] = useState(QUESTION_TIME);

    const [expr, setExpr] = useState("Neutral");
    const [conf, setConf] = useState(0);

    // ── Camera ────────────────────────────────────────────────────────────────
    // FIX: Use a callback ref so we attach the stream the instant React mounts
    // the <video> element — no polling, no race condition.
    const setVideoRef = useCallback((videoEl) => {
        videoRef.current = videoEl;
        if (!videoEl || !streamRef.current) return;
        attachStreamToVideo(videoEl, streamRef.current);
    }, []);

    function attachStreamToVideo(videoEl, stream) {
        // Guard: don't re-attach if already set
        if (videoEl.srcObject === stream) return;

        videoEl.srcObject = stream;
        videoEl.muted = true;
        videoEl.playsInline = true;

        const tryPlay = () => {
            videoEl.play()
                .then(() => setCamReady(true))
                .catch(err => {
                    // NotAllowedError usually means autoplay policy — retry on user gesture
                    console.warn("[camera] play() blocked:", err.message);
                    // Still mark ready so the black overlay is hidden; the video
                    // element's autoPlay attr will handle it on interaction.
                    setCamReady(true);
                });
        };

        if (videoEl.readyState >= 2) {
            // Metadata already loaded (unlikely on first attach, but handle it)
            tryPlay();
        } else {
            videoEl.onloadedmetadata = () => tryPlay();
        }
    }

    useEffect(() => {
        let mounted = true;

        async function startCam() {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" },
                    audio: true,
                });

                if (!mounted) { stream.getTracks().forEach(t => t.stop()); return; }

                streamRef.current = stream;

                // If the callback ref already fired (videoRef.current is set),
                // attach immediately. Otherwise attachStreamToVideo will be
                // called when the callback ref fires.
                if (videoRef.current) {
                    attachStreamToVideo(videoRef.current, stream);
                }
            } catch (err) {
                console.error("[camera] Permission denied or error:", err.name, err.message);
                if (mounted) setCamError(true);
            }
        }

        startCam();

        return () => {
            mounted = false;
            streamRef.current?.getTracks().forEach(t => t.stop());
        };
    }, []);

    // ── Load questions ────────────────────────────────────────────────────────
    useEffect(() => {
        async function load() {
            try {
                const res = await fetch("/api/mock-interview/generate-questions", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ role, type, difficulty, count }),
                });
                const data = await res.json();
                if (data.questions?.length) {
                    setQuestions(data.questions);
                    console.log("[session] Questions source:", data.source, "| count:", data.questions.length);
                } else {
                    throw new Error("No questions returned");
                }
            } catch (err) {
                console.error("[session] Question load failed:", err);
                setQuestions([
                    `Tell me about yourself and your interest in ${role}.`,
                    "Describe your most challenging project.",
                    "How do you handle tight deadlines?",
                    "What is your greatest professional strength?",
                    "Where do you see yourself in 5 years?",
                ].slice(0, count));
            } finally {
                setPhase("interview");
            }
        }
        load();
    }, []);

    // ── Speak question on change ──────────────────────────────────────────────
    useEffect(() => {
        if (phase !== "interview" || !questions[currentIdx]) return;
        questionStartTime.current = Date.now();
        if (ttsOn) {
            setIsSpeaking(true);
            speakText(`Question ${currentIdx + 1}. ${questions[currentIdx]}`, () => setIsSpeaking(false));
        }
    }, [currentIdx, phase, questions]);

    useEffect(() => {
        if (!ttsOn) { window.speechSynthesis?.cancel(); setIsSpeaking(false); }
        else if (phase === "interview" && questions[currentIdx]) {
            setIsSpeaking(true);
            speakText(questions[currentIdx], () => setIsSpeaking(false));
        }
    }, [ttsOn]);

    // ── Advance question ──────────────────────────────────────────────────────
    const advanceQuestion = useCallback(() => {
        clearInterval(timerRef.current);
        window.speechSynthesis?.cancel();
        setIsSpeaking(false);
        const timeTaken = Math.round((Date.now() - questionStartTime.current) / 1000);

        const newAnswer = {
            questionNo: currentIdx + 1,
            question: questions[currentIdx],
            emotion: expr,
            confidence: conf,
            timeTaken,
        };

        setAnswers(prev => {
            const updated = [...prev, newAnswer];
            answersRef.current = updated;
            return updated;
        });

        if (currentIdx + 1 >= questions.length) {
            setPhase("saving");
        } else {
            setCurrentIdx(i => i + 1);
        }
    }, [currentIdx, questions, expr, conf]);

    // ── Timer ─────────────────────────────────────────────────────────────────
    useEffect(() => {
        if (phase !== "interview") return;
        setTimeLeft(QUESTION_TIME);
        clearInterval(timerRef.current);
        timerRef.current = setInterval(() => {
            setTimeLeft(t => {
                if (t <= 1) { advanceQuestion(); return QUESTION_TIME; }
                return t - 1;
            });
        }, 1000);
        return () => clearInterval(timerRef.current);
    }, [currentIdx, phase]);

    // ── Finalize ──────────────────────────────────────────────────────────────
    useEffect(() => {
        if (phase !== "saving") return;
        streamRef.current?.getTracks().forEach(t => t.stop());

        async function finalize() {
            const finalAnswers = answersRef.current;
            console.log("[session] Finalizing with", finalAnswers.length, "answers");
            try {
                const reportRes = await fetch("/api/mock-interview/report", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ role, interviewType: type, difficulty, answers: finalAnswers }),
                });
                const { report } = await reportRes.json();

                const saveRes = await fetch("/api/mock-interview/save", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ role, interviewType: type, difficulty, answers: finalAnswers, report }),
                });
                const saved = await saveRes.json();
                console.log("[session] Saved:", saved);

                if (saved.interviewId) {
                    router.push(`/mock-interview/result?id=${saved.interviewId}`);
                } else {
                    router.push("/mock-interview/result?error=1");
                }
            } catch (err) {
                console.error("[session] Finalize error:", err);
                router.push("/mock-interview/result?error=1");
            }
        }
        finalize();
    }, [phase]);

    const handleEnd = () => { clearInterval(timerRef.current); window.speechSynthesis?.cancel(); setPhase("saving"); };
    const toggleCam = () => { streamRef.current?.getVideoTracks().forEach(t => t.enabled = !t.enabled); setCamOn(v => !v); };
    const toggleMic = () => { streamRef.current?.getAudioTracks().forEach(t => t.enabled = !t.enabled); setMicOn(v => !v); };

    const progress = questions.length ? (currentIdx / questions.length) * 100 : 0;
    const timerPct = (timeLeft / QUESTION_TIME) * 100;
    const timerColor = timeLeft <= 30 ? "text-red-400" : timeLeft <= 60 ? "text-amber-400" : "text-emerald-400";

    // ── LOADING ───────────────────────────────────────────────────────────────
    if (phase === "loading") return (
        <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
            <div className="text-center space-y-4">
                <div className="relative mx-auto w-14 h-14">
                    <div className="absolute inset-0 rounded-full border-2 border-cyan-500/20" />
                    <div className="absolute inset-0 rounded-full border-2 border-t-cyan-400 animate-spin" />
                </div>
                <p className="text-zinc-400 text-sm">Generating your questions…</p>
            </div>
        </div>
    );

    // ── SAVING ────────────────────────────────────────────────────────────────
    if (phase === "saving") return (
        <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
            <div className="text-center space-y-4">
                <div className="relative mx-auto w-14 h-14">
                    <div className="absolute inset-0 rounded-full border-2 border-violet-500/20" />
                    <div className="absolute inset-0 rounded-full border-2 border-t-violet-400 animate-spin" />
                </div>
                <p className="text-zinc-100 font-semibold">Generating your AI report…</p>
                <p className="text-zinc-500 text-sm">Analyzing expressions & saving results</p>
            </div>
        </div>
    );

    // ── SESSION ───────────────────────────────────────────────────────────────
    return (
        <div className="min-h-screen bg-zinc-950 text-zinc-100 pt-20 pb-8 px-4">
            <div className="pointer-events-none fixed inset-0 opacity-[0.025]"
                style={{ backgroundImage: "linear-gradient(to right,#71717a 1px,transparent 1px),linear-gradient(to bottom,#71717a 1px,transparent 1px)", backgroundSize: "48px 48px" }} />

            <div className="container mx-auto max-w-6xl relative">

                {/* Top bar */}
                <div className="flex items-center justify-between mb-5">
                    <div className="flex gap-2 flex-wrap">
                        {[role, type, difficulty].map(t => (
                            <span key={t} className="rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1 text-xs text-zinc-400 capitalize">{t}</span>
                        ))}
                    </div>
                    <Button variant="ghost" size="sm" onClick={handleEnd}
                        className="gap-1.5 text-red-400 hover:text-red-300 hover:bg-red-500/10 border border-red-500/20">
                        <StopCircle className="h-4 w-4" /> End Session
                    </Button>
                </div>

                {/* Progress */}
                <div className="mb-6 space-y-1.5">
                    <div className="flex justify-between text-xs text-zinc-500">
                        <span>Question <span className="text-zinc-300 font-medium">{currentIdx + 1}</span> of {questions.length}</span>
                        <span className={`flex items-center gap-1 font-mono font-bold ${timerColor}`}>
                            <Clock className="h-3 w-3" />{formatTime(timeLeft)}
                        </span>
                    </div>
                    <div className="h-1 rounded-full bg-zinc-800 overflow-hidden">
                        <div className="h-full rounded-full bg-cyan-500 transition-all duration-500" style={{ width: `${progress}%` }} />
                    </div>
                    <div className="h-0.5 rounded-full bg-zinc-800 overflow-hidden">
                        <div className={`h-full rounded-full transition-all duration-1000 ${timeLeft <= 30 ? "bg-red-500" : timeLeft <= 60 ? "bg-amber-500" : "bg-emerald-500"}`}
                            style={{ width: `${timerPct}%` }} />
                    </div>
                </div>

                <div className="grid lg:grid-cols-3 gap-5">

                    {/* LEFT: Camera + Expression */}
                    <div className="space-y-4">

                        {/* Video */}
                        <div className="relative rounded-2xl overflow-hidden bg-zinc-900 aspect-video border border-zinc-800">
                            {camError ? (
                                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-zinc-600">
                                    <AlertTriangle className="h-8 w-8" />
                                    <p className="text-sm text-center px-4">Camera blocked.<br />Allow access in browser settings.</p>
                                </div>
                            ) : (
                                <>
                                    {/* ── FIX: use callback ref (setVideoRef) instead of plain ref ── */}
                                    <video
                                        ref={setVideoRef}
                                        autoPlay
                                        playsInline
                                        muted
                                        className={`w-full h-full object-cover transition-opacity duration-300 ${camOn && camReady ? "opacity-100" : "opacity-0"}`}
                                    />

                                    {/* Show spinner until camera is actually playing */}
                                    {!camReady && !camError && (
                                        <div className="absolute inset-0 flex items-center justify-center bg-zinc-900">
                                            <div className="relative w-10 h-10">
                                                <div className="absolute inset-0 rounded-full border-2 border-zinc-700" />
                                                <div className="absolute inset-0 rounded-full border-2 border-t-cyan-400 animate-spin" />
                                            </div>
                                        </div>
                                    )}

                                    {!camOn && camReady && (
                                        <div className="absolute inset-0 flex items-center justify-center bg-zinc-950">
                                            <VideoOff className="h-8 w-8 text-zinc-700" />
                                        </div>
                                    )}
                                </>
                            )}

                            {/* REC badge */}
                            <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 bg-zinc-950/80 backdrop-blur-sm rounded-full px-2.5 py-1">
                                <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                                <span className="text-[11px] font-mono text-zinc-300">REC</span>
                            </div>
                            {/* Timer */}
                            <div className={`absolute top-2.5 right-2.5 bg-zinc-950/80 backdrop-blur-sm rounded-full px-2.5 py-1 font-mono text-xs font-bold ${timerColor}`}>
                                {formatTime(timeLeft)}
                            </div>
                            {/* Speaking */}
                            {isSpeaking && (
                                <div className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5 bg-cyan-500/20 border border-cyan-500/30 backdrop-blur-sm rounded-full px-2.5 py-1">
                                    <Volume2 className="h-3 w-3 text-cyan-400 animate-pulse" />
                                    <span className="text-[11px] text-cyan-400">Speaking…</span>
                                </div>
                            )}
                        </div>

                        {/* Controls */}
                        <div className="flex justify-center gap-3">
                            {[
                                { on: micOn, toggle: toggleMic, OnIcon: Mic, OffIcon: MicOff },
                                { on: camOn, toggle: toggleCam, OnIcon: Video, OffIcon: VideoOff },
                                { on: ttsOn, toggle: () => setTtsOn(v => !v), OnIcon: Volume2, OffIcon: VolumeX },
                            ].map(({ on, toggle, OnIcon, OffIcon }, i) => (
                                <button key={i} onClick={toggle}
                                    className={`rounded-full w-10 h-10 flex items-center justify-center border transition-all
                    ${on ? "border-zinc-700 bg-zinc-800 text-zinc-400 hover:bg-zinc-700"
                                            : "border-red-500/40 bg-red-500/10 text-red-400"}`}>
                                    {on ? <OnIcon className="h-4 w-4" /> : <OffIcon className="h-4 w-4" />}
                                </button>
                            ))}
                        </div>

                        {/* Expression Panel */}
                        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
                            <p className="text-[11px] font-semibold uppercase tracking-widest text-zinc-600 mb-3">Expression Analysis</p>
                            {!camError
                                ? <FacialExpressionOverlay videoRef={videoRef} onExpressionChange={(e, c) => { setExpr(e); setConf(c); }} />
                                : <p className="text-xs text-zinc-600">Camera required for expression analysis.</p>
                            }
                        </div>
                    </div>

                    {/* RIGHT: Question + tips */}
                    <div className="lg:col-span-2 flex flex-col gap-4">

                        <div className="flex-1 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 flex flex-col gap-4 min-h-[200px]">
                            <div className="flex items-center gap-2">
                                <span className="rounded-lg border border-zinc-700 bg-zinc-800 px-2.5 py-1 text-xs font-mono text-zinc-400">
                                    Q{currentIdx + 1}/{questions.length}
                                </span>
                                <span className="text-xs text-zinc-600 capitalize">{type}</span>
                                {isSpeaking && <Volume2 className="h-3.5 w-3.5 text-cyan-400 animate-pulse ml-auto" />}
                            </div>
                            <p className="text-xl md:text-2xl font-medium text-zinc-100 leading-relaxed flex-1">
                                {questions[currentIdx] ?? "Loading question..."}
                            </p>
                            <p className="text-xs text-zinc-600">Speak clearly · Maintain eye contact · Take your time</p>
                        </div>

                        {/* STAR tips */}
                        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/30 px-5 py-4">
                            <p className="text-[11px] font-semibold uppercase tracking-widest text-zinc-600 mb-2.5">💡 STAR Method</p>
                            <div className="grid grid-cols-4 gap-2 text-xs">
                                {[
                                    { letter: "S", word: "Situation", hint: "Set context" },
                                    { letter: "T", word: "Task", hint: "Your role" },
                                    { letter: "A", word: "Action", hint: "What you did" },
                                    { letter: "R", word: "Result", hint: "The outcome" },
                                ].map(({ letter, word, hint }) => (
                                    <div key={letter} className="rounded-lg bg-zinc-800/50 border border-zinc-700/50 px-3 py-2">
                                        <span className="text-cyan-400 font-bold">{letter}</span>
                                        <span className="text-zinc-300 font-medium ml-1">{word}</span>
                                        <p className="text-zinc-600 mt-0.5 text-[10px]">{hint}</p>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Navigation */}
                        <div className="flex justify-between gap-3">
                            <Button variant="ghost" size="sm" onClick={handleEnd}
                                className="gap-2 text-zinc-500 hover:text-red-400 hover:bg-red-500/10">
                                <StopCircle className="h-4 w-4" /> End Early
                            </Button>
                            <Button onClick={advanceQuestion}
                                className="gap-2 bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-bold px-6">
                                {currentIdx + 1 >= questions.length
                                    ? <><CheckCircle2 className="h-4 w-4" /> Finish & Get Report</>
                                    : <>Next Question <ChevronRight className="h-4 w-4" /></>}
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}