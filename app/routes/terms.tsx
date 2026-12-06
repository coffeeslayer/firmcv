import { env } from "cloudflare:workers";
import type { Route } from "./+types/terms";
import { SiteLayout } from "../components/SiteLayout";
import { getSessionUser } from "../lib/auth.server";
import { buildPageMeta } from "../lib/seo";

export function meta({}: Route.MetaArgs) {
  return buildPageMeta({
    title: "Terms of Service & Refund Policy — FirmCV",
    description:
      "FirmCV Terms of Service, written Never-Auto-Renews pledge, and 14-day refund policy.",
    path: "/terms",
  });
}

export async function loader({ request }: Route.LoaderArgs) {
  const user = await getSessionUser(request, env.DB);
  return { userEmail: user?.email ?? null };
}

export default function TermsPage({ loaderData }: Route.ComponentProps) {
  return (
    <SiteLayout userEmail={loaderData.userEmail}>
      <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-8">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Terms of Service &amp; Refund Policy
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Last updated: December 2026 · Contact:{" "}
            <a
              href="mailto:support@firmcv.com"
              className="font-medium text-indigo-700 hover:underline"
            >
              support@firmcv.com
            </a>
          </p>
        </div>

        <div className="space-y-6 text-sm leading-relaxed text-slate-700">
          <section className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-6">
            <h2 className="text-lg font-bold text-indigo-950">
              1. The Written Never-Auto-Renews Pledge
            </h2>
            <p className="mt-2 text-indigo-900">
              FirmCV does not sell auto-renewing subscriptions. Every Job Search
              Pass (30-Day or 1-Year) is a single one-time payment processed via
              Stripe that expires automatically at the end of its term. You will
              never be silently rebilled after landing a job.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-slate-900">
              2. 14-Day No-Questions-Asked Refund Policy
            </h2>
            <p className="mt-2">
              If you purchase a Job Search Pass and are unsatisfied for any
              reason, email{" "}
              <a
                href="mailto:support@firmcv.com"
                className="font-semibold text-indigo-700 hover:underline"
              >
                support@firmcv.com
              </a>{" "}
              within <strong>14 days</strong> of purchase for a full refund.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-slate-900">
              3. Content Ownership &amp; Acceptable Use
            </h2>
            <p className="mt-2">
              You retain 100% ownership of all resumes, cover letters, and JSON
              backups you create. You may not publish illegal, fraudulent, or
              malicious content via public `/r/:slug` links; we reserve the right
              to remove abusive public pages.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-slate-900">
              4. Service Availability &amp; Liability
            </h2>
            <p className="mt-2">
              FirmCV is provided &ldquo;as is&rdquo; without warranties of
              hiring outcomes or uninterrupted uptime. Always review exported
              PDFs before submitting job applications. To the maximum extent
              permitted by law, FirmCV&apos;s total liability is limited to the
              amount you paid to FirmCV in the preceding 12 months.
            </p>
          </section>
        </div>
      </article>
    </SiteLayout>
  );
}
