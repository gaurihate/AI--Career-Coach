// app/(main)/resume/_components/entry-form.jsx
"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format, parse } from "date-fns";
import { entrySchema } from "@/app/lib/schema";
import { improveWithAI } from "@/actions/resume";
import { toast } from "sonner";
import useFetch from "@/hooks/use-fetch";
import {
  Sparkles, PlusCircle, X, Loader2,
  Briefcase, GraduationCap, FolderGit2,
  ChevronDown, ChevronUp, CheckCircle2,
} from "lucide-react";

const formatDisplayDate = (dateString) => {
  if (!dateString) return "";
  const date = parse(dateString, "yyyy-MM", new Date());
  return format(date, "MMM yyyy");
};

const typeConfig = {
  Experience: {
    icon: Briefcase,
    color: "text-violet-400",
    bg: "bg-violet-500/10",
    border: "border-violet-500/20",
    accent: "bg-violet-500",
    titlePlaceholder: "Software Engineer",
    orgPlaceholder: "Acme Corp",
    descPlaceholder:
      "• Led migration to microservices reducing latency by 40%\n• Built CI/CD pipeline cutting deployment time from 2h to 12 min\n• Mentored team of 4 junior engineers",
  },
  Education: {
    icon: GraduationCap,
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/20",
    accent: "bg-emerald-500",
    titlePlaceholder: "B.S. Computer Science",
    orgPlaceholder: "MIT",
    descPlaceholder:
      "Dean's List · GPA 3.9 · Relevant coursework: Data Structures, Algorithms, Machine Learning",
  },
  Project: {
    icon: FolderGit2,
    color: "text-pink-400",
    bg: "bg-pink-500/10",
    border: "border-pink-500/20",
    accent: "bg-pink-500",
    titlePlaceholder: "E-commerce Platform",
    orgPlaceholder: "github.com/user/project",
    descPlaceholder:
      "• Built a full-stack platform handling 10k+ daily users\n• Reduced API response time by 60% through caching\n• Deployed on AWS with auto-scaling and CI/CD pipeline",
  },
};

const inputCls =
  "w-full rounded-xl bg-zinc-800/60 border border-zinc-700/80 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500/70 focus:ring-1 focus:ring-cyan-500/20 transition-all duration-200";

