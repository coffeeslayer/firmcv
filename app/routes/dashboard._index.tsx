import { useState } from "react";
import { env } from "cloudflare:workers";
import { Form, Link } from "react-router";
import {
  CloudUpload,
  Crown,
  Download,
  ExternalLink,
  Eye,
  FileText,
  LogOut,
  Trash2,
} from "lucide-react";
import type { Route } from "./+types/dashboard._index";
import { SiteLayout } from "../components/SiteLayout";
import { hasActivePass, requireUser } from "../lib/auth.server";
import {
  deleteUserResume,
  listUserResumes,
  upsertUserResume,
} from "../lib/resumes.server";
import {
  SAMPLE_RESUME,
  type CoverLetterData,
  type ResumeData,
  type ResumeTemplateId,
} from "../lib/resume-schema";
import { generateCoverLetterPdfBytes } from "../lib/resume-pdf";
import { buildPageMeta } from "../lib/seo";

export function meta({}: Route.MetaArgs) {
  return buildPageMeta({
    title: "My Resumes & Cover Letters — FirmCV",
    description: "Manage cloud-saved resume versions, shareable web-resume links, and matching cover letters.",
    path: "/dashboard",
    noIndex: true,
  });
}

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireUser(request, env.DB);
  const resumes = await listUserResumes(env.DB, user.id);
  const passActive = hasActivePass(user);

  return {
    userEmail: user.email,
    passActive,
    passExpiresAt: user.pass_expires_at,
    resumes,
  };
}

export async function action({ request }: Route.ActionArgs) {
  const user = await requireUser(request, env.DB);
  const formData = await request.formData();
  const intent = String(formData.get("intent") ?? "");
  const passActive = hasActivePass(user);

  if (intent === "delete") {
    const id = String(formData.get("id") ?? "");
    if (id) {
      await deleteUserResume(env.DB, id, user.id);
    }
    return { ok: true, message: "Deleted saved resume." };
  }

  if (intent === "save_draft") {
    const existing = await listUserResumes(env.DB, user.id);
    if (!passActive && existing.length >= 1) {
      return {
        ok: false,
        message:
          "Free accounts include 1 cloud save. Unlock unlimited role-tailored versions & public web-resume links with a $12 one-time 30-Day Pass.",
      };
    }

    const title = String(formData.get("title") ?? "").trim() || "My Resume";
    const templateId = (String(formData.get("template_id") ?? "classic") ||
      "classic") as ResumeTemplateId;
    const rawJson = String(formData.get("resume_json") ?? "");
    const wantPublic = formData.get("is_public") === "on";

    let parsed: ResumeData = SAMPLE_RESUME;
    try {
      parsed = JSON.parse(rawJson) as ResumeData;
    } catch {
      return { ok: false, message: "Invalid resume payload." };
    }

    await upsertUserResume({
      db: env.DB,
      userId: user.id,
      title,
      templateId: passActive ? templateId : "classic",
      data: parsed,
      isPublic: passActive ? wantPublic : false,
    });

    return { ok: true, message: `Saved "${title}" to your cloud dashboard.` };
  }

  return { ok: false, message: "Unknown action." };
}

