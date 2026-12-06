import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import {
  Download,
  Lock,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  FileJson,
  Crown,
  CheckCircle2,
} from "lucide-react";
import {
  EMPTY_RESUME,
  RESUME_TEMPLATES,
  SAMPLE_RESUME,
  type ResumeData,
  type ResumeTemplateId,
} from "../lib/resume-schema";
import { generateResumePdfBytes } from "../lib/resume-pdf";
import { ResumePreview } from "./ResumePreview";

const STORAGE_KEY = "firmcv_local_draft_v1";

interface ResumeStudioProps {
  hasPass: boolean;
}

export function ResumeStudio({ hasPass }: ResumeStudioProps) {
  const [data, setData] = useState<ResumeData>(SAMPLE_RESUME);
  const [template, setTemplate] = useState<ResumeTemplateId>("classic");
  const [isExporting, setIsExporting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const importRef = useRef<HTMLInputElement | null>(null);

  // Hydrate saved local draft
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as {
          data?: ResumeData;
          template?: ResumeTemplateId;
        };
        if (parsed.data) setData(parsed.data);
        if (parsed.template) setTemplate(parsed.template);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Auto-save draft locally
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ data, template }));
    } catch {
      // ignore quota errors
    }
  }, [data, template]);

  const activeTemplateMeta =
    RESUME_TEMPLATES.find((t) => t.id === template) ?? RESUME_TEMPLATES[0];
  const needsPassForTemplate = activeTemplateMeta.isPremium && !hasPass;

  const handleDownloadPdf = async () => {
    if (needsPassForTemplate) {
      setNotice(
        "Switch to Classic ATS or Modern Minimal for free export, or unlock Executive/Compact with a $12 one-time Job Search Pass (never auto-renews).",
      );
      return;
    }
    setIsExporting(true);
    setNotice(null);
    try {
      const bytes = await generateResumePdfBytes(data, template);
      const blob = new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const slug =
        (data.fullName || "resume")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "") || "resume";
      const a = document.createElement("a");
      a.href = url;
      a.download = `${slug}-ats-resume.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      setNotice("Downloaded clean, selectable-text ATS PDF (0 bytes uploaded).");
    } catch (err) {
      setNotice(
        `PDF export failed: ${err instanceof Error ? err.message : "Unknown error"}`,
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify({ data, template }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "firmcv-resume-backup.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as {
        data?: ResumeData;
        template?: ResumeTemplateId;
      };
      if (parsed.data && typeof parsed.data.fullName === "string") {
        setData(parsed.data);
        if (parsed.template) setTemplate(parsed.template);
        setNotice("Imported resume JSON backup cleanly.");
      } else {
        setNotice("That JSON file does not match FirmCV's backup format.");
      }
    } catch {
      setNotice("Could not parse JSON file.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Top toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          {RESUME_TEMPLATES.map((tpl) => {
            const locked = tpl.isPremium && !hasPass;
            const active = template === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => setTemplate(tpl.id)}
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? "border-indigo-600 bg-indigo-50 text-indigo-900"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {tpl.name}
                {locked && <Crown className="h-3.5 w-3.5 text-amber-500" />}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setData(SAMPLE_RESUME)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
            Sample
          </button>
          <button
            type="button"
            onClick={() => setData(EMPTY_RESUME)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            title="Download JSON backup"
          >
            <FileJson className="h-3.5 w-3.5" />
            JSON
          </button>
          <input
            ref={importRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleImportJson(f);
            }}
          />
          <button
            type="button"
            onClick={() => importRef.current?.click()}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            title="Import JSON backup"
          >
            <Upload className="h-3.5 w-3.5" />
            Import
          </button>

          <button
            type="button"
            disabled={isExporting}
            onClick={() => void handleDownloadPdf()}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-700 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-800 disabled:opacity-50 transition-colors"
          >
            <Download className="h-4 w-4" />
            {isExporting
              ? "Building PDF..."
              : needsPassForTemplate
                ? "Unlock Template ($12 Pass)"
                : "Download ATS PDF (Free)"}
          </button>
        </div>
      </div>

      {notice && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-xs font-medium text-indigo-950">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-indigo-700 shrink-0" />
            {notice}
          </span>
          {needsPassForTemplate && (
            <Link
              to="/pricing"
              className="rounded-lg bg-indigo-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-800"
            >
              Get $12 Pass →
            </Link>
          )}
        </div>
      )}

      {/* Split Editor + Live Preview */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left Editor */}
        <div className="lg:col-span-6 space-y-5">
          {/* Contact */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Contact &amp; Header
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                <Lock className="h-3 w-3" />
                Saved locally in browser
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                placeholder="Full Name"
                value={data.fullName}
                onChange={(e) => setData({ ...data, fullName: e.target.value })}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Target Role / Headline"
                value={data.headline}
                onChange={(e) => setData({ ...data, headline: e.target.value })}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="email"
                placeholder="Email"
                value={data.email}
                onChange={(e) => setData({ ...data, email: e.target.value })}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Phone"
                value={data.phone}
                onChange={(e) => setData({ ...data, phone: e.target.value })}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="City, State"
                value={data.location}
                onChange={(e) => setData({ ...data, location: e.target.value })}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="LinkedIn / Portfolio URL"
                value={data.website}
                onChange={(e) => setData({ ...data, website: e.target.value })}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <textarea
              rows={3}
              placeholder="Professional summary (2-3 crisp sentences with measurable results)"
              value={data.summary}
              onChange={(e) => setData({ ...data, summary: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          {/* Experience */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Work Experience
              </h2>
              <button
                type="button"
                onClick={() =>
                  setData({
                    ...data,
                    experience: [
                      ...data.experience,
                      {
                        id: crypto.randomUUID(),
                        company: "",
                        role: "",
                        location: "",
                        dates: "",
                        bullets: "",
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-800 hover:bg-indigo-100"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Role
              </button>
            </div>

            {data.experience.map((exp, idx) => (
              <div
                key={exp.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-600">
                    Role #{idx + 1}
                  </span>
                  {data.experience.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setData({
                          ...data,
                          experience: data.experience.filter((x) => x.id !== exp.id),
                        })
                      }
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    placeholder="Job Title"
                    value={exp.role}
                    onChange={(e) =>
                      setData({
                        ...data,
                        experience: data.experience.map((x) =>
                          x.id === exp.id ? { ...x, role: e.target.value } : x,
                        ),
                      })
                    }
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Company"
                    value={exp.company}
                    onChange={(e) =>
                      setData({
                        ...data,
                        experience: data.experience.map((x) =>
                          x.id === exp.id ? { ...x, company: e.target.value } : x,
                        ),
                      })
                    }
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Location"
                    value={exp.location}
                    onChange={(e) =>
                      setData({
                        ...data,
                        experience: data.experience.map((x) =>
                          x.id === exp.id ? { ...x, location: e.target.value } : x,
                        ),
                      })
                    }
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Dates (e.g. Mar 2023 - Present)"
                    value={exp.dates}
                    onChange={(e) =>
                      setData({
                        ...data,
                        experience: data.experience.map((x) =>
                          x.id === exp.id ? { ...x, dates: e.target.value } : x,
                        ),
                      })
                    }
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                  />
                </div>
                <textarea
                  rows={4}
                  placeholder="One impact bullet per line (include numbers, %, or $)"
                  value={exp.bullets}
                  onChange={(e) =>
                    setData({
                      ...data,
                      experience: data.experience.map((x) =>
                        x.id === exp.id ? { ...x, bullets: e.target.value } : x,
                      ),
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs leading-relaxed"
                />
              </div>
            ))}
          </div>

          {/* Education & Skills */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Education &amp; Skills
              </h2>
              <button
                type="button"
                onClick={() =>
                  setData({
                    ...data,
                    education: [
                      ...data.education,
                      {
                        id: crypto.randomUUID(),
                        school: "",
                        degree: "",
                        dates: "",
                        details: "",
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
              >
                <Plus className="h-3.5 w-3.5" />
                Add School
              </button>
            </div>

            {data.education.map((edu) => (
              <div
                key={edu.id}
                className="grid gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-2"
              >
                <input
                  type="text"
                  placeholder="School / University"
                  value={edu.school}
                  onChange={(e) =>
                    setData({
                      ...data,
                      education: data.education.map((x) =>
                        x.id === edu.id ? { ...x, school: e.target.value } : x,
                      ),
                    })
                  }
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
                <input
                  type="text"
                  placeholder="Degree"
                  value={edu.degree}
                  onChange={(e) =>
                    setData({
                      ...data,
                      education: data.education.map((x) =>
                        x.id === edu.id ? { ...x, degree: e.target.value } : x,
                      ),
                    })
                  }
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
                <input
                  type="text"
                  placeholder="Dates"
                  value={edu.dates}
                  onChange={(e) =>
                    setData({
                      ...data,
                      education: data.education.map((x) =>
                        x.id === edu.id ? { ...x, dates: e.target.value } : x,
                      ),
                    })
                  }
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
                <input
                  type="text"
                  placeholder="Honors / GPA (optional)"
                  value={edu.details}
                  onChange={(e) =>
                    setData({
                      ...data,
                      education: data.education.map((x) =>
                        x.id === edu.id ? { ...x, details: e.target.value } : x,
                      ),
                    })
                  }
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>
            ))}

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Skills (comma-separated)
              </label>
              <textarea
                rows={2}
                value={data.skills}
                onChange={(e) => setData({ ...data, skills: e.target.value })}
                placeholder="SQL, Product Strategy, Python, Excel, Project Management..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Projects */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Projects / Certifications (Optional)
              </h2>
              <button
                type="button"
                onClick={() =>
                  setData({
                    ...data,
                    projects: [
                      ...data.projects,
                      { id: crypto.randomUUID(), name: "", link: "", summary: "" },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Project
              </button>
            </div>
            {data.projects.map((proj) => (
              <div
                key={proj.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Project or Certification Name"
                    value={proj.name}
                    onChange={(e) =>
                      setData({
                        ...data,
                        projects: data.projects.map((x) =>
                          x.id === proj.id ? { ...x, name: e.target.value } : x,
                        ),
                      })
                    }
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="URL (optional)"
                    value={proj.link}
                    onChange={(e) =>
                      setData({
                        ...data,
                        projects: data.projects.map((x) =>
                          x.id === proj.id ? { ...x, link: e.target.value } : x,
                        ),
                      })
                    }
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setData({
                        ...data,
                        projects: data.projects.filter((x) => x.id !== proj.id),
                      })
                    }
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <textarea
                  rows={2}
                  placeholder="1-sentence outcome or credential summary"
                  value={proj.summary}
                  onChange={(e) =>
                    setData({
                      ...data,
                      projects: data.projects.map((x) =>
                        x.id === proj.id ? { ...x, summary: e.target.value } : x,
                      ),
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Right Live Preview */}
        <div className="lg:col-span-6 lg:sticky lg:top-20 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500 px-1">
            <span>
              Live Preview · <strong className="text-slate-700">{activeTemplateMeta.name}</strong>
            </span>
            <span>Real selectable vector PDF · Zero watermarks</span>
          </div>
          <ResumePreview data={data} template={template} />
        </div>
      </div>
    </div>
  );
}
