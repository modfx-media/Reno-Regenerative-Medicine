import { cachedPathCandidates } from "./cached";
import { cmsIsConfigured } from "./env";
import { docHasRealContent } from "./mergeDesigned";
import { findDraftDocumentForPath, pickDocumentForPath, type CmsDoc } from "./queries";
import { withCMS } from "./safe";

/**
 * Published document for a path. Draft preview is served by `/next/draft/`,
 * never from here. A successful query with no matching row returns null.
 * A database error throws so CMS-only routes cannot cache a 404.
 */
export async function loadCmsDoc(pathname: string): Promise<CmsDoc | null> {
  if (!cmsIsConfigured()) return null;
  const candidates = await cachedPathCandidates(pathname);
  return pickDocumentForPath(candidates, pathname, { draft: false });
}

/** Latest draft for a path. Only the dynamic draft preview route may call this. */
export function loadDraftDocForPath(pathname: string): Promise<CmsDoc | null> {
  return withCMS((payload) => findDraftDocumentForPath(payload, pathname), null);
}

export function cmsOnlyDocIsRenderable(doc: CmsDoc | null): doc is CmsDoc {
  return Boolean(doc) && docHasRealContent(doc as unknown as Record<string, unknown>);
}
