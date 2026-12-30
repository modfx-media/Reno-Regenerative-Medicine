import { cachedPathCandidates } from "./cached";
import { docHasRealContent } from "./mergeDesigned";
import { findDraftDocumentForPath, pickDocumentForPath, type CmsDoc } from "./queries";
import { cmsRead, withCMS } from "./safe";

/** Published document for a path. Draft preview is served by `/next/draft/`, never from here. */
export async function loadCmsDoc(pathname: string): Promise<CmsDoc | null> {
  const candidates = await cmsRead(() => cachedPathCandidates(pathname), []);
  return pickDocumentForPath(candidates, pathname, { draft: false });
}

/** Latest draft for a path. Only the dynamic draft preview route may call this. */
export function loadDraftDocForPath(pathname: string): Promise<CmsDoc | null> {
  return withCMS((payload) => findDraftDocumentForPath(payload, pathname), null);
}

export function cmsOnlyDocIsRenderable(doc: CmsDoc | null): doc is CmsDoc {
  return Boolean(doc) && docHasRealContent(doc as unknown as Record<string, unknown>);
}
