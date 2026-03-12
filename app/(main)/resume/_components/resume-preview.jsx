"use client";
// app/(main)/resume/_components/resume-preview.jsx
// ATS-optimized professional white resume template
// Matches the classic single-column Harvard/professional format

import { forwardRef } from "react";

const ResumePreview = forwardRef(function ResumePreview({ data }, ref) {
    const p = data?.personalInfo ?? {};
    const exp = data?.experience ?? [];
    const edu = data?.education ?? [];
    const sk = data?.skills ?? {};
    const proj = data?.projects ?? [];
    const cert = data?.certifications ?? [];

    const hasExp = exp.filter(e => e.title || e.company).length > 0;
    const hasEdu = edu.filter(e => e.degree || e.institution).length > 0;
    const hasSkills = sk.technical || sk.tools || sk.soft || sk.languages;
    const hasProj = proj.filter(p => p.name).length > 0;
    const hasCert = cert.filter(c => c.name).length > 0;

    const parseList = (str) => (str || "").split(",").map(s => s.trim()).filter(Boolean);
    const parseBullets = (str) =>
        (str || "").split("\n").map(s => s.trim()).filter(Boolean)
            .map(s => s.replace(/^[•\-\*]\s*/, ""));

    // Contact items
    const contactParts = [
        p.phone ? p.phone : null,
        p.location ? p.location : null,
        p.email ? p.email : null,
        p.linkedin ? p.linkedin : null,
        p.portfolio ? p.portfolio : null,
    ].filter(Boolean);

    return (
        <div
            ref={ref}
            style={{
                fontFamily: "'Times New Roman', Times, serif",
                fontSize: "10.5pt",
                lineHeight: "1.4",
                color: "#000000",
                backgroundColor: "#ffffff",
                width: "100%",
                minHeight: "297mm",
                padding: "16mm 20mm 16mm 20mm",
                boxSizing: "border-box",
                margin: "0",
            }}
        >
            {/* ══ NAME ══════════════════════════════════════════════════════════ */}
            <div style={{ textAlign: "center", marginBottom: "2pt" }}>
                <h1 style={{
                    fontFamily: "'Arial', Helvetica, sans-serif",
                    fontSize: "20pt",
                    fontWeight: "700",
                    letterSpacing: "2pt",
                    textTransform: "uppercase",
                    color: "#000000",
                    margin: "0",
                    lineHeight: "1.1",
                }}>
                    {p.name || "YOUR NAME"}
                </h1>
            </div>

            {/* ══ CONTACT LINE ══════════════════════════════════════════════════ */}
            {contactParts.length > 0 && (
                <div style={{
                    textAlign: "center",
                    fontSize: "9.5pt",
                    color: "#000000",
                    marginTop: "4pt",
                    marginBottom: "8pt",
                    fontFamily: "'Arial', Helvetica, sans-serif",
                }}>
                    {contactParts.map((item, i) => (
                        <span key={i}>
                            {i > 0 && <span style={{ margin: "0 6pt" }}>⋄</span>}
                            <span>{item}</span>
                        </span>
                    ))}
                </div>
            )}

            {/* ══ DIVIDER LINE ══════════════════════════════════════════════════ */}
            <div style={{ borderTop: "1.5pt solid #000000", marginBottom: "8pt" }} />

            {/* ══ PROFESSIONAL SUMMARY ══════════════════════════════════════════ */}
            {p.summary && (
                <>
                    <SectionHeading>Professional Summary</SectionHeading>
                    <p style={{ margin: "0 0 8pt 0", textAlign: "justify", color: "#000", fontSize: "10.5pt" }}>
                        {p.summary}
                    </p>
                </>
            )}

            {/* ══ EDUCATION ════════════════════════════════════════════════════ */}
            {hasEdu && (
                <>
                    <SectionHeading>Education</SectionHeading>
                    {edu.filter(e => e.degree || e.institution).map((ed, i) => (
                        <div key={i} style={{ marginBottom: i < edu.length - 1 ? "6pt" : "0", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                            <div style={{ flex: 1 }}>
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                                    <span style={{ fontWeight: "700", fontSize: "10.5pt", fontFamily: "'Arial', sans-serif" }}>
                                        {ed.degree}
                                    </span>
                                    <span style={{ fontSize: "10pt", fontFamily: "'Arial', sans-serif", whiteSpace: "nowrap", marginLeft: "8pt" }}>
                                        {ed.year || ""}
                                    </span>
                                </div>
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: "1pt" }}>
                                    <span style={{ fontStyle: "italic", fontSize: "10pt", fontFamily: "'Arial', sans-serif" }}>
                                        {ed.institution}
                                    </span>
                                    {ed.gpa && (
                                        <span style={{ fontSize: "10pt", fontFamily: "'Arial', sans-serif" }}>
                                            {ed.gpa}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </>
            )}

            {/* ══ TECHNICAL SKILLS ════════════════════════════════════════════ */}
            {hasSkills && (
                <>
                    <SectionHeading>Technical Skills</SectionHeading>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "10.5pt", marginBottom: "2pt" }}>
                        <tbody>
                            {sk.technical && <SkillRow label="Programming Languages" value={sk.technical} />}
                            {sk.tools && <SkillRow label="Tools & Platforms" value={sk.tools} />}
                            {/* Split web/backend if both in technical */}
                            {sk.soft && <SkillRow label="Soft Skills" value={sk.soft} />}
                            {sk.languages && <SkillRow label="Languages" value={sk.languages} />}
                        </tbody>
                    </table>
                </>
            )}

            {/* ══ PROJECTS ════════════════════════════════════════════════════ */}
            {hasProj && (
                <>
                    <SectionHeading>Projects</SectionHeading>
                    {proj.filter(pr => pr.name).map((pr, i) => (
                        <div key={i} style={{ marginBottom: i < proj.length - 1 ? "7pt" : "0" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "2pt" }}>
                                <span style={{
                                    fontWeight: "700",
                                    fontFamily: "'Arial', sans-serif",
                                    fontSize: "10.5pt",
                                }}>
                                    {pr.name}
                                    {pr.tech && (
                                        <span style={{ fontWeight: "400", fontStyle: "italic", marginLeft: "4pt", fontSize: "10pt" }}>
                                            ({pr.tech})
                                        </span>
                                    )}
                                </span>
                                {pr.link && (
                                    <span style={{ fontSize: "9pt", fontFamily: "'Arial', sans-serif", color: "#000" }}>
                                        {pr.link}
                                    </span>
                                )}
                            </div>
                            {parseBullets(pr.description).length > 0 ? (
                                <ul style={{ margin: "0", paddingLeft: "16pt", listStyleType: "disc" }}>
                                    {parseBullets(pr.description).map((b, bi) => (
                                        <li key={bi} style={{ marginBottom: "1.5pt", paddingLeft: "2pt" }}>{b}</li>
                                    ))}
                                </ul>
                            ) : pr.description ? (
                                <p style={{ margin: 0 }}>{pr.description}</p>
                            ) : null}
                        </div>
                    ))}
                </>
            )}

            {/* ══ WORK EXPERIENCE ════════════════════════════════════════════ */}
            {hasExp && (
                <>
                    <SectionHeading>Work Experience</SectionHeading>
                    {exp.filter(e => e.title || e.company).map((job, i) => (
                        <div key={i} style={{ marginBottom: i < exp.length - 1 ? "8pt" : "0" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                                <span style={{ fontWeight: "700", fontFamily: "'Arial', sans-serif", fontSize: "10.5pt" }}>
                                    {job.title}
                                </span>
                                <span style={{ fontFamily: "'Arial', sans-serif", fontSize: "10pt", whiteSpace: "nowrap", marginLeft: "8pt" }}>
                                    {[job.start, job.end || (job.current ? "Present" : "")].filter(Boolean).join(" – ")}
                                </span>
                            </div>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: "1pt", marginBottom: "3pt" }}>
                                <span style={{ fontStyle: "italic", fontFamily: "'Arial', sans-serif", fontSize: "10pt" }}>
                                    {job.company}{job.location ? `, ${job.location}` : ""}
                                </span>
                            </div>
                            {parseBullets(job.bullets).length > 0 && (
                                <ul style={{ margin: "0", paddingLeft: "16pt", listStyleType: "disc" }}>
                                    {parseBullets(job.bullets).map((b, bi) => (
                                        <li key={bi} style={{ marginBottom: "1.5pt", paddingLeft: "2pt" }}>{b}</li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    ))}
                </>
            )}

            {/* ══ CERTIFICATIONS & ACHIEVEMENTS ══════════════════════════════ */}
            {hasCert && (
                <>
                    <SectionHeading>Certifications &amp; Achievements</SectionHeading>
                    <ul style={{ margin: "0", paddingLeft: "16pt", listStyleType: "disc" }}>
                        {cert.filter(c => c.name).map((c, i) => (
                            <li key={i} style={{ marginBottom: "1.5pt", paddingLeft: "2pt" }}>
                                {c.name}
                                {c.issuer ? ` – ${c.issuer}` : ""}
                                {c.year ? `, ${c.year}` : ""}
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </div>
    );
});

export default ResumePreview;

// ── Sub-components ─────────────────────────────────────────────────────────────
function SectionHeading({ children }) {
    return (
        <div style={{
            fontFamily: "'Arial', Helvetica, sans-serif",
            fontSize: "11pt",
            fontWeight: "700",
            letterSpacing: "0.5pt",
            textTransform: "uppercase",
            color: "#000000",
            borderBottom: "1.2pt solid #000000",
            paddingBottom: "2pt",
            marginTop: "10pt",
            marginBottom: "5pt",
        }}>
            {children}
        </div>
    );
}

function SkillRow({ label, value }) {
    return (
        <tr>
            <td style={{
                fontWeight: "700",
                fontFamily: "'Arial', sans-serif",
                verticalAlign: "top",
                whiteSpace: "nowrap",
                paddingRight: "8pt",
                paddingBottom: "3pt",
                width: "1%",
                fontSize: "10.5pt",
            }}>
                {label}:
            </td>
            <td style={{ verticalAlign: "top", paddingBottom: "3pt", fontSize: "10.5pt" }}>
                {value}
            </td>
        </tr>
    );
}