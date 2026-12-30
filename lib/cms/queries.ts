import type { Payload } from "payload";

import {
  isFuturePublishDate,
  pathLookupValues,
  preferredByPath,
  preferredPost,
  publicPostSitemapPath,
  slugFromLookup,
  type BlogPostRecord,
} from "./blog-match";
import { normalizePath } from "./paths";

export type CmsMeta = {
  title?: string | null;
  description?: string | null;
  canonicalUrl?: string | null;
  noIndex?: boolean | null;
  noFollow?: boolean | null;
  excludeFromSitemap?: boolean | null;
};

export type CmsDoc = {
  id: number | string;
  title?: string | null;
  excerpt?: string | null;
  path?: string | null;
  slug?: string | null;
  _status?: "draft" | "published" | null;
  heroImagePath?: string | null;
  content?: unknown;
  meta?: CmsMeta | null;
  updatedAt?: string;
  collection: "pages" | "posts";
};

export type CollectionName = CmsDoc["collection"];

export type PathCandidates = { collection: CollectionName; docs: Record<string, unknown>[] }[];

const COLLECTIONS: CollectionName[] = ["pages", "posts"];

/**
 * Rows whose path matches `pathname`, pages first. Public reads pass
 * `draft: false` and only receive published rows. Draft preview reads the
 * latest draft and must not be cached.
 */
export async function findPathCandidates(
  payload: Payload,
  pathname: string,
  opts: { draft: boolean },
): Promise<PathCandidates> {
  const paths = pathLookupValues(pathname);
  if (paths.length === 0) return [];

  const candidates: PathCandidates = [];
  for (const collection of COLLECTIONS) {
    const result = await payload.find({
      collection,
      depth: 1,
      draft: opts.draft,
      limit: 5,
      overrideAccess: opts.draft,
      pagination: false,
      where: opts.draft
        ? { path: { in: paths } }
        : { path: { in: paths }, _status: { equals: "published" } },
    });
    candidates.push({ collection, docs: result.docs as unknown as Record<string, unknown>[] });
  }
  return candidates;
}

/** Applies the publish-date and path-preference rules to rows from `findPathCandidates`. */
export function pickDocumentForPath(
  candidates: PathCandidates,
  pathname: string,
  opts: { draft: boolean },
): CmsDoc | null {
  for (const { collection, docs } of candidates) {
    const visible = docs.filter(
      (doc) =>
        opts.draft || collection !== "posts" || !isFuturePublishDate(doc.publishedOn as string | null | undefined),
    );
    const doc = preferredByPath(visible as { path?: string | null }[], pathname);
    if (!doc) continue;
    return { ...(doc as unknown as Omit<CmsDoc, "collection">), collection };
  }
  return null;
}

export async function listPublishedPosts(payload: Payload): Promise<BlogPostRecord[]> {
  const result = await payload.find({
    collection: "posts",
    depth: 1,
    draft: false,
    limit: 1000,
    overrideAccess: false,
    pagination: false,
    where: {
      _status: {
        equals: "published",
      },
    },
  });
  return result.docs as BlogPostRecord[];
}

/** Published rows that match a slug or a slug-shaped path. Date and preference rules apply at read time. */
export async function findPublishedPostsForSlug(payload: Payload, rawSlug: string): Promise<BlogPostRecord[]> {
  const slug = slugFromLookup(rawSlug);
  if (!slug) return [];

  const result = await payload.find({
    collection: "posts",
    depth: 1,
    draft: false,
    limit: 10,
    overrideAccess: false,
    pagination: false,
    where: {
      and: [
        { _status: { equals: "published" } },
        {
          or: [
            { slug: { equals: slug } },
            { slug: { equals: `${slug}/` } },
            { path: { equals: `/blog/${slug}/` } },
            { path: { equals: `/blog/${slug}` } },
            { path: { equals: `/${slug}/` } },
            { path: { equals: `/${slug}` } },
          ],
        },
      ],
    },
  });
  return result.docs as BlogPostRecord[];
}

export function pickPublishedPost(docs: readonly BlogPostRecord[], rawSlug: string): BlogPostRecord | null {
  const slug = slugFromLookup(rawSlug);
  if (!slug) return null;
  const visible = docs.filter((doc) => !isFuturePublishDate(doc.publishedOn));
  return preferredPost(visible, slug) ?? null;
}

export async function findDraftDocumentForPath(payload: Payload, pathname: string): Promise<CmsDoc | null> {
  const candidates = await findPathCandidates(payload, pathname, { draft: true });
  return pickDocumentForPath(candidates, pathname, { draft: true });
}

export async function listPublishedForSitemap(
  payload: Payload,
): Promise<{ path: string; updatedAt?: string }[]> {
  const urls: { path: string; updatedAt?: string }[] = [];

  for (const collection of COLLECTIONS) {
    const result = await payload.find({
      collection,
      depth: 0,
      draft: false,
      limit: 1000,
      overrideAccess: false,
      pagination: false,
      where: {
        _status: {
          equals: "published",
        },
      },
    });

    for (const doc of result.docs) {
      const record = doc as BlogPostRecord;
      if (collection === "posts") {
        const path = publicPostSitemapPath(record);
        if (!path) continue;
        urls.push({ path, updatedAt: record.updatedAt ?? undefined });
        continue;
      }
      if (!record.path) continue;
      if (record.meta?.noIndex || record.meta?.excludeFromSitemap) continue;
      const path = normalizePath(record.path);
      if (!path) continue;
      urls.push({ path, updatedAt: record.updatedAt ?? undefined });
    }
  }

  return urls;
}
