import { env } from "cloudflare:workers";
import { Link } from "react-router";
import { Check, ShieldCheck } from "lucide-react";
import type { Route } from "./+types/pricing";
import { SiteLayout } from "../components/SiteLayout";
import { getSessionUser, hasActivePass } from "../lib/auth.server";
import { buildStripeCheckoutUrl } from "../lib/billing.server";
import { buildPageMeta } from "../lib/seo";

export function meta({}: Route.MetaArgs) {
  return buildPageMeta({
    title: "Pricing — Zero Subscriptions, Never Auto-Renews | FirmCV",
    description:
      "Free forever ATS PDF resume builder. Optional $12 30-Day Job Search Pass or $29 1-Year Pass—one-time payments that explicitly never auto-renew.",
    path: "/pricing",
  });
}

export async function loader({ request }: Route.LoaderArgs) {
  const user = await getSessionUser(request, env.DB);
  return {
    userEmail: user?.email ?? null,
    passActive: hasActivePass(user),
    passExpiresAt: user?.pass_expires_at ?? null,
    pass30Url: buildStripeCheckoutUrl(env.STRIPE_PAYMENT_LINK_PASS_30_URL, user),
    pass365Url: buildStripeCheckoutUrl(env.STRIPE_PAYMENT_LINK_PASS_365_URL, user),
  };
}

export default function PricingPage({ loaderData }: Route.ComponentProps) {
  return (
    <SiteLayout userEmail={loaderData.userEmail}>
      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 space-y-12">
        <div className="text-center max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-800">
            <ShieldCheck className="h-3.5 w-3.5" />
            100% One-Time Payments · Literally Zero Subscriptions
          </span>
          <h1 className="mt-4 text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-950">
            Pay once when you&apos;re job hunting. Never get billed again.
          </h1>
          <p className="mt-3 text-base text-slate-600">
            Unlike Zety or Resume.io ($2.95 trial → $24.95 every 4 weeks),
            FirmCV does not even have recurring billing enabled. Passes expire
            cleanly on their own.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {/* Free */}
          <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-xs flex flex-col">
            <h2 className="text-lg font-bold text-slate-900">Free Forever</h2>
            <p className="mt-1 text-xs text-slate-500">No account or card needed</p>
            <p className="mt-5 text-4xl font-extrabold text-slate-950">$0</p>
            <ul className="mt-6 space-y-2.5 text-sm text-slate-700 flex-1">
              {[
                "Unlimited local ATS Resume Builder",
                "Real selectable-text PDF downloads",
                "Classic ATS & Modern Minimal templates",
                "Zero watermarks, zero uploads",
                "Free ATS Keyword Matcher tool",
                "JSON backup & import anytime",
              ].map((feat) => (
                <li key={feat} className="flex items-start gap-2">
                  <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
            <Link
              to="/"
              className="mt-7 block rounded-xl border border-slate-300 py-2.5 text-center text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              Open Free Builder
            </Link>
          </div>

          {/* 30-Day Pass */}
          <div className="rounded-2xl border-2 border-indigo-600 bg-white p-7 shadow-md flex flex-col relative">
            <span className="absolute -top-3 left-6 rounded-full bg-indigo-700 px-3 py-0.5 text-[11px] font-bold text-white">
              Most Popular · Never Auto-Renews
            </span>
            <h2 className="text-lg font-bold text-slate-900">
              30-Day Job Search Pass
            </h2>
            <p className="mt-1 text-xs text-slate-500">One-time charge via Stripe</p>
            <p className="mt-5 text-4xl font-extrabold text-slate-950">
              $12 <span className="text-sm font-medium text-slate-500">once</span>
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-slate-700 flex-1">
              {[
                "Everything in Free Forever",
                "Executive Slate & Compact Tech templates",
                "Unlimited cloud-saved role versions",
                "Shareable web-resume links (/r/your-name)",
                "Matching ATS Cover Letter PDF builder",
                "Zero auto-renewal — expires quietly",
              ].map((feat) => (
                <li key={feat} className="flex items-start gap-2">
                  <Check className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
            <a
              href={loaderData.pass30Url}
              className="mt-7 block rounded-xl bg-indigo-700 py-2.5 text-center text-sm font-semibold text-white hover:bg-indigo-800"
            >
              {loaderData.passActive ? "Extend Pass +30 Days ($12)" : "Buy 30-Day Pass ($12)"}
            </a>
          </div>

          {/* 1-Year Pass */}
          <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-xs flex flex-col">
            <h2 className="text-lg font-bold text-slate-900">1-Year Career Pass</h2>
            <p className="mt-1 text-xs text-slate-500">One-time charge · Never renews</p>
            <p className="mt-5 text-4xl font-extrabold text-slate-950">
              $29 <span className="text-sm font-medium text-slate-500">once</span>
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-slate-700 flex-1">
              {[
                "All 30-Day Job Search Pass features",
                "Full 365 days of hosted web-resume links",
                "Keep multiple tailored resumes synced all year",
                "Less than 1 month of Zety or Resume.io",
                "14-day no-questions-asked refund policy",
              ].map((feat) => (
                <li key={feat} className="flex items-start gap-2">
                  <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
            <a
              href={loaderData.pass365Url}
              className="mt-7 block rounded-xl bg-slate-900 py-2.5 text-center text-sm font-semibold text-white hover:bg-slate-800"
            >
              Buy 1-Year Pass ($29)
            </a>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
