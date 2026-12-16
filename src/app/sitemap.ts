import type { MetadataRoute } from "next";
import { projects, SITE, LANGS } from "@/lib/content";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const alt = (path: string) => ({ languages: Object.fromEntries(LANGS.map((l) => [l, `${SITE}/${l}${path}`])) });
  return [
    ...LANGS.map((l) => ({ url: `${SITE}/${l}/`, alternates: alt("/"), priority: 1 })),
    ...LANGS.flatMap((l) => projects.map((p) => ({ url: `${SITE}/${l}/work/${p.slug}/`, alternates: alt(`/work/${p.slug}/`), priority: 0.7 }))),
  ];
}
