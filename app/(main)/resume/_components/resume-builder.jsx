// app/(main)/resume/_components/resume-builder.jsx
"use client";
import Link from "next/link";


import { useState, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Save, Download, Loader2, Sparkles,
  User, Briefcase, GraduationCap, Code, FolderGit2,
  Mail, Phone, Linkedin, Twitter, AlertTriangle,
  Edit, Monitor, ChevronDown, ChevronUp, Wand2,
} from "lucide-react";
import { toast } from "sonner";
import MDEditor from "@uiw/react-md-editor";
import { saveResume, improveWithAI } from "@/actions/resume";
import { EntryForm } from "./entry-form";
import useFetch from "@/hooks/use-fetch";
import { useUser } from "@clerk/nextjs";
import { entriesToMarkdown } from "@/app/lib/helper";
import { resumeSchema } from "@/app/lib/schema";
import html2pdf from "html2pdf.js/dist/html2pdf.min.js";

// ── Shared styles ─────────────────────────────────────────────────────────────
const inputCls =
  "w-full rounded-xl bg-zinc-800/60 border border-zinc-700/80 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500/70 focus:ring-1 focus:ring-cyan-500/20 transition-all duration-200";
const textareaCls = inputCls + " resize-none leading-relaxed";

// ── Section wrapper ───────────────────────────────────────────────────────────
function Section({ title, icon: Icon, color = "text-cyan-400", bg = "bg-zinc-800", children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-5 py-3.5 hover:bg-zinc-800/40 transition-colors"
      >
        <div className="flex items-center gap-2.5">
          <div className={`p-1.5 rounded-lg ${bg}`}>
            <Icon className={`h-4 w-4 ${color}`} />
          </div>
          <span className="text-sm font-semibold text-zinc-200 tracking-wide">{title}</span>
        </div>
        {open
          ? <ChevronUp className="h-4 w-4 text-zinc-600" />
          : <ChevronDown className="h-4 w-4 text-zinc-600" />}
      </button>
      {open && (
        <div className="px-5 pb-5 pt-2 border-t border-zinc-800/60 space-y-3">
          {children}
        </div>
      )}
    </div>
  );
}

function Label({ children }) {
  return (
    <label className="block text-[11px] font-bold uppercase tracking-widest text-zinc-500 mb-1.5">
      {children}
    </label>
  );
}

// ── AI Improve button ─────────────────────────────────────────────────────────
function AIBtn({ onClick, loading, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading || disabled}
      className="flex items-center gap-1.5 text-[11px] font-semibold text-cyan-400 hover:text-cyan-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors px-2.5 py-1 rounded-lg hover:bg-cyan-500/10 border border-transparent hover:border-cyan-500/20"
    >
      {loading
        ? <><Loader2 className="h-3 w-3 animate-spin" /> Improving…</>
        : <><Sparkles className="h-3 w-3" /> AI Improve</>}
    </button>
  );
}


