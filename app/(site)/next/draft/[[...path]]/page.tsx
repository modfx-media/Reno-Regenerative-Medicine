import type { Metadata } from "next";
import { draftMode } from "next/headers";
import { notFound, redirect } from "next/navigation";

import BlogArticleBody from "@/app/(site)/components/BlogArticleBody";
import BlogPostShell from "@/app/(site)/components/BlogPostShell";
import JsonLd from "@/app/(site)/components/JsonLd";
import { getRelatedPosts, isHiddenBlogPath } from "@/app/(site)/lib/posts";
import { getCombinationBySlug } from "@/app/(site)/lib/pseo/combinations";
import { postFromCms, type BlogPostRecord } from "@/lib/cms/blog-match";
import { designedPageLoader } from "@/lib/cms/designed-pages";
import { cmsOnlyDocIsRenderable, loadDraftDocForPath } from "@/lib/cms/live-doc";
import { cmsSchemaJsonLd, mergeCmsMetadata } from "@/lib/cms/mergeDesigned";
import { normalizePath } from "@/lib/cms/paths";
import type { CmsDoc } from "@/lib/cms/queries";
import { CmsDocumentView } from "@/lib/cms/render";

export const dynamic = "force-dynamic";

type Params = { path?: string[] };

function pathnameFrom(path: string[] | undefined): string {
  return normalizePath(`/${(path ?? []).join("/")}`) ?? "/";
}

async function draftMetadataFallback(pathname: string): Promise<Metadata> {
  const designed = designedPageLoader(pathname);
  if (designed) {
    const mod = await designed();
    if (mod.generateMetadata) return mod.generateMetadata();
    return {};
  }

  const segment = pathname.split("/").filter(Boolean);
  if (segment.length === 1 && getCombinationBySlug(segment[0])) {
    const pseo = await import("@/app/(site)/[pseo]/page");
    return pseo.generateMetadata({ params: Promise.resolve({ pseo: segment[0] }) });
  }

  return {};
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { path } = await params;
  const pathname = pathnameFrom(path);
  const draft = await draftMode();
  if (!draft.isEnabled) return { robots: { index: false, follow: false } };

  const doc = await loadDraftDocForPath(pathname);
  const fallback = await draftMetadataFallback(pathname);
  if (!doc) return { ...fallback, robots: { index: false, follow: false } };
  return {
    ...mergeCmsMetadata(fallback, doc as unknown as Record<string, unknown>, pathname),
    robots: { index: false, follow: false },
  };
}

function DraftSchema({ pathname, doc }: { pathname: string; doc: CmsDoc }) {
  const schema = cmsSchemaJsonLd(pathname, doc as unknown as Record<string, unknown>);
  return schema ? <JsonLd schema={schema} /> : null;
}

export default async function DraftPreviewPage({ params }: { params: Promise<Params> }) {
  const { path = [] } = await params;
  const pathname = pathnameFrom(path);
  if (isHiddenBlogPath(pathname)) notFound();

  const exitTo = `${pathname}?cms_draft=off`;
  const draft = await draftMode();
  if (!draft.isEnabled) redirect(exitTo);

  const doc = await loadDraftDocForPath(pathname);
  if (!doc) redirect(exitTo);

  if (doc.collection === "posts") {
    const post = postFromCms(doc as unknown as BlogPostRecord);
    if (!post) redirect(exitTo);
    return (
      <BlogPostShell post={post} summary={post.excerpt || undefined} relatedPosts={getRelatedPosts(post.slug)}>
        <BlogArticleBody content={doc.content} excerpt={post.excerpt} />
      </BlogPostShell>
    );
  }

  const designed = designedPageLoader(pathname);
  if (designed) {
    const mod = await designed();
    const Page = mod.default;
    return (
      <>
        <DraftSchema pathname={pathname} doc={doc} />
        <Page />
      </>
    );
  }

  const segment = pathname.split("/").filter(Boolean);
  if (segment.length === 1 && getCombinationBySlug(segment[0])) {
    const pseo = await import("@/app/(site)/[pseo]/page");
    const PseoPage = pseo.default;
    return (
      <>
        <DraftSchema pathname={pathname} doc={doc} />
        <PseoPage params={Promise.resolve({ pseo: segment[0] })} />
      </>
    );
  }

  if (!cmsOnlyDocIsRenderable(doc)) redirect(exitTo);
  return (
    <>
      <DraftSchema pathname={pathname} doc={doc} />
      <CmsDocumentView doc={doc} />
    </>
  );
}
