import { env } from "cloudflare:workers";
import { Link } from "react-router";
import type { Route } from "./+types/alternatives.$slug";
import { SiteLayout } from "../components/SiteLayout";
import { getSessionUser } from "../lib/auth.server";
import { findResumeAlternative } from "../lib/alternatives";
import { buildPageMeta } from "../lib/seo";

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) {
    return buildPageMeta({
      title: "Alternative Not Found — FirmCV",
      description: "Resume builder comparison.",
      path: "/alternatives",
      noIndex: true,
    });
  }
  return buildPageMeta({
    title: `${loaderData.item.headline} | FirmCV`,
    description: loaderData.item.description,
    path: `/alternatives/${loaderData.item.slug}`,
  });
}

export async function loader({ request, params }: Route.LoaderArgs) {
  const item = findResumeAlternative(params.slug);
  if (!item) {
    throw new Response("Comparison not found", { status: 404 });
  }
  const user = await getSessionUser(request, env.DB);
  return { item, userEmail: user?.email ?? null };
}

export default function AlternativePage({ loaderData }: Route.ComponentProps) {
  const { item } = loaderData;
  return (
    <SiteLayout userEmail={loaderData.userEmail}>
      <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-700">
            Honest Resume Builder Comparison
          </p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-950">
            {item.headline}
          </h1>
          <p className="mt-3 text-base text-slate-600 leading-relaxed">
            {item.trapSummary}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-rose-800">
              {item.competitorName} Typical Cost
            </h2>
            <p className="mt-2 text-base font-bold text-rose-950">
              {item.competitorCost}
            </p>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-800">
              FirmCV Cost
            </h2>
            <p className="mt-2 text-base font-bold text-emerald-950">
              {item.firmcvCost}
            </p>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3.5 font-bold text-slate-700">Feature</th>
                <th className="px-5 py-3.5 font-bold text-slate-700">
                  {item.competitorName}
                </th>
                <th className="px-5 py-3.5 font-bold text-indigo-800">FirmCV</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {item.rows.map((row) => (
                <tr key={row.label}>
                  <td className="px-5 py-3.5 font-semibold text-slate-900">
                    {row.label}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">{row.competitor}</td>
                  <td className="px-5 py-3.5 font-medium text-emerald-800">
                    {row.firmcv}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            to="/"
            className="rounded-xl bg-indigo-700 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-800"
          >
            Build &amp; Download Free ATS PDF →
          </Link>
          <Link
            to="/checker"
            className="rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            Try Free ATS Keyword Checker
          </Link>
        </div>
      </article>
    </SiteLayout>
  );
}
