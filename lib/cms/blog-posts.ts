import { cache } from "react";
import { unstable_rethrow } from "next/navigation";

import { getVisiblePosts, type Post } from "@/app/(site)/lib/posts";

import { cachedPublishedPosts, cachedPublishedPostsForSlug } from "./cached";
import {
  blogDetailMetadata,
  isFuturePublishDate,
  mergeBlogPosts,
  postFromCms,
  slugFromLookup,
  type BlogPostRecord,
} from "./blog-match";
import { cmsIsConfigured } from "./env";
import { serveFallbackWithoutCaching } from "./keep-last-good";
import { pickPublishedPost } from "./queries";

function visiblePayloadPosts(docs: readonly BlogPostRecord[]): Post[] {
  const posts: Post[] = [];
  for (const doc of docs) {
    if (isFuturePublishDate(doc.publishedOn)) continue;
    const post = postFromCms(doc);
    if (post) posts.push(post);
  }
  return posts;
}

function hardcodedOnlyPosts(): Post[] {
  return mergeBlogPosts(getVisiblePosts(), []);
}

export const loadMergedBlogPosts = cache(async (): Promise<Post[]> => {
  if (!cmsIsConfigured()) return hardcodedOnlyPosts();
  try {
    const docs = await cachedPublishedPosts();
    return mergeBlogPosts(getVisiblePosts(), visiblePayloadPosts(docs));
  } catch (error) {
    unstable_rethrow(error);
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[cms] blog list fallback: ${message}`);
    return serveFallbackWithoutCaching(hardcodedOnlyPosts());
  }
});

export type LoadedBlogPost = { post: Post; doc: BlogPostRecord };

export const loadBlogPost = cache(async (rawSlug: string): Promise<LoadedBlogPost | "hardcoded" | null> => {
  const slug = slugFromLookup(rawSlug);

  if (cmsIsConfigured()) {
    try {
      const docs = await cachedPublishedPostsForSlug(rawSlug);
      const doc = pickPublishedPost(docs, rawSlug);
      if (doc && !isFuturePublishDate(doc.publishedOn)) {
        const post = postFromCms(doc);
        if (post) return { post, doc };
      }
    } catch (error) {
      unstable_rethrow(error);
      // A designed post can still render. An unknown slug must throw so a
      // database blip never caches a 404 for a CMS-only article.
      if (slug && getVisiblePosts().some((post) => post.slug === slug)) {
        const message = error instanceof Error ? error.message : String(error);
        console.error(`[cms] blog post fallback: ${message}`);
        return serveFallbackWithoutCaching("hardcoded" as const);
      }
      throw error;
    }
  }

  if (!slug) return null;
  if (getVisiblePosts().some((post) => post.slug === slug)) return "hardcoded";
  return null;
});

export async function metadataForBlogPost(rawSlug: string) {
  const loaded = await loadBlogPost(rawSlug);
  if (!loaded || loaded === "hardcoded") return null;
  return blogDetailMetadata(loaded.post, loaded.doc);
}
