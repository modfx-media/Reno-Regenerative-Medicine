import { unstable_cache } from "next/cache";

import { cmsQuery } from "./safe";
import {
  findPathCandidates,
  findPublishedPostsForSlug,
  listPublishedForSitemap,
  listPublishedPosts,
  type CollectionName,
} from "./queries";
import { slugFromLookup } from "./blog-match";

export const CMS_REVALIDATE_SECONDS = 3600;

/**
 * Public Payload reads. Every entry carries the `cms` tag, so one
 * `revalidateTag("cms")` from a Payload hook invalidates all of them.
 * Errors propagate so a failed read is never cached.
 */
function cachedCmsRead<A extends unknown[], R>(
  name: string,
  load: (...args: A) => Promise<R>,
  tags: CollectionName[] = [],
) {
  return unstable_cache(load, [name], {
    revalidate: CMS_REVALIDATE_SECONDS,
    tags: ["cms", ...tags],
  });
}

export const cachedPathCandidates = cachedCmsRead(
  "cms:path-candidates",
  (pathname: string) => cmsQuery((payload) => findPathCandidates(payload, pathname, { draft: false })),
  ["pages", "posts"],
);

export const cachedPublishedPosts = cachedCmsRead(
  "cms:published-posts",
  () => cmsQuery((payload) => listPublishedPosts(payload)),
  ["posts"],
);

export const cachedPublishedPostsForSlug = cachedCmsRead(
  "cms:published-posts-for-slug",
  (rawSlug: string) => {
    const slug = slugFromLookup(rawSlug);
    return cmsQuery((payload) => findPublishedPostsForSlug(payload, slug));
  },
  ["posts"],
);

export const cachedSitemapEntries = cachedCmsRead(
  "cms:sitemap-entries",
  () => cmsQuery((payload) => listPublishedForSitemap(payload)),
  ["pages", "posts"],
);
