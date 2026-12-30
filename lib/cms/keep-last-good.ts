import { connection } from "next/server";

/**
 * Intended short revalidate for a production build that had to prerender
 * designed fallbacks because the database or an external API was unreachable.
 * This app uses `export const revalidate = 3600` rather than Cache Components,
 * so a fallback build cannot switch that window to 60s. Hourly ISR and the
 * existing on-demand CMS/Ranked hooks refresh those pages after deploy.
 */
export const FALLBACK_REVALIDATE_SECONDS = 60;

export function isProductionBuild(): boolean {
  return process.env.NEXT_PHASE === "phase-production-build";
}

/**
 * Return a designed fallback without writing that HTML into the ISR cache.
 * `next build` skips `connection()` so an unreachable database still produces
 * a site. Runtime callers must await this so the fallback render stays
 * request-only; ISR regeneration that hits this path does not replace the
 * last good cached page.
 */
export async function serveFallbackWithoutCaching<T>(
  fallback: T,
  connect: () => Promise<void> = connection,
): Promise<T> {
  if (isProductionBuild()) return fallback;
  await connect();
  return fallback;
}
