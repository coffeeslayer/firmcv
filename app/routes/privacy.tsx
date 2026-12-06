import { env } from "cloudflare:workers";
import type { Route } from "./+types/privacy";
import { SiteLayout } from "../components/SiteLayout";
import { getSessionUser } from "../lib/auth.server";
import { buildPageMeta } from "../lib/seo";

export function meta({}: Route.MetaArgs) {
  return buildPageMeta({
    title: "Privacy Policy — FirmCV",
    description:
      "How FirmCV protects your privacy: 100% browser-local ATS Builder & Keyword Checker, zero IP tracking on shared resumes, and minimal cloud storage.",
    path: "/privacy",
  });
}

export async function loader({ request }: Route.LoaderArgs) {
  const user = await getSessionUser(request, env.DB);
  return { userEmail: user?.email ?? null };
}

export default function PrivacyPage({ loaderData }: Route.ComponentProps) {
  return (
    <SiteLayout userEmail={loaderData.userEmail}>
      <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-8">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Privacy Policy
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
          <section>
            <h2 className="text-lg font-bold text-slate-900">
              1. Information We Collect
            </h2>
            <ul className="mt-3 list-disc pl-5 space-y-2">
              <li>
                <strong>Free ATS Builder &amp; Keyword Checker (Zero Upload):</strong>{" "}
                Your resume drafts, exported PDFs, JSON backups, and job
                description keyword checks run 100% locally inside your web
                browser. Zero resume content is sent to FirmCV servers unless
                you explicitly sign in and click &ldquo;Save Version&rdquo;.
              </li>
              <li>
                <strong>Optional Account &amp; Cloud Resumes:</strong> If you
                sign in, we store your email address, SHA-256 hashes of
                magic-link/session tokens, your Job Search Pass expiration date,
                and any resume versions you choose to save.
              </li>
              <li>
                <strong>Public Web-Resume Views:</strong> Shared `/r/:slug`
                pages increment a simple aggregate integer counter. We do not
                store visitor IP addresses or third-party ad cookies.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold text-slate-900">
              2. Subprocessors
            </h2>
            <ul className="mt-3 list-disc pl-5 space-y-2">
              <li>
                <strong>Cloudflare (Hosting &amp; D1 Database):</strong> Hosts
                the application and stores optional cloud-saved resumes.
              </li>
              <li>
                <strong>Resend (Transactional Email):</strong> Delivers
                single-use passwordless magic-link sign-in emails.
              </li>
              <li>
                <strong>Stripe (Payment Processing &amp; Billing):</strong>{" "}
                Processes one-time Job Search Pass payments securely. FirmCV
                never sees or stores your payment card details.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold text-slate-900">
              3. Data Export &amp; Deletion
            </h2>
            <p className="mt-2">
              You can export your local resume as JSON or delete saved cloud
              resumes directly from your dashboard at any time. For complete
              account deletion, email{" "}
              <a
                href="mailto:support@firmcv.com"
                className="font-semibold text-indigo-700 hover:underline"
              >
                support@firmcv.com
              </a>
              .
            </p>
          </section>
        </div>
      </article>
    </SiteLayout>
  );
}