export function EntryForm({ type, entries, onChange }) {
  const [isAdding, setIsAdding] = useState(false);
  const [expandedIndex, setExpandedIndex] = useState(null);
  const cfg = typeConfig[type] || typeConfig.Experience;
  const TypeIcon = cfg.icon;

  const {
    register,
    handleSubmit: handleValidation,
    formState: { errors },
    reset,
    watch,
    setValue,
  } = useForm({
    resolver: zodResolver(entrySchema),
    defaultValues: {
      title: "",
      organization: "",
      startDate: "",
      endDate: "",
      description: "",
      current: false,
    },
  });

  const current = watch("current");

  const handleAdd = handleValidation((data) => {
    const formattedEntry = {
      ...data,
      startDate: formatDisplayDate(data.startDate),
      endDate: data.current ? "" : formatDisplayDate(data.endDate),
    };
    onChange([...entries, formattedEntry]);
    reset();
    setIsAdding(false);
    toast.success(`${type} added!`);
  });

  const handleDelete = (index) => {
    onChange(entries.filter((_, i) => i !== index));
    toast.success(`${type} removed`);
  };

  const {
    loading: isImproving,
    fn: improveWithAIFn,
    data: improvedContent,
    error: improveError,
  } = useFetch(improveWithAI);

  useEffect(() => {
    if (improvedContent && !isImproving) {
      setValue("description", improvedContent);
      toast.success("✨ Description improved!");
    }
    if (improveError) {
      toast.error(improveError.message || "Failed to improve");
    }
  }, [improvedContent, improveError, isImproving, setValue]);

  const handleImproveDescription = async () => {
    const description = watch("description");
    if (!description?.trim()) {
      toast.error("Add a description first before improving");
      return;
    }

    // Build a rich prompt context based on type + title/org
    const title = watch("title");
    const org = watch("organization");

    const contextMap = {
      Experience: `Job title: ${title || "Software Engineer"} at ${org || "a tech company"}.\n\nCurrent bullet points:\n${description}\n\nRewrite these as powerful, ATS-optimized achievement bullets. Use strong action verbs (Led, Built, Reduced, Increased, Designed, Implemented). Add metrics and quantifiable results where possible. Start each bullet with •.`,
      Education: `Degree: ${title || "Computer Science"} at ${org || "University"}.\n\nCurrent details:\n${description}\n\nImprove this education description. Highlight GPA, honors, relevant coursework, academic achievements. Keep it concise and ATS-friendly.`,
      Project: `Project: ${title || "Software Project"} (${org || ""}).\n\nCurrent description:\n${description}\n\nRewrite as impactful ATS-optimized bullet points. Mention technologies used, problem solved, scale/metrics, and your specific contribution. Start each bullet with •.`,
    };

    await improveWithAIFn({
      current: contextMap[type] || description,
      type: type.toLowerCase(),
    });
  };

  return (
    <div className="space-y-3">
      {/* ── Existing entries ─────────────────────────────────────────── */}
      {entries.length > 0 && (
        <div className="space-y-2">
          {entries.map((item, index) => (
            <div
              key={index}
              className={`rounded-2xl border ${cfg.border} bg-zinc-900/60 overflow-hidden transition-all duration-200`}
            >
              <div className="flex items-center gap-3 px-4 py-3">
                <div className={`rounded-lg ${cfg.bg} p-2 shrink-0`}>
                  <TypeIcon className={`h-3.5 w-3.5 ${cfg.color}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-zinc-100 truncate">
                    {item.title}
                    {item.organization && (
                      <span className="text-zinc-500 font-normal"> @ {item.organization}</span>
                    )}
                  </p>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    {item.current
                      ? `${item.startDate} – Present`
                      : `${item.startDate}${item.endDate ? ` – ${item.endDate}` : ""}`}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setExpandedIndex(expandedIndex === index ? null : index)}
                    className="p-1.5 rounded-lg hover:bg-zinc-700/60 text-zinc-500 hover:text-zinc-300 transition-colors"
                  >
                    {expandedIndex === index
                      ? <ChevronUp className="h-3.5 w-3.5" />
                      : <ChevronDown className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(index)}
                    className="p-1.5 rounded-lg hover:bg-red-500/10 text-zinc-600 hover:text-red-400 transition-colors"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              {expandedIndex === index && item.description && (
                <div className="px-4 pb-3 border-t border-zinc-800/60">
                  <p className="text-xs text-zinc-400 mt-3 leading-relaxed whitespace-pre-wrap">
                    {item.description}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ── Add form ─────────────────────────────────────────────────── */}
      {isAdding && (
        <div className="rounded-2xl border border-zinc-700/60 bg-zinc-900/80 overflow-hidden">
          <div className="flex items-center gap-3 px-5 py-3.5 border-b border-zinc-800/60 bg-zinc-800/30">
            <div className={`rounded-lg ${cfg.bg} p-2`}>
              <TypeIcon className={`h-4 w-4 ${cfg.color}`} />
            </div>
            <h3 className="text-sm font-bold text-zinc-200">Add {type}</h3>
          </div>

          <div className="p-5 space-y-4">
            {/* Title + Organization */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-widest text-zinc-500 mb-1.5">
                  {type === "Education" ? "Degree / Qualification" : "Title / Position"}{" "}
                  <span className="text-red-500">*</span>
                </label>
                <input
                  {...register("title")}
                  placeholder={cfg.titlePlaceholder}
                  className={inputCls}
                />
                {errors.title && (
                  <p className="mt-1 text-xs text-red-400">{errors.title.message}</p>
                )}
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-widest text-zinc-500 mb-1.5">
                  {type === "Project" ? "Link / Repository" : type === "Education" ? "Institution" : "Company"}{" "}
                  <span className="text-red-500">*</span>
                </label>
                <input
                  {...register("organization")}
                  placeholder={cfg.orgPlaceholder}
                  className={inputCls}
                />
                {errors.organization && (
                  <p className="mt-1 text-xs text-red-400">{errors.organization.message}</p>
                )}
              </div>
            </div>

            {/* Dates */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-widest text-zinc-500 mb-1.5">
                  Start Date
                </label>
                <input
                  type="month"
                  {...register("startDate")}
                  className={inputCls + " [color-scheme:dark]"}
                />
                {errors.startDate && (
                  <p className="mt-1 text-xs text-red-400">{errors.startDate.message}</p>
                )}
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-widest text-zinc-500 mb-1.5">
                  End Date{" "}
                  {current && <span className="text-zinc-600 font-normal normal-case">(disabled)</span>}
                </label>
                <input
                  type="month"
                  {...register("endDate")}
                  disabled={current}
                  className={inputCls + " [color-scheme:dark] disabled:opacity-40 disabled:cursor-not-allowed"}
                />
                {errors.endDate && (
                  <p className="mt-1 text-xs text-red-400">{errors.endDate.message}</p>
                )}
              </div>
            </div>

            {/* Current checkbox */}
            {type !== "Education" && (
              <label className="flex items-center gap-3 cursor-pointer group">
                <div className="relative w-5 h-5">
                  <input
                    type="checkbox"
                    {...register("current")}
                    onChange={(e) => {
                      setValue("current", e.target.checked);
                      if (e.target.checked) setValue("endDate", "");
                    }}
                    className="peer sr-only"
                  />
                  <div className="w-5 h-5 rounded-md border-2 border-zinc-600 peer-checked:border-cyan-500 peer-checked:bg-cyan-500 transition-all" />
                  <CheckCircle2 className="absolute inset-0 m-auto h-3 w-3 text-zinc-950 opacity-0 peer-checked:opacity-100 pointer-events-none" />
                </div>
                <span className="text-sm text-zinc-400 group-hover:text-zinc-300 transition-colors">
                  Currently {type === "Project" ? "working on this" : "working here"}
                </span>
              </label>
            )}

            {/* Description + AI Improve */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-widest text-zinc-500">
                  {type === "Education" ? "Details / GPA / Honors" : "Description & Achievements"}
                </label>
                <button
                  type="button"
                  onClick={handleImproveDescription}
                  disabled={isImproving || !watch("description")}
                  className="flex items-center gap-1.5 text-[11px] font-semibold text-cyan-400 hover:text-cyan-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors px-2.5 py-1 rounded-lg hover:bg-cyan-500/10 border border-transparent hover:border-cyan-500/20"
                >
                  {isImproving ? (
                    <><Loader2 className="h-3 w-3 animate-spin" /> Improving…</>
                  ) : (
                    <><Sparkles className="h-3 w-3" /> AI Improve</>
                  )}
                </button>
              </div>
              <textarea
                {...register("description")}
                rows={5}
                placeholder={cfg.descPlaceholder}
                className={inputCls + " resize-none leading-relaxed"}
              />
              {errors.description && (
                <p className="mt-1 text-xs text-red-400">{errors.description.message}</p>
              )}
              {/* Tip */}
              <p className="mt-1.5 text-[11px] text-zinc-600">
                {type === "Experience" || type === "Project"
                  ? "Tip: Write a rough draft then click ✨ AI Improve — it will rewrite with metrics & action verbs"
                  : "Tip: Add GPA, honors, relevant coursework then click ✨ AI Improve"}
              </p>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-zinc-800/60 bg-zinc-900/40">
            <button
              type="button"
              onClick={() => { reset(); setIsAdding(false); }}
              className="px-4 py-2 rounded-xl border border-zinc-700 bg-zinc-800/60 text-sm font-medium text-zinc-400 hover:text-zinc-200 hover:bg-zinc-700 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleAdd}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold text-zinc-950 transition-all ${cfg.accent} hover:opacity-90 shadow-md`}
            >
              <PlusCircle className="h-4 w-4" />
              Add {type}
            </button>
          </div>
        </div>
      )}

      {/* ── Add button ───────────────────────────────────────────────── */}
      {!isAdding && (
        <button
          type="button"
          onClick={() => setIsAdding(true)}
          className="w-full flex items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-zinc-700/80 py-3 text-sm font-medium text-zinc-500 hover:text-zinc-300 hover:border-zinc-500 hover:bg-zinc-800/20 transition-all duration-200"
        >
          <PlusCircle className="h-4 w-4" />
          Add {type}
        </button>
      )}
    </div>
  );
}