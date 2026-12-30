import type { Metadata } from "next";

import { CmsOnlyPage, cmsOnlyMetadata } from "@/lib/cms/cms-only";
import { normalizePath } from "@/lib/cms/paths";
import { CmsSchemaJsonLd } from "@/lib/cms/schema-overlay";

export const revalidate = 3600;
export const dynamicParams = true;

/** Empty list keeps CMS-only paths on-demand ISR instead of fully dynamic. */
export function generateStaticParams() {
  return [];
}

type Params = { path: string[] };

function pathnameFrom(path: string[]): string {
  return normalizePath(`/${path.join("/")}`) ?? "/";
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { path } = await params;
  return cmsOnlyMetadata(pathnameFrom(path));
}

export default async function Page({ params }: { params: Promise<Params> }) {
  const { path } = await params;
  const pathname = pathnameFrom(path);
  return (
    <>
      <CmsSchemaJsonLd path={pathname} />
      <CmsOnlyPage pathname={pathname} />
    </>
  );
}
