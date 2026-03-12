"use client";
// app/(main)/resume/page.jsx  — or wherever your resume builder page lives

import { useState, useEffect, useRef } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { saveResume, getResume, improveWithAI } from "@/actions/resume";
import ResumePreview from "./_components/resume-preview";
import { toast } from "sonner";
import {
  Save, Download, Sparkles, Plus, Trash2, ChevronDown, ChevronUp,
  User, Briefcase, GraduationCap, Code, FolderGit2, Award,
  Globe, Phone, Mail, MapPin, Linkedin, Eye, EyeOff, Loader2, Wand2,
} from "lucide-react";
import { useReactToPrint } from "react-to-print";

// ── Schema ────────────────────────────────────────────────────────────────────
const schema = z.object({
  personalInfo: z.object({
    name: z.string().min(1, "Name is required"),
    title: z.string().optional(),
    email: z.string().optional(),
    phone: z.string().optional(),
    location: z.string().optional(),
    linkedin: z.string().optional(),
    portfolio: z.string().optional(),
    summary: z.string().optional(),
  }),
  experience: z.array(z.object({
    title: z.string().optional(),
    company: z.string().optional(),
    location: z.string().optional(),
    start: z.string().optional(),
    end: z.string().optional(),
    current: z.boolean().optional(),
    bullets: z.string().optional(),
  })),
  education: z.array(z.object({
    degree: z.string().optional(),
    institution: z.string().optional(),
    year: z.string().optional(),
    gpa: z.string().optional(),
  })),
  skills: z.object({
    programmingLanguages: z.string().optional(),
    webTechnologies: z.string().optional(),
    backendTechnologies: z.string().optional(),
    databases: z.string().optional(),
    coreCS: z.string().optional(),
    security: z.string().optional(),
    tools: z.string().optional(),
    soft: z.string().optional(),
  }),
  projects: z.array(z.object({
    name: z.string().optional(),
    description: z.string().optional(),
    tech: z.string().optional(),
    link: z.string().optional(),
  })),
  certifications: z.array(z.object({
    name: z.string().optional(),
    issuer: z.string().optional(),
    year: z.string().optional(),
  })),
});

const defaultValues = {
  personalInfo: { name: "", title: "", email: "", phone: "", location: "", linkedin: "", portfolio: "", summary: "" },
  experience: [],
  education: [{ degree: "", institution: "", year: "", gpa: "" }],
  skills: { programmingLanguages: "", webTechnologies: "", backendTechnologies: "", databases: "", coreCS: "", security: "", tools: "", soft: "" },
  projects: [{ name: "", description: "", tech: "", link: "" }],
  certifications: [{ name: "", issuer: "", year: "" }],
};

// ── Style helpers ─────────────────────────────────────────────────────────────
const inputCls = "w-full rounded-xl bg-zinc-800/60 border border-zinc-700/80 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500/70 focus:ring-1 focus:ring-cyan-500/20 transition-all duration-200";
const textareaCls = inputCls + " resize-none leading-relaxed";

function SectionBlock({ title, icon: Icon, color = "text-cyan-400", bg = "bg-zinc-800", children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 overflow-hidden">
      <button type="button" onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between px-5 py-3.5 hover:bg-zinc-800/40 transition-colors">
        <div className="flex items-center gap-2.5">
          <div className={`p-1.5 rounded-lg ${bg}`}>
            <Icon className={`h-4 w-4 ${color}`} />
          </div>
          <span className="text-sm font-semibold text-zinc-200">{title}</span>
        </div>
        {open ? <ChevronUp className="h-4 w-4 text-zinc-600" /> : <ChevronDown className="h-4 w-4 text-zinc-600" />}
      </button>
      {open && <div className="px-5 pb-5 pt-2 border-t border-zinc-800/60 space-y-3">{children}</div>}
    </div>
  );
}

function Label({ children, required }) {
  return (
    <label className="block text-[11px] font-bold uppercase tracking-widest text-zinc-500 mb-1.5">
      {children}{required && <span className="text-red-500 ml-0.5">*</span>}
    </label>
  );
}