// ── Main component ────────────────────────────────────────────────────────────
export default function ResumeBuilder({ initialContent }) {
  const [activeTab, setActiveTab] = useState("form");
  const [previewContent, setPreviewContent] = useState(initialContent || "");
  const [resumeMode, setResumeMode] = useState("preview");
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiLoading, setAiLoading] = useState({});
  const { user } = useUser();

  const { control, register, handleSubmit, watch, formState: { errors } } = useForm({
    resolver: zodResolver(resumeSchema),
    defaultValues: {
      contactInfo: { email: "", mobile: "", linkedin: "", twitter: "" },
      summary: "",
      skills: "",
      experience: [],
      education: [],
      projects: [],
    },
  });

  const { loading: isSaving, fn: saveResumeFn, data: saveResult, error: saveError } = useFetch(saveResume);

  const formValues = watch();

  useEffect(() => { if (initialContent) setActiveTab("markdown"); }, [initialContent]);

  useEffect(() => {
    if (activeTab === "form") {
      const newContent = getCombinedContent();
      setPreviewContent(newContent || initialContent || "");
    }
  }, [formValues, activeTab]);

  useEffect(() => {
    if (saveResult && !isSaving) toast.success("Resume saved successfully!");
    if (saveError) toast.error(saveError.message || "Failed to save resume");
  }, [saveResult, saveError, isSaving]);

  const getContactMarkdown = () => {
    const { contactInfo } = formValues;
    const parts = [];
    if (contactInfo.email) parts.push(`📧 ${contactInfo.email}`);
    if (contactInfo.mobile) parts.push(`📱 ${contactInfo.mobile}`);
    if (contactInfo.linkedin) parts.push(`💼 [LinkedIn](${contactInfo.linkedin})`);
    if (contactInfo.twitter) parts.push(`🐦 [Twitter](${contactInfo.twitter})`);
    return parts.length > 0
      ? `## <div align="center">${user?.fullName || ""}</div>\n\n<div align="center">\n\n${parts.join(" | ")}\n\n</div>`
      : "";
  };

  const getCombinedContent = () => {
    const { summary, skills, experience, education, projects } = formValues;
    return [
      getContactMarkdown(),
      summary && `## Professional Summary\n\n${summary}`,
      skills && `## Skills\n\n${skills}`,
      entriesToMarkdown(experience, "Work Experience"),
      entriesToMarkdown(education, "Education"),
      entriesToMarkdown(projects, "Projects"),
    ].filter(Boolean).join("\n\n");
  };

  const generatePDF = async () => {
    setIsGenerating(true);
    try {
      const element = document.getElementById("resume-pdf");
      await html2pdf().set({
        margin: [15, 15],
        filename: `${user?.fullName || "resume"}.pdf`,
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      }).from(element).save();
    } catch (err) {
      console.error("PDF error:", err);
      toast.error("PDF generation failed");
    } finally {
      setIsGenerating(false);
    }
  };

  const onSubmit = async () => {
    const formatted = previewContent.replace(/\n\s*\n/g, "\n\n").trim();
    await saveResumeFn(formatted);
  };

  // ── AI improve for summary & skills ────────────────────────────────────────
  const improveField = async (fieldName, fieldValue, promptContext) => {
    if (!fieldValue?.trim()) { toast.error("Add some content first to improve"); return; }
    setAiLoading((p) => ({ ...p, [fieldName]: true }));
    try {
      const improved = await improveWithAI({ current: promptContext, type: fieldName });
      // Update form field value via the watch + controlled pattern workaround
      // We use a custom event since this component uses Controller
      const event = new CustomEvent("ai-improve", { detail: { field: fieldName, value: improved } });
      window.dispatchEvent(event);
      toast.success("✨ Content improved!");
    } catch {
      toast.error("AI improvement failed. Try again.");
    } finally {
      setAiLoading((p) => ({ ...p, [fieldName]: false }));
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 pt-20 pb-16">
      {/* Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute top-0 left-1/3 w-[500px] h-[300px] bg-cyan-500/4 blur-[120px] rounded-full" />
        <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-violet-500/4 blur-[120px] rounded-full" />
        <div className="absolute inset-0 opacity-[0.025]"
          style={{ backgroundImage: "linear-gradient(to right,#71717a 1px,transparent 1px),linear-gradient(to bottom,#71717a 1px,transparent 1px)", backgroundSize: "48px 48px" }} />
      </div>

      <div className="relative container mx-auto max-w-5xl px-4">

        {/* ── Page header ─────────────────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-2 border border-cyan-500/20 bg-cyan-500/5 text-cyan-400 rounded-full px-3 py-1 text-xs font-semibold mb-2">
              <Sparkles className="h-3 w-3" /> AI-Powered Resume Builder
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-zinc-100">Resume Builder</h1>
            <p className="text-zinc-500 text-sm mt-0.5">Build, improve with AI, preview and download</p>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={generatePDF} disabled={isGenerating}
              className="flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800/60 px-4 py-2.5 text-sm font-medium text-zinc-300 hover:bg-zinc-700 transition-colors disabled:opacity-50">
              {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              {isGenerating ? "Generating…" : "Download PDF"}
            </button>
            <button type="button" onClick={handleSubmit(onSubmit)} disabled={isSaving}
              className="flex items-center gap-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-bold px-4 py-2.5 text-sm transition-colors shadow-lg shadow-cyan-500/20 disabled:opacity-60">
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {isSaving ? "Saving…" : "Save"}
            </button>
          </div>
        </div>

        {/* ── Tab switcher ─────────────────────────────────────────────── */}
        <div className="flex gap-1 p-1 rounded-xl bg-zinc-900 border border-zinc-800 w-fit mb-6">
          {[
            { key: "form", label: "Form Editor", icon: Edit },
            { key: "markdown", label: "Markdown Preview", icon: Monitor },
          ].map(({ key, label, icon: Icon }) => (
            <button key={key} type="button" onClick={() => setActiveTab(key)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200
                ${activeTab === key ? "bg-zinc-700 text-zinc-100 shadow-sm" : "text-zinc-500 hover:text-zinc-300"}`}>
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* ══════════════════════════════════════════════════════════════
            FORM TAB
        ══════════════════════════════════════════════════════════════ */}
        {activeTab === "form" && (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">

            {/* Contact Information */}
            <Section title="Contact Information" icon={User} color="text-cyan-400" bg="bg-cyan-500/10">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label>Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-600 pointer-events-none" />
                    <input {...register("contactInfo.email")} type="email"
                      placeholder="your@email.com" className={inputCls + " pl-9"} />
                  </div>
                  {errors.contactInfo?.email && <p className="mt-1 text-xs text-red-400">{errors.contactInfo.email.message}</p>}
                </div>
                <div>
                  <Label>Mobile Number</Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-600 pointer-events-none" />
                    <input {...register("contactInfo.mobile")} type="tel"
                      placeholder="+91 9000000000" className={inputCls + " pl-9"} />
                  </div>
                </div>
                <div>
                  <Label>LinkedIn URL</Label>
                  <div className="relative">
                    <Linkedin className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-600 pointer-events-none" />
                    <input {...register("contactInfo.linkedin")} type="url"
                      placeholder="https://linkedin.com/in/yourname" className={inputCls + " pl-9"} />
                  </div>
                </div>
                <div>
                  <Label>Twitter / X</Label>
                  <div className="relative">
                    <Twitter className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-600 pointer-events-none" />
                    <input {...register("contactInfo.twitter")} type="url"
                      placeholder="https://twitter.com/yourhandle" className={inputCls + " pl-9"} />
                  </div>
                </div>
              </div>
            </Section>

            {/* Professional Summary */}
            <Section title="Professional Summary" icon={User} color="text-sky-400" bg="bg-sky-500/10">
              <Controller
                name="summary"
                control={control}
                render={({ field }) => (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <Label>Summary</Label>
                      <AIBtn
                        loading={aiLoading["summary"]}
                        disabled={!field.value}
                        onClick={() =>
                          improveWithAI({
                            current: `Write a powerful ATS-optimized professional summary for a ${user?.fullName || "candidate"} in tech.\n\nCurrent draft:\n${field.value}\n\nRequirements:\n1. Start with a strong hook (job title + years of experience)\n2. Mention 2-3 key technical skills\n3. Include a value proposition (what you bring to the employer)\n4. End with career goal aligned to the target role\n5. Keep it to 3-4 sentences, no first-person pronouns\n6. Make it ATS-friendly with relevant keywords`,
                            type: "summary",
                          }).then((improved) => {
                            if (improved) field.onChange(improved);
                            toast.success("✨ Summary improved!");
                          }).catch(() => toast.error("AI improvement failed"))
                        }
                      />
                    </div>
                    <textarea
                      {...field}
                      rows={4}
                      placeholder="Motivated Information Technology undergraduate with hands-on experience in MERN Stack, MySQL, DSA (Java), OOP, and RESTful APIs. Seeking an entry-level Software Engineer role to build scalable real-world software solutions."
                      className={textareaCls}
                    />
                    <p className="mt-1.5 text-[11px] text-zinc-600">
                      Tip: Write a rough draft then click ✨ AI Improve — it rewrites with ATS keywords and strong phrasing
                    </p>
                    {errors.summary && <p className="text-xs text-red-400 mt-1">{errors.summary.message}</p>}
                  </div>
                )}
              />
            </Section>

            {/* Skills */}
            <Section title="Skills" icon={Code} color="text-amber-400" bg="bg-amber-500/10">
              <Controller
                name="skills"
                control={control}
                render={({ field }) => (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <Label>Skills (format freely or use categories)</Label>
                      <AIBtn
                        loading={aiLoading["skills"]}
                        disabled={!field.value}
                        onClick={() =>
                          improveWithAI({
                            current: `Improve and organize these skills for an ATS-optimized resume:\n\n${field.value}\n\nFormat them into clear categories:\n- Programming Languages\n- Web Technologies\n- Backend Technologies\n- Databases\n- Tools & Platforms\n- Soft Skills\n\nReturn only the formatted skill list, no explanations.`,
                            type: "skills",
                          }).then((improved) => {
                            if (improved) field.onChange(improved);
                            toast.success("✨ Skills organized!");
                          }).catch(() => toast.error("AI improvement failed"))
                        }
                      />
                    </div>
                    <textarea
                      {...field}
                      rows={4}
                      placeholder={
                        "Programming Languages: Java, C, JavaScript\nWeb Technologies: HTML, CSS, React.js\nBackend: Node.js, Express.js, RESTful APIs\nDatabases: MongoDB, MySQL\nTools: Git, GitHub, VS Code\nSoft Skills: Leadership, Teamwork, Problem Solving"
                      }
                      className={textareaCls}
                    />
                    <p className="mt-1.5 text-[11px] text-zinc-600">
                      Tip: List your skills then click ✨ AI Improve to auto-organize into ATS-friendly categories
                    </p>
                    {errors.skills && <p className="text-xs text-red-400 mt-1">{errors.skills.message}</p>}
                  </div>
                )}
              />
            </Section>

            {/* Work Experience */}
            <Section title="Work Experience" icon={Briefcase} color="text-violet-400" bg="bg-violet-500/10">
              <Controller name="experience" control={control} render={({ field }) => (
                <EntryForm type="Experience" entries={field.value} onChange={field.onChange} />
              )} />
              {errors.experience && <p className="text-xs text-red-400">{errors.experience.message}</p>}
            </Section>

            {/* Education */}
            <Section title="Education" icon={GraduationCap} color="text-emerald-400" bg="bg-emerald-500/10">
              <Controller name="education" control={control} render={({ field }) => (
                <EntryForm type="Education" entries={field.value} onChange={field.onChange} />
              )} />
              {errors.education && <p className="text-xs text-red-400">{errors.education.message}</p>}
            </Section>

            {/* Projects */}
            <Section title="Projects" icon={FolderGit2} color="text-pink-400" bg="bg-pink-500/10" defaultOpen={false}>
              <Controller name="projects" control={control} render={({ field }) => (
                <EntryForm type="Project" entries={field.value} onChange={field.onChange} />
              )} />
              {errors.projects && <p className="text-xs text-red-400">{errors.projects.message}</p>}
            </Section>

            {/* Bottom save bar */}
            <div className="flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-900/60 px-5 py-4">
              <p className="text-sm text-zinc-500 hidden sm:block">Changes are not auto-saved</p>
              <div className="flex gap-2 ml-auto">
                <button type="button" onClick={generatePDF} disabled={isGenerating}
                  className="flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800/60 px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-700 transition-colors disabled:opacity-50">
                  {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                  PDF
                </button>
                <button type="submit" disabled={isSaving}
                  className="flex items-center gap-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-bold px-4 py-2 text-sm transition-colors disabled:opacity-60">
                  {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  {isSaving ? "Saving…" : "Save Resume"}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* ══════════════════════════════════════════════════════════════
            MARKDOWN TAB
        ══════════════════════════════════════════════════════════════ */}
        {activeTab === "markdown" && (
          <div data-color-mode="dark" className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <button type="button"
                onClick={() => setResumeMode((m) => (m === "preview" ? "edit" : "preview"))}
                className="flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800/60 px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-700 transition-colors">
                {resumeMode === "preview"
                  ? <><Edit className="h-4 w-4" /> Edit Markdown</>
                  : <><Monitor className="h-4 w-4" /> Show Preview</>}
              </button>
              {resumeMode !== "preview" && (
                <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-2 text-xs text-amber-400">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  Editing markdown directly — form updates will override these changes
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-zinc-800 overflow-hidden shadow-2xl">
              <MDEditor
                value={previewContent}
                onChange={setPreviewContent}
                height={720}
                preview={resumeMode}
              />
            </div>

            <div className="hidden">
              <div id="resume-pdf">
                <MDEditor.Markdown
                  source={previewContent}
                  style={{ background: "white", color: "black", padding: "24px" }}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button type="button" onClick={generatePDF} disabled={isGenerating}
                className="flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800/60 px-4 py-2.5 text-sm font-medium text-zinc-300 hover:bg-zinc-700 transition-colors disabled:opacity-50">
                {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                Download PDF
              </button>
              <button type="button" onClick={() => saveResumeFn(previewContent)} disabled={isSaving}
                className="flex items-center gap-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-bold px-4 py-2.5 text-sm transition-colors disabled:opacity-60">
                {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {isSaving ? "Saving…" : "Save Resume"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}