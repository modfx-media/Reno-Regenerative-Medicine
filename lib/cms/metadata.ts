import type { Metadata } from "next";
import { unstable_rethrow } from "next/navigation";

import { serveFallbackWithoutCaching } from "./keep-last-good";
import { loadCmsDoc } from "./live-doc";
import { mergeCmsMetadata } from "./mergeDesigned";
import { normalizePath } from "./paths";

export { mergeCmsMetadata } from "./mergeDesigned";

/**
 * Overlay SEO fields an editor actually set. With no published document,
 * the hardcoded metadata object is returned unchanged. Document title and
 * excerpt are never used as meta. A CMS outage keeps the designed metadata
 * for this request only and does not cache it.
 */
export async function withCmsMetadata(path: string, fallback: Metadata): Promise<Metadata> {
  const normalized = normalizePath(path);
  if (!normalized) return fallback;

  try {
    const doc = await loadCmsDoc(normalized);
    if (!doc) return fallback;
    return mergeCmsMetadata(fallback, doc as unknown as Record<string, unknown>, normalized);
  } catch (error) {
    unstable_rethrow(error);
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[cms] metadata fallback: ${message}`);
    return serveFallbackWithoutCaching(fallback);
  }
}
