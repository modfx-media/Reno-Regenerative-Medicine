import type { Metadata } from "next";

import { loadCmsDoc } from "./live-doc";
import { mergeCmsMetadata } from "./mergeDesigned";
import { normalizePath } from "./paths";

export { mergeCmsMetadata } from "./mergeDesigned";

/**
 * Overlay SEO fields an editor actually set. With no published document,
 * the hardcoded metadata object is returned unchanged. Document title and
 * excerpt are never used as meta.
 */
export async function withCmsMetadata(path: string, fallback: Metadata): Promise<Metadata> {
  const normalized = normalizePath(path);
  if (!normalized) return fallback;

  const doc = await loadCmsDoc(normalized);
  if (!doc) return fallback;
  return mergeCmsMetadata(fallback, doc as unknown as Record<string, unknown>, normalized);
}
