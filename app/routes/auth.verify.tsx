import { env } from "cloudflare:workers";
import { Link, redirect } from "react-router";
import type { Route } from "./+types/auth.verify";
import { SiteLayout } from "../components/SiteLayout";
import {
  consumeMagicLink,
  createSessionCookieHeader,
} from "../lib/auth.server";
import { buildPageMeta } from "../lib/seo";

export function meta({}: Route.MetaArgs) {
  return buildPageMeta({
    title: "Verifying Sign-In — FirmCV",
    description: "Verifying your FirmCV magic sign-in link.",
    path: "/auth/verify",
    noIndex: true,
  });
}

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const token = url.searchParams.get("token") ?? "";
  const result = await consumeMagicLink(env.DB, token);

  if (!result.ok) {
    return { error: result.error };
  }

  const cookieHeader = await createSessionCookieHeader(
    env.DB,
    result.user.id,
    request.url,
  );

  throw redirect(result.nextPath, {
    headers: {
      "Set-Cookie": cookieHeader,
    },
  });
}

export default function AuthVerifyPage({ loaderData }: Route.ComponentProps) {
  return (
    <SiteLayout>
      <section className="mx-auto max-w-md px-4 py-16 text-center">
        <div className="rounded-2xl border border-rose-200 bg-white p-7 shadow-xs">
          <h1 className="text-xl font-bold text-slate-900">Sign-in link invalid</h1>
          <p className="mt-2 text-sm text-slate-600">{loaderData.error}</p>
          <Link
            to="/login"
            className="mt-5 inline-block rounded-xl bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-800"
          >
            Request a fresh magic link
          </Link>
        </div>
      </section>
    </SiteLayout>
  );
}
