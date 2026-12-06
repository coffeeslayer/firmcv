import { useState } from "react";
import { env } from "cloudflare:workers";
import { CheckCircle2, AlertTriangle, Sparkles, Lock } from "lucide-react";
import type { Route } from "./+types/checker";
import { SiteLayout } from "../components/SiteLayout";
import { getSessionUser } from "../lib/auth.server";
import { analyzeAtsMatch } from "../lib/ats-analyzer";
import {
  resumeToPlainText,
  SAMPLE_RESUME,
  type ResumeData,
} from "../lib/resume-schema";
import { buildPageMeta } from "../lib/seo";

const SAMPLE_JD = `Senior Product Manager (B2B SaaS)
We are looking for a data-driven Product Manager to own self-serve onboarding, activation, and Stripe billing workflows for our SMB SaaS platform.
Responsibilities:
- Lead cross-functional launches with Engineering, Design, and Sales.
- Improve 30-day activation, customer retention, and net dollar retention through A/B testing and SQL cohort analysis.
- Maintain clear product roadmap planning, stakeholder alignment, and Looker revenue dashboards.`;

export function meta({}: Route.MetaArgs) {
  return buildPageMeta({
    title: "Free ATS Resume Keyword Checker — FirmCV",
    description:
      "Check how well your resume matches any job description 100% locally in your browser. Spot missing ATS keywords with zero uploads and zero subscription traps.",
    path: "/checker",
  });
}

export async function loader({ request }: Route.LoaderArgs) {
  const user = await getSessionUser(request, env.DB);
  return { userEmail: user?.email ?? null };
}

export default function CheckerPage({ loaderData }: Route.ComponentProps) {
  const [resumeText, setResumeText] = useState(() =>
    resumeToPlainText(SAMPLE_RESUME),
  );
  const [jdText, setJdText] = useState(SAMPLE_JD);
  const [pulledNotice, setPulledNotice] = useState<string | null>(null);

  const result = analyzeAtsMatch(resumeText, jdText);

  const pullFromLocalStudio = () => {
    try {
      const saved = localStorage.getItem("firmcv_local_draft_v1");
      if (!saved) {
        setPulledNotice("No saved local Studio draft found yet—edit your resume on the Builder page first.");
        return;
      }
      const parsed = JSON.parse(saved) as { data?: ResumeData };
      if (parsed.data) {
        setResumeText(resumeToPlainText(parsed.data));
        setPulledNotice("Loaded your current Resume Studio draft cleanly.");
      }
    } catch {
      setPulledNotice("Could not read local browser storage.");
    }
  };

  const scoreTone =
    result.score >= 75
      ? "text-emerald-700 bg-emerald-50 border-emerald-200"
      : result.score >= 50
        ? "text-amber-800 bg-amber-50 border-amber-200"
        : "text-rose-800 bg-rose-50 border-rose-200";

  return (
    <SiteLayout userEmail={loaderData.userEmail}>
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-800">
            <Lock className="h-3.5 w-3.5" />
            100% Browser-Local · Zero Server Uploads
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950">
            ATS Keyword &amp; Job Match Checker
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600">
            Compare your resume against any job posting to uncover missing
            ATS terms, measure quantified impact, and tighten bullet verbs—without
            creating an account or uploading private career history.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                1. Your Resume Text
              </label>
              <button
                type="button"
                onClick={pullFromLocalStudio}
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-800 hover:bg-indigo-100"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Pull from Builder Draft
              </button>
            </div>
            {pulledNotice && (
              <p className="text-xs text-indigo-700 font-medium">{pulledNotice}</p>
            )}
            <textarea
              rows={11}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Paste your resume text here..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs leading-relaxed"
            />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
              2. Target Job Description
            </label>
            <textarea
              rows={11}
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              placeholder="Paste the job posting responsibilities & requirements here..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs leading-relaxed"
            />
          </div>
        </div>

        {/* Score & Keyword Breakdown */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className={`lg:col-span-4 rounded-2xl border p-6 ${scoreTone}`}>
            <p className="text-xs font-bold uppercase tracking-wider opacity-80">
              ATS Match Score
            </p>
            <p className="mt-2 text-5xl font-extrabold">{result.score}%</p>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-white/80 p-2.5">
                <span className="block text-lg font-bold text-slate-900">
                  {result.wordCount}
                </span>
                <span className="text-[11px] text-slate-500">Words</span>
              </div>
              <div className="rounded-xl bg-white/80 p-2.5">
                <span className="block text-lg font-bold text-slate-900">
                  {result.metricsCount}
                </span>
                <span className="text-[11px] text-slate-500">Metrics</span>
              </div>
              <div className="rounded-xl bg-white/80 p-2.5">
                <span className="block text-lg font-bold text-slate-900">
                  {result.actionVerbsCount}
                </span>
                <span className="text-[11px] text-slate-500">Action Verbs</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" />
                Matched Keywords ({result.matchedKeywords.length})
              </h2>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {result.matchedKeywords.length === 0 ? (
                  <span className="text-xs text-slate-400">None yet</span>
                ) : (
                  result.matchedKeywords.map((kw) => (
                    <span
                      key={kw}
                      className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-medium text-emerald-800"
                    >
                      {kw}
                    </span>
                  ))
                )}
              </div>
            </div>

            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4" />
                Missing Job Keywords ({result.missingKeywords.length})
              </h2>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {result.missingKeywords.length === 0 ? (
                  <span className="text-xs text-emerald-700 font-medium">
                    Great coverage — all top terms matched!
                  </span>
                ) : (
                  result.missingKeywords.map((kw) => (
                    <span
                      key={kw}
                      className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-medium text-amber-900"
                    >
                      {kw}
                    </span>
                  ))
                )}
              </div>
            </div>

            {result.recommendations.length > 0 && (
              <div className="border-t border-slate-100 pt-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Quick Improvements
                </h3>
                <ul className="mt-2 list-disc pl-5 space-y-1 text-xs text-slate-700">
                  {result.recommendations.map((rec, i) => (
                    <li key={i}>{rec}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
