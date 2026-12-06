import { env } from "cloudflare:workers";
import { Link } from "react-router";
import { CheckCircle2, ShieldCheck, ArrowRight } from "lucide-react";
import type { Route } from "./+types/home";
import { SiteLayout } from "../components/SiteLayout";
import { ResumeStudio } from "../components/ResumeStudio";
import { getSessionUser, hasActivePass } from "../lib/auth.server";
import { buildPageMeta } from "../lib/seo";

export function meta({}: Route.MetaArgs) {
  return buildPageMeta({
    title: "FirmCV — Free ATS Resume Builder (Zero Subscription Traps)",
    description:
      "Build and download a clean, selectable-text ATS PDF resume 100% free in your browser. Zero credit card, zero watermarks, zero $24.95/4-week traps.",
    path: "/",
  });
}

export async function loader({ request }: Route.LoaderArgs) {
  const user = await getSessionUser(request, env.DB);
  return {
    userEmail: user?.email ?? null,
    hasPass: hasActivePass(user),
  };
}

export default function HomePage({ loaderData }: Route.ComponentProps) {
  return (
    <SiteLayout userEmail={loaderData.userEmail}>
      <section className="mx-auto max-w-6xl px-4 pt-10 pb-8 sm:px-6">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800">
            <ShieldCheck className="h-3.5 w-3.5" />
            No $2.95 Trial → $24.95/4-Week Trap
          </span>
          <h1 className="mt-4 text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-950">
            Build an ATS-clean resume and download the PDF{" "}
            <span className="text-indigo-700">actually free.</span>
          </h1>
          <p className="mt-3 text-base sm:text-lg text-slate-600 leading-relaxed">
            Never spend an hour writing your resume only to get paywalled at the
            Download button. FirmCV generates real, selectable-text PDFs right
            inside your browser—zero signup, zero watermarks, 0 bytes uploaded.
          </p>

          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-xs sm:text-sm font-medium text-slate-700">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Real ATS-parseable vector PDF
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              1-click JSON data ownership
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Optional $12 one-time pass (never auto-renews)
            </span>
          </div>
        </div>

        <div className="mt-8">
          <ResumeStudio hasPass={loaderData.hasPass} />
        </div>

        {/* Bottom value strip */}
        <div className="mt-12 grid gap-4 sm:grid-cols-2">
          <Link
            to="/checker"
            className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-xs hover:border-indigo-300 transition-colors"
          >
            <h2 className="text-base font-bold text-slate-900 flex items-center justify-between">
              Free ATS Keyword &amp; Job Match Checker
              <ArrowRight className="h-4 w-4 text-indigo-600 group-hover:translate-x-0.5 transition-transform" />
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Paste any job description to see matched keywords, missing terms,
              and quantified-impact score—100% locally in your browser.
            </p>
          </Link>

          <Link
            to="/pricing"
            className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-xs hover:border-indigo-300 transition-colors"
          >
            <h2 className="text-base font-bold text-slate-900 flex items-center justify-between">
              Need Cloud Versions, Cover Letters &amp; Web Link?
              <ArrowRight className="h-4 w-4 text-indigo-600 group-hover:translate-x-0.5 transition-transform" />
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Grab a flat <strong>$12 30-Day Job Search Pass</strong>. Pay once,
              land your job, and never worry about canceling a subscription.
            </p>
          </Link>
        </div>
      </section>
    </SiteLayout>
  );
}