export default function DashboardPage({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const [saveTitle, setSaveTitle] = useState("Tailored Resume v1");
  const [draftJson, setDraftJson] = useState<string>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("firmcv_local_draft_v1");
        if (raw) {
          const parsed = JSON.parse(raw) as { data?: ResumeData };
          if (parsed.data) return JSON.stringify(parsed.data);
        }
      } catch {
        // fallback below
      }
    }
    return JSON.stringify(SAMPLE_RESUME);
  });

  const [letter, setLetter] = useState<CoverLetterData>({
    recipientName: "Hiring Manager",
    companyName: "",
    roleTitle: "",
    openingHook: "",
    bodyParagraph: "",
    closingNote: "",
  });
  const [letterStatus, setLetterStatus] = useState<string | null>(null);

  const handleDownloadCoverLetter = async () => {
    if (!loaderData.passActive) {
      setLetterStatus("Unlock matching Cover Letter PDFs with the $12 one-time Job Search Pass.");
      return;
    }
    let resumeObj: ResumeData = SAMPLE_RESUME;
    try {
      resumeObj = JSON.parse(draftJson) as ResumeData;
    } catch {
      // use sample
    }
    const bytes = await generateCoverLetterPdfBytes(resumeObj, letter);
    const blob = new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(letter.companyName || "cover-letter").toLowerCase().replace(/[^a-z0-9]+/g, "-")}-cover-letter.pdf`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    setLetterStatus("Downloaded matching ATS Cover Letter PDF.");
  };

  return (
    <SiteLayout userEmail={loaderData.userEmail}>
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-950">
              My Resumes &amp; Job Search Hub
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Signed in as <strong>{loaderData.userEmail}</strong> ·{" "}
              {loaderData.passActive ? (
                <span className="font-semibold text-emerald-700">
                  Job Search Pass Active (expires{" "}
                  {loaderData.passExpiresAt?.slice(0, 10)} — will not auto-renew)
                </span>
              ) : (
                <span className="text-slate-600">
                  Free Tier (1 cloud save) ·{" "}
                  <Link
                    to="/pricing"
                    className="font-semibold text-indigo-700 hover:underline"
                  >
                    Unlock $12 One-Time Pass →
                  </Link>
                </span>
              )}
            </p>
          </div>
          <Form method="post" action="/logout">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </Form>
        </div>

        {actionData?.message && (
          <div
            className={`rounded-xl border px-4 py-3 text-sm font-medium ${
              actionData.ok
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-amber-200 bg-amber-50 text-amber-950"
            }`}
          >
            {actionData.message}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Cloud Resumes */}
          <div className="lg:col-span-7 space-y-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <CloudUpload className="h-4 w-4 text-indigo-600" />
                Save Your Current Browser Draft to Cloud
              </h2>
              <Form
                method="post"
                className="space-y-3"
                onSubmit={() => {
                  try {
                    const raw = localStorage.getItem("firmcv_local_draft_v1");
                    if (raw) {
                      const parsed = JSON.parse(raw) as { data?: ResumeData };
                      if (parsed.data) setDraftJson(JSON.stringify(parsed.data));
                    }
                  } catch {
                    // ignore
                  }
                }}
              >
                <input type="hidden" name="intent" value="save_draft" />
                <input type="hidden" name="resume_json" value={draftJson} />
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    name="title"
                    value={saveTitle}
                    onChange={(e) => setSaveTitle(e.target.value)}
                    placeholder="e.g. Senior PM - Fintech"
                    className="flex-1 min-w-[200px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-indigo-700 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-800"
                  >
                    Save Version
                  </button>
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    name="is_public"
                    disabled={!loaderData.passActive}
                    className="rounded border-slate-300"
                  />
                  Publish clean shareable web-resume link (<code>/r/...</code>)
                  {!loaderData.passActive && (
                    <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                      <Crown className="h-3 w-3" /> $12 Pass
                    </span>
                  )}
                </label>
              </Form>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-slate-900">
                Saved Resume Versions ({loaderData.resumes.length})
              </h2>
              {loaderData.resumes.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No cloud versions saved yet. Build your resume on the{" "}
                  <Link to="/" className="font-semibold text-indigo-700 hover:underline">
                    Free Builder
                  </Link>{" "}
                  and click &ldquo;Save Version&rdquo; above.
                </p>
              ) : (
                <div className="space-y-3">
                  {loaderData.resumes.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                    >
                      <div>
                        <p className="font-bold text-slate-900 flex items-center gap-2">
                          <FileText className="h-4 w-4 text-indigo-600" />
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Updated {item.updated_at.slice(0, 10)} ·{" "}
                          {item.is_public ? (
                            <span className="text-emerald-700 font-medium">
                              Public link active ({item.view_count} views)
                            </span>
                          ) : (
                            "Private cloud backup"
                          )}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {item.is_public === 1 && (
                          <Link
                            to={`/r/${item.slug}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            View Link
                          </Link>
                        )}
                        <Form method="post">
                          <input type="hidden" name="intent" value="delete" />
                          <input type="hidden" name="id" value={item.id} />
                          <button
                            type="submit"
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:text-rose-600"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </Form>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Matching Cover Letter Builder */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  Matching Cover Letter PDF
                </h2>
                {!loaderData.passActive && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                    <Crown className="h-3 w-3" /> $12 Pass
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600">
                Exports an ATS-clean Cover Letter PDF using your exact resume
                header styling—zero uploads.
              </p>

              <div className="space-y-2.5">
                <input
                  type="text"
                  placeholder="Hiring Manager Name (or Hiring Team)"
                  value={letter.recipientName}
                  onChange={(e) =>
                    setLetter({ ...letter, recipientName: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Company Name"
                    value={letter.companyName}
                    onChange={(e) =>
                      setLetter({ ...letter, companyName: e.target.value })
                    }
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Target Role Title"
                    value={letter.roleTitle}
                    onChange={(e) =>
                      setLetter({ ...letter, roleTitle: e.target.value })
                    }
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <textarea
                  rows={3}
                  placeholder="Opening hook (why this company & role)"
                  value={letter.openingHook}
                  onChange={(e) =>
                    setLetter({ ...letter, openingHook: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
                <textarea
                  rows={4}
                  placeholder="Core impact paragraph (your strongest relevant results)"
                  value={letter.bodyParagraph}
                  onChange={(e) =>
                    setLetter({ ...letter, bodyParagraph: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <button
                type="button"
                onClick={() => void handleDownloadCoverLetter()}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
              >
                <Download className="h-4 w-4" />
                Download Cover Letter PDF
              </button>

              {letterStatus && (
                <p className="text-xs font-medium text-indigo-800 flex items-center gap-1.5">
                  <Eye className="h-3.5 w-3.5" />
                  {letterStatus}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
