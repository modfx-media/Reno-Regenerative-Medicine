import type { MetadataRoute } from "next";
import { ALL_PAGES } from "./lib/pageMeta";
import { isHiddenBlogPath } from "./lib/posts";
import { getAllSlugs } from "./lib/pseo/combinations";
import { getRankedOnlyBlogSlugs } from "@/lib/ranked/posts";
import { cachedSitemapEntries } from "@/lib/cms/cached";
import { cmsIsConfigured } from "@/lib/cms/env";
import { isProductionBuild } from "@/lib/cms/keep-last-good";
import { publicSiteOrigin } from "@/lib/cms/site-origin";

const SITE = publicSiteOrigin();

export const revalidate = 3600;

function designedSitemap(now: Date): MetadataRoute.Sitemap {
  const corePages: MetadataRoute.Sitemap = ALL_PAGES.filter((p) => !isHiddenBlogPath(p.slug)).map((p) => ({
    url: `${SITE}${p.slug}`,
    lastModified: now,
    changeFrequency: p.changefreq ?? "monthly",
    priority: p.priority ?? 0.5,
  }));

  // Programmatic SEO combos (service × location), e.g. /spinal-decompression-sparks-nv/
  const pseoPages: MetadataRoute.Sitemap = getAllSlugs().map((slug) => ({
    url: `${SITE}/${slug}/`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  return [...corePages, ...pseoPages];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const designed = designedSitemap(now);

  try {
    const slugs = await getRankedOnlyBlogSlugs();
    const rankedPages: MetadataRoute.Sitemap = slugs.map((slug) => ({
      url: `${SITE}/blog/${slug}/`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    }));

    const published = cmsIsConfigured() ? await cachedSitemapEntries() : [];
    const seen = new Set<string>([
      ...designed.map((page) => page.url),
      ...rankedPages.map((page) => page.url),
    ]);
    const cmsPages: MetadataRoute.Sitemap = [];
    for (const doc of published) {
      if (isHiddenBlogPath(doc.path)) continue;
      const url = `${SITE}${doc.path}`;
      if (seen.has(url)) continue;
      seen.add(url);
      cmsPages.push({
        url,
        lastModified: doc.updatedAt ? new Date(doc.updatedAt) : now,
        changeFrequency: "weekly",
        priority: 0.6,
      });
    }

    return [...designed, ...rankedPages, ...cmsPages];
  } catch (err) {
    console.error("[sitemap] strict read failed", err);
    // A build with an unreachable database still needs a sitemap of designed URLs.
    // Runtime failures throw so Next keeps the previous sitemap.
    if (isProductionBuild()) return designed;
    throw err;
  }
}
