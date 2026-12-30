import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import BlogArticleBody from "@/app/(site)/components/BlogArticleBody";
import BlogPostShell from "@/app/(site)/components/BlogPostShell";
import { getRelatedPosts } from "@/app/(site)/lib/posts";
import { loadBlogPost, metadataForBlogPost } from "@/lib/cms/blog-posts";
import { slugFromLookup } from "@/lib/cms/blog-match";
import { CmsOnlyPage } from "@/lib/cms/cms-only";
import { withCmsMetadata } from "@/lib/cms/metadata";
import { CmsSchemaJsonLd } from "@/lib/cms/schema-overlay";
import { localBlogHref } from "@/lib/ranked/local-posts";

export const revalidate = 3600;
export const dynamicParams = true;

type RouteParams = { slug: string };

/** Empty list keeps unknown slugs on-demand ISR instead of fully dynamic. */
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<RouteParams>;
}): Promise<Metadata> {
  const { slug } = await params;
  const metadata = await metadataForBlogPost(slug);
  if (metadata) return metadata;
  const clean = slugFromLookup(slug);
  return withCmsMetadata(`/blog/${clean}/`, {});
}

export default async function BlogPostPage({ params }: { params: Promise<RouteParams> }) {
  const { slug } = await params;
  const loaded = await loadBlogPost(slug);
  if (loaded === "hardcoded") {
    redirect(localBlogHref(slugFromLookup(slug)));
  }
  if (!loaded) {
    const clean = slugFromLookup(slug);
    if (!clean) notFound();
    return <CmsOnlyPage pathname={`/blog/${clean}/`} />;
  }

  return (
    <>
      <CmsSchemaJsonLd path={`/blog/${slugFromLookup(slug)}/`} />
      <BlogPostShell
        post={loaded.post}
        summary={loaded.post.excerpt || undefined}
        relatedPosts={getRelatedPosts(loaded.post.slug)}
      >
        <BlogArticleBody content={loaded.doc.content} excerpt={loaded.post.excerpt} />
      </BlogPostShell>
    </>
  );
}
