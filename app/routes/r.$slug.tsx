import { env } from "cloudflare:workers";
import { Download } from "lucide-react";
import type { Route } from "./+types/r.$slug";
import { SiteLayout } from "../components/SiteLayout";
import { ResumePreview } from "../components/ResumePreview";
import {
  findPublicResumeBySlug,
  incrementResumeView,
} from "../lib/resumes.server";
import { generateResumePdfBytes } from "../lib/resume-pdf";
import type { ResumeData } from "../lib/resume-schema";
import { buildPageMeta } from "../lib/seo";

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) {
    return buildPageMeta({
      title: "Resume Not Found — FirmCV",
      description: "This shared web resume is private or no longer available.",
      path: "/r",
      noIndex: true,
    });
  }
  return buildPageMeta({
    title: `${loaderData.resume.fullName || loaderData.title} — Resume`,
    description: loaderData.resume.headline || "Shared ATS-clean web resume hosted on FirmCV.",
    path: `/r/${loaderData.slug}`,
    noIndex: true,
  });
}

export async function loader({ params }: Route.LoaderArgs) {
  const slug = params.slug ?? "";
  const record = await findPublicResumeBySlug(env.DB, slug);
  if (!record) {
    throw new Response("Resume not found", { status: 404 });
  }

  // Increment privacy-friendly aggregate counter (zero IP storage)
  await incrementResumeView(env.DB, record.id);

  const resume = JSON.parse(record.resume_json) as ResumeData;
  return {
    slug: record.slug,
    title: record.title,
    template: record.template_id,
    resume,
  };
}

export default function PublicResumePage({ loaderData }: Route.ComponentProps) {
  const handleDownload = async () => {
    const bytes = await generateResumePdfBytes(
      loaderData.resume,
      loaderData.template,
    );
    const blob = new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${loaderData.slug}.pdf`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  return (
    <SiteLayout>
      <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              {loaderData.resume.fullName || loaderData.title}
            </h1>
            {loaderData.resume.headline && (
              <p className="text-xs text-slate-500">{loaderData.resume.headline}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => void handleDownload()}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-700 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-800"
          >
            <Download className="h-4 w-4" />
            Download ATS PDF
          </button>
        </div>

        <ResumePreview data={loaderData.resume} template={loaderData.template} />
      </section>
    </SiteLayout>
  );
}
