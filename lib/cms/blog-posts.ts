import { cache } from "react";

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
import { pickPublishedPost } from "./queries";
import { cmsRead } from "./safe";

function visiblePayloadPosts(docs: readonly BlogPostRecord[]): Post[] {
  const posts: Post[] = [];
  for (const doc of docs) {
    if (isFuturePublishDate(doc.publishedOn)) continue;
    const post = postFromCms(doc);
    if (post) posts.push(post);
  }
  return posts;
}

export const loadMergedBlogPosts = cache(async (): Promise<Post[]> => {
  const docs = await cmsRead(() => cachedPublishedPosts(), [] as BlogPostRecord[]);
  return mergeBlogPosts(getVisiblePosts(), visiblePayloadPosts(docs));
});

export type LoadedBlogPost = { post: Post; doc: BlogPostRecord };

export const loadBlogPost = cache(async (rawSlug: string): Promise<LoadedBlogPost | "hardcoded" | null> => {
  const docs = await cmsRead(() => cachedPublishedPostsForSlug(rawSlug), [] as BlogPostRecord[]);
  const doc = pickPublishedPost(docs, rawSlug);
  if (doc && !isFuturePublishDate(doc.publishedOn)) {
    const post = postFromCms(doc);
    if (post) return { post, doc };
  }

  const slug = slugFromLookup(rawSlug);
  if (!slug) return null;
  if (getVisiblePosts().some((post) => post.slug === slug)) return "hardcoded";
  return null;
});

export async function metadataForBlogPost(rawSlug: string) {
  const loaded = await loadBlogPost(rawSlug);
  if (!loaded || loaded === "hardcoded") return null;
  return blogDetailMetadata(loaded.post, loaded.doc);
}