function AIBtn({ onClick, loading }) {
  return (
    <button type="button" onClick={onClick} disabled={loading}
      className="flex items-center gap-1.5 text-[11px] font-semibold text-cyan-400 hover:text-cyan-300 disabled:opacity-40 transition-colors px-2 py-1 rounded-lg hover:bg-cyan-500/10 border border-transparent hover:border-cyan-500/20">
      {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Wand2 className="h-3 w-3" />}
      {loading ? "Improving…" : "AI Improve"}
    </button>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function ResumePage() {
  const previewRef = useRef(null);
  const [showPreview, setShowPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState({});

  const { register, control, handleSubmit, watch, setValue, getValues, formState: { errors } } =
    useForm({ resolver: zodResolver(schema), defaultValues });

  const expFields = useFieldArray({ control, name: "experience" });
  const eduFields = useFieldArray({ control, name: "education" });
  const projFields = useFieldArray({ control, name: "projects" });
  const certFields = useFieldArray({ control, name: "certifications" });

  const watchedValues = watch();

  // Load saved resume on mount
  useEffect(() => {
    (async () => {
      try {
        const saved = await getResume();
        if (saved?.content) {
          const data = typeof saved.content === "string" ? JSON.parse(saved.content) : saved.content;
          Object.entries(data).forEach(([k, v]) => setValue(k, v));
        }
      } catch { }
    })();
  }, []);

  const onSave = async () => {
    setSaving(true);
    try {
      await saveResume(JSON.stringify(getValues()));
      toast.success("Resume saved!");
    } catch {
      toast.error("Save failed. Try again.");
    } finally {
      setSaving(false);
    }
  };

  const handlePrint = useReactToPrint({
    contentRef: previewRef,
    documentTitle: `${watchedValues.personalInfo?.name || "Resume"}_Resume`,
    pageStyle: `
      @page { size: A4; margin: 0; }
      @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
    `,
  });

  const improveField = async (field, type) => {
    const current = getValues(field);
    if (!current?.trim()) { toast.error("Add content first"); return; }
    setAiLoading(p => ({ ...p, [field]: true }));
    try {
      const improved = await improveWithAI({ current, type });
      setValue(field, improved);
      toast.success("✨ Improved!");
    } catch {
      toast.error("AI improvement failed.");
    } finally {
      setAiLoading(p => ({ ...p, [field]: false }));
    }
  };

  const skillRows = [
    { key: "programmingLanguages", label: "Programming Languages", placeholder: "Java, C, JavaScript, Python" },
    { key: "webTechnologies", label: "Web Technologies", placeholder: "HTML, CSS, React.js, Next.js" },
    { key: "backendTechnologies", label: "Backend Technologies", placeholder: "Node.js, Express.js, RESTful APIs" },
    { key: "databases", label: "Databases", placeholder: "MongoDB, MySQL, PostgreSQL" },
    { key: "coreCS", label: "Core Computer Science", placeholder: "Data Structures, OOP, Operating Systems, Computer Networks" },
    { key: "security", label: "Security", placeholder: "JWT Authentication, Role-Based Access Control" },
    { key: "tools", label: "Tools", placeholder: "Git, GitHub, Docker, VS Code" },
    { key: "soft", label: "Soft Skills", placeholder: "Leadership, Teamwork, Problem Solving, Communication" },
  ];

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 pt-20 pb-16">
      {/* Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute top-0 left-1/3 w-[500px] h-[300px] bg-cyan-500/4 blur-[120px] rounded-full" />
        <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-violet-500/4 blur-[120px] rounded-full" />
        <div className="absolute inset-0 opacity-[0.025]"
          style={{ backgroundImage: "linear-gradient(to right,#71717a 1px,transparent 1px),linear-gradient(to bottom,#71717a 1px,transparent 1px)", backgroundSize: "48px 48px" }} />
      </div>

      <div className="relative container mx-auto max-w-7xl px-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-2 border border-cyan-500/20 bg-cyan-500/5 text-cyan-400 rounded-full px-3 py-1 text-xs font-semibold mb-2">
              <Sparkles className="h-3 w-3" /> AI-Powered · ATS-Optimized
            </div>
            <h1 className="text-3xl font-bold tracking-tight">Resume Builder</h1>
            <p className="text-zinc-500 text-sm mt-0.5">Professional ATS-friendly template · AI content improvement</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button type="button" onClick={() => setShowPreview(v => !v)}
              className="flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800/60 px-4 py-2.5 text-sm font-medium text-zinc-300 hover:bg-zinc-700 transition-colors">
              {showPreview ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              {showPreview ? "Hide Preview" : "Live Preview"}
            </button>
            <button type="button" onClick={handlePrint}
              className="flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800/60 px-4 py-2.5 text-sm font-medium text-zinc-300 hover:bg-zinc-700 transition-colors">
              <Download className="h-4 w-4" /> Download PDF
            </button>
            <button type="button" onClick={onSave} disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-bold px-4 py-2.5 text-sm transition-colors shadow-lg shadow-cyan-500/20 disabled:opacity-60">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </div>

        <div className={`grid gap-6 ${showPreview ? "grid-cols-1 xl:grid-cols-2" : "grid-cols-1 max-w-3xl mx-auto"}`}>

          {/* ══ FORM ══════════════════════════════════════════════════════ */}
          <div className="space-y-4">

            {/* Personal Info */}
            <SectionBlock title="Personal Information" icon={User} color="text-cyan-400" bg="bg-cyan-500/10">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <Label required>Full Name</Label>
                  <input {...register("personalInfo.name")} placeholder="GAURI HATE" className={inputCls} />
                  {errors.personalInfo?.name && <p className="mt-1 text-xs text-red-400">{errors.personalInfo.name.message}</p>}
                </div>
                <div>
                  <Label>Phone</Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-600" />
                    <input {...register("personalInfo.phone")} placeholder="+91 9000000000" className={inputCls + " pl-9"} />
                  </div>
                </div>
                <div>
                  <Label>Location</Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-600" />
                    <input {...register("personalInfo.location")} placeholder="Amravati, Maharashtra" className={inputCls + " pl-9"} />
                  </div>
                </div>
                <div>
                  <Label>Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-600" />
                    <input {...register("personalInfo.email")} placeholder="you@email.com" className={inputCls + " pl-9"} />
                  </div>
                </div>
                <div>
                  <Label>LinkedIn URL</Label>
                  <div className="relative">
                    <Linkedin className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-600" />
                    <input {...register("personalInfo.linkedin")} placeholder="linkedin.com/in/yourname" className={inputCls + " pl-9"} />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <Label>Portfolio / GitHub</Label>
                  <div className="relative">
                    <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-600" />
                    <input {...register("personalInfo.portfolio")} placeholder="github.com/yourname" className={inputCls + " pl-9"} />
                  </div>
                </div>
              </div>
              {/* Summary */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <Label>Professional Summary</Label>
                  <AIBtn loading={aiLoading["personalInfo.summary"]}
                    onClick={() => improveField("personalInfo.summary", "summary")} />
                </div>
                <textarea {...register("personalInfo.summary")} rows={4}
                  placeholder="Motivated Information Technology undergraduate with hands-on experience in MERN Stack…"
                  className={textareaCls} />
              </div>
            </SectionBlock>

            {/* Education */}
            <SectionBlock title="Education" icon={GraduationCap} color="text-emerald-400" bg="bg-emerald-500/10">
              {eduFields.fields.map((field, i) => (
                <div key={field.id} className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-zinc-600 uppercase tracking-widest">Entry {i + 1}</span>
                    {eduFields.fields.length > 1 && (
                      <button type="button" onClick={() => eduFields.remove(i)}
                        className="p-1.5 rounded-lg hover:bg-red-500/10 text-zinc-600 hover:text-red-400 transition-colors">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <Label>Degree / Qualification</Label>
                      <input {...register(`education.${i}.degree`)} placeholder="Bachelor of Engineering in Information Technology" className={inputCls} />
                    </div>
                    <div className="sm:col-span-2">
                      <Label>Institution</Label>
                      <input {...register(`education.${i}.institution`)} placeholder="Prof. Ram Meghe Institute of Technology" className={inputCls} />
                    </div>
                    <div>
                      <Label>Year / Duration</Label>
                      <input {...register(`education.${i}.year`)} placeholder="2022 – 2026" className={inputCls} />
                    </div>
                    <div>
                      <Label>CGPA / Percentage</Label>
                      <input {...register(`education.${i}.gpa`)} placeholder="CGPA: 7.96" className={inputCls} />
                    </div>
                  </div>
                </div>
              ))}
              <button type="button" onClick={() => eduFields.append({ degree: "", institution: "", year: "", gpa: "" })}
                className="w-full flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-zinc-700/80 py-2.5 text-sm text-zinc-500 hover:text-zinc-300 hover:border-zinc-500 transition-all">
                <Plus className="h-4 w-4" /> Add Education
              </button>
            </SectionBlock>

            {/* Technical Skills */}
            <SectionBlock title="Technical Skills" icon={Code} color="text-amber-400" bg="bg-amber-500/10">
              <p className="text-xs text-zinc-600 -mt-1">Each row becomes a labeled line on the resume</p>
              <div className="space-y-2.5">
                {skillRows.map(({ key, label, placeholder }) => (
                  <div key={key}>
                    <Label>{label}</Label>
                    <input {...register(`skills.${key}`)} placeholder={placeholder} className={inputCls} />
                  </div>
                ))}
              </div>
            </SectionBlock>

            {/* Projects */}
            <SectionBlock title="Projects" icon={FolderGit2} color="text-pink-400" bg="bg-pink-500/10">
              {projFields.fields.map((field, i) => (
                <div key={field.id} className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-zinc-600 uppercase tracking-widest">Project {i + 1}</span>
                    <button type="button" onClick={() => projFields.remove(i)}
                      className="p-1.5 rounded-lg hover:bg-red-500/10 text-zinc-600 hover:text-red-400 transition-colors">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <Label>Project Name</Label>
                      <input {...register(`projects.${i}.name`)} placeholder="E-Commerce Website" className={inputCls} />
                    </div>
                    <div>
                      <Label>Tech Stack</Label>
                      <input {...register(`projects.${i}.tech`)} placeholder="MERN Stack" className={inputCls} />
                    </div>
                    <div className="sm:col-span-2">
                      <Label>Link</Label>
                      <input {...register(`projects.${i}.link`)} placeholder="github.com/user/project" className={inputCls} />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <Label>Description (one bullet per line, start with •)</Label>
                      <AIBtn loading={aiLoading[`projects.${i}.description`]}
                        onClick={() => improveField(`projects.${i}.description`, "project")} />
                    </div>
                    <textarea {...register(`projects.${i}.description`)} rows={4}
                      placeholder={"• Developed a full-stack e-commerce application with product catalog and cart\n• Implemented secure JWT-based authentication and authorization\n• Integrated payment gateway for secure transactions"}
                      className={textareaCls} />
                  </div>
                </div>
              ))}
              <button type="button" onClick={() => projFields.append({ name: "", description: "", tech: "", link: "" })}
                className="w-full flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-zinc-700/80 py-2.5 text-sm text-zinc-500 hover:text-zinc-300 hover:border-zinc-500 transition-all">
                <Plus className="h-4 w-4" /> Add Project
              </button>
            </SectionBlock>

            {/* Work Experience */}
            <SectionBlock title="Work Experience" icon={Briefcase} color="text-violet-400" bg="bg-violet-500/10" defaultOpen={false}>
              {expFields.fields.map((field, i) => (
                <div key={field.id} className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-zinc-600 uppercase tracking-widest">Position {i + 1}</span>
                    <button type="button" onClick={() => expFields.remove(i)}
                      className="p-1.5 rounded-lg hover:bg-red-500/10 text-zinc-600 hover:text-red-400 transition-colors">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <Label>Job Title</Label>
                      <input {...register(`experience.${i}.title`)} placeholder="Software Engineer" className={inputCls} />
                    </div>
                    <div>
                      <Label>Company</Label>
                      <input {...register(`experience.${i}.company`)} placeholder="Acme Corp" className={inputCls} />
                    </div>
                    <div>
                      <Label>Location</Label>
                      <input {...register(`experience.${i}.location`)} placeholder="Remote / Mumbai" className={inputCls} />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <Label>Start</Label>
                        <input {...register(`experience.${i}.start`)} placeholder="Jan 2023" className={inputCls} />
                      </div>
                      <div>
                        <Label>End</Label>
                        <input {...register(`experience.${i}.end`)} placeholder="Present" className={inputCls} />
                      </div>
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <Label>Key Achievements (one bullet per line)</Label>
                      <AIBtn loading={aiLoading[`experience.${i}.bullets`]}
                        onClick={() => improveField(`experience.${i}.bullets`, "experience")} />
                    </div>
                    <textarea {...register(`experience.${i}.bullets`)} rows={4}
                      placeholder={"• Led development of core API reducing response time by 40%\n• Mentored 3 junior developers and ran weekly code reviews"}
                      className={textareaCls} />
                  </div>
                </div>
              ))}
              <button type="button" onClick={() => expFields.append({ title: "", company: "", location: "", start: "", end: "", current: false, bullets: "" })}
                className="w-full flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-zinc-700/80 py-2.5 text-sm text-zinc-500 hover:text-zinc-300 hover:border-zinc-500 transition-all">
                <Plus className="h-4 w-4" /> Add Position
              </button>
            </SectionBlock>

            {/* Certifications & Achievements */}
            <SectionBlock title="Certifications & Achievements" icon={Award} color="text-orange-400" bg="bg-orange-500/10">
              {certFields.fields.map((field, i) => (
                <div key={field.id} className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-zinc-600 uppercase tracking-widest">Entry {i + 1}</span>
                    <button type="button" onClick={() => certFields.remove(i)}
                      className="p-1.5 rounded-lg hover:bg-red-500/10 text-zinc-600 hover:text-red-400 transition-colors">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <Label>Name / Achievement</Label>
                      <input {...register(`certifications.${i}.name`)} placeholder="Solved 150+ DSA problems on LeetCode" className={inputCls} />
                    </div>
                    <div>
                      <Label>Year</Label>
                      <input {...register(`certifications.${i}.year`)} placeholder="2024" className={inputCls} />
                    </div>
                    <div className="sm:col-span-3">
                      <Label>Issuer (optional)</Label>
                      <input {...register(`certifications.${i}.issuer`)} placeholder="Amazon Web Services / LeetCode / etc." className={inputCls} />
                    </div>
                  </div>
                </div>
              ))}
              <button type="button" onClick={() => certFields.append({ name: "", issuer: "", year: "" })}
                className="w-full flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-zinc-700/80 py-2.5 text-sm text-zinc-500 hover:text-zinc-300 hover:border-zinc-500 transition-all">
                <Plus className="h-4 w-4" /> Add Entry
              </button>
            </SectionBlock>

            {/* Bottom bar */}
            <div className="flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-900/60 px-5 py-4">
              <p className="text-sm text-zinc-500 hidden sm:block">Remember to save your progress</p>
              <div className="flex gap-2 ml-auto">
                <button type="button" onClick={handlePrint}
                  className="flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800/60 px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-700 transition-colors">
                  <Download className="h-4 w-4" /> PDF
                </button>
                <button type="button" onClick={onSave} disabled={saving}
                  className="flex items-center gap-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-bold px-4 py-2 text-sm transition-colors disabled:opacity-60">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  {saving ? "Saving…" : "Save Resume"}
                </button>
              </div>
            </div>
          </div>

          {/* ══ LIVE PREVIEW ══════════════════════════════════════════════ */}
          {showPreview && (
            <div className="sticky top-20 h-[calc(100vh-6rem)] overflow-auto rounded-2xl border border-zinc-700 shadow-2xl bg-white">
              <ResumePreview ref={previewRef} data={watchedValues} />
            </div>
          )}
        </div>

        {/* Hidden print-only target */}
        {!showPreview && (
          <div className="hidden">
            <ResumePreview ref={previewRef} data={watchedValues} />
          </div>
        )}
      </div>
    </div>
  );
}