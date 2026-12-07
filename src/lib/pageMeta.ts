import type { Metadata } from "next";

const SITE = "https://blueport.studio";
export const OG_IMAGE = { url: "/og/og-default.png", width: 1200, height: 630, alt: "Blueport Studio – strony internetowe dla małych firm" };

/** Next replaces a page's `openGraph`/`twitter` instead of merging them with the layout's, so each page sets them whole. */
export function pageMeta({ path, title, description }: { path: string; title: string; description: string }): Metadata {
  const url = `${SITE}${path}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "website", locale: "pl_PL", siteName: "Blueport Studio", url, title, description, images: [OG_IMAGE] },
    twitter: { card: "summary_large_image", title, description, images: [OG_IMAGE.url] },
  };
}
