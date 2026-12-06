const SITE_ORIGIN = "https://firmcv.com";

export interface PageMetaInput {
  title: string;
  description: string;
  path: string;
  noIndex?: boolean;
}

export function buildPageMeta(input: PageMetaInput) {
  const canonicalPath = input.path.startsWith("/") ? input.path : `/${input.path}`;
  const canonicalUrl = `${SITE_ORIGIN}${canonicalPath === "/" ? "" : canonicalPath}`;

  const tags: Array<Record<string, string>> = [
    { title: input.title },
    { name: "description", content: input.description },
    { property: "og:type", content: "website" },
    { property: "og:site_name", content: "FirmCV" },
    { property: "og:url", content: canonicalUrl },
    { property: "og:title", content: input.title },
    { property: "og:description", content: input.description },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: input.title },
    { name: "twitter:description", content: input.description },
  ];

  if (input.noIndex) {
    tags.push({ name: "robots", content: "noindex, nofollow" });
  }

  return tags;
}
