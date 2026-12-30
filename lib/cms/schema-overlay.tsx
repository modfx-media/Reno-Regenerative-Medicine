import type { ReactNode } from "react";
import { unstable_rethrow } from "next/navigation";

import JsonLd from "@/app/(site)/components/JsonLd";

import { serveFallbackWithoutCaching } from "./keep-last-good";
import { loadCmsDoc } from "./live-doc";
import { cmsSchemaJsonLd } from "./mergeDesigned";

/** JSON-LD for schema fields that are set on the published document at `pathname`. */
export async function cmsSchemaForPath(pathname: string): Promise<Record<string, unknown> | null> {
  if (
    pathname.startsWith("/api") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/_next") ||
    pathname.includes("__hidden")
  ) {
    return null;
  }
  try {
    const doc = await loadCmsDoc(pathname);
    if (!doc) return null;
    return cmsSchemaJsonLd(pathname, doc as unknown as Record<string, unknown>);
  } catch (error) {
    unstable_rethrow(error);
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[cms] schema fallback: ${message}`);
    return serveFallbackWithoutCaching(null);
  }
}

export async function CmsSchemaJsonLd({ path }: { path: string }) {
  const schema = await cmsSchemaForPath(path);
  return schema ? <JsonLd schema={schema} /> : null;
}

/**
 * Renders a designed page with its CMS schema overlay. The schema is read
 * from the page's own path, so the root layout never needs the request URL.
 */
export function withCmsSchema<P extends object>(
  path: string,
  Page: (props: P) => ReactNode | Promise<ReactNode>,
) {
  return function WithCmsSchema(props: P) {
    return (
      <>
        <CmsSchemaJsonLd path={path} />
        <Page {...props} />
      </>
    );
  };
}
