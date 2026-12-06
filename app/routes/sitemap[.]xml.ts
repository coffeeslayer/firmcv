import { RESUME_ALTERNATIVES } from "../lib/alternatives";

const SITE_ORIGIN = "https://firmcv.com";

export function loader() {
  const urls = [
    "/",
    "/checker",
    "/pricing",
    "/terms",
    "/privacy",
    ...RESUME_ALTERNATIVES.map((a) => `/alternatives/${a.slug}`),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (path) => `  <url>
    <loc>${SITE_ORIGIN}${path === "/" ? "" : path}</loc>
    <changefreq>weekly</changefreq>
  </url>`,
  )
  .join("\n")}
</urlset>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
