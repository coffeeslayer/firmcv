import { env } from "cloudflare:workers";
import { Form, Link, redirect, useNavigation } from "react-router";
import { Mail, ShieldCheck } from "lucide-react";
import type { Route } from "./+types/login";
import { SiteLayout } from "../components/SiteLayout";
import {
  createMagicLink,
  getSessionUser,
  sanitizeNextPath,
  sendMagicLinkEmail,
} from "../lib/auth.server";
import { buildPageMeta } from "../lib/seo";

export function meta({}: Route.MetaArgs) {
  return buildPageMeta({
    title: "Sign In — FirmCV",
    description: "Passwordless magic-link sign-in for your FirmCV cloud resumes and Job Search Pass.",
    path: "/login",
    noIndex: true,
  });
}

export async function loader({ request }: Route.LoaderArgs) {
  const user = await getSessionUser(request, env.DB);
  const url = new URL(request.url);
  const nextPath = sanitizeNextPath(url.searchParams.get("next"));
  if (user) {
    throw redirect(nextPath);
  }
  return { nextPath };
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const nextPath = sanitizeNextPath(String(formData.get("next") ?? "/dashboard"));

  if (!email || !email.includes("@") || email.length > 200) {
    return { ok: false as const, error: "Please enter a valid email address." };
  }

  const { rawToken } = await createMagicLink(env.DB, email, nextPath);
  const origin = new URL(request.url).origin;
  const magicUrl = `${origin}/auth/verify?token=${encodeURIComponent(rawToken)}`;

  const apiKey = (env as unknown as Record<string, string | undefined>).RESEND_API_KEY;
  if (apiKey) {
    const sent = await sendMagicLinkEmail({
      apiKey,
      fromEmail: env.EMAIL_FROM,
      toEmail: email,
      magicUrl,
      appName: env.APP_NAME,
    });
    if (!sent.ok) {
      return { ok: false as const, error: sent.error };
    }
    return { ok: true as const, email, devMagicUrl: null as string | null };
  }

  return { ok: true as const, email, devMagicUrl: magicUrl };
}

export default function LoginPage({ loaderData, actionData }: Route.ComponentProps) {
  const nav = useNavigation();
  const isSubmitting = nav.state === "submitting";

  return (
    <SiteLayout>
      <section className="mx-auto max-w-md px-4 py-16 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-xs">
          <div className="flex items-center gap-2 text-indigo-700">
            <ShieldCheck className="h-5 w-5" />
            <span className="text-xs font-bold uppercase tracking-wider">
              Passwordless Sign-In
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-950">
            Access your saved resumes
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            No passwords to forget. We&apos;ll email a single-use 15-minute
            sign-in link. (Free ATS Builder &amp; PDF export on the homepage never
            require sign-in.)
          </p>

          {actionData?.ok ? (
            <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950 space-y-3">
              <p className="font-semibold">
                Check your inbox for {actionData.email}
              </p>
              <p className="text-xs text-emerald-800">
                Click the magic link in your email to sign in.
              </p>
              {actionData.devMagicUrl && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                  <p className="font-bold">Local Dev Mode (RESEND_API_KEY not set)</p>
                  <a
                    href={actionData.devMagicUrl}
                    className="mt-1.5 inline-block rounded-lg bg-indigo-700 px-3 py-1.5 font-semibold text-white hover:bg-indigo-800"
                  >
                    1-Click Sign In →
                  </a>
                </div>
              )}
            </div>
          ) : (
            <Form method="post" className="mt-6 space-y-4">
              <input type="hidden" name="next" value={loaderData.nextPath} />
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    name="email"
                    required
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-slate-300 pl-9 pr-3.5 py-2 text-sm focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                  />
                </div>
              </div>

              {actionData && !actionData.ok && (
                <p className="text-xs font-medium text-rose-600">
                  {actionData.error}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-xl bg-indigo-700 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-800 disabled:opacity-50"
              >
                {isSubmitting ? "Sending magic link..." : "Send Sign-In Link"}
              </button>
            </Form>
          )}

          <p className="mt-5 text-center text-xs text-slate-500">
            Just need a PDF?{" "}
            <Link to="/" className="font-semibold text-indigo-700 hover:underline">
              Use the free builder with zero signup →
            </Link>
          </p>
        </div>
      </section>
    </SiteLayout>
  );
}
