import { unstable_rethrow } from "next/navigation";
import { getPayload, type Payload } from "payload";

import configPromise from "@payload-config";

import { cmsIsConfigured } from "./env";
import { serveFallbackWithoutCaching } from "./keep-last-good";

let payloadPromise: Promise<Payload> | null = null;
let failedUntil = 0;

function cmsConfigured(): boolean {
  return cmsIsConfigured();
}

async function getCachedPayload(): Promise<Payload> {
  if (!payloadPromise) {
    payloadPromise = getPayload({ config: configPromise }).catch((error) => {
      payloadPromise = null;
      throw error;
    });
  }
  return payloadPromise;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("cms timeout")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

/**
 * Run a Payload query and throw on failure. Use this inside `unstable_cache`
 * so an outage is never stored as an empty result.
 */
export async function cmsQuery<T>(fn: (payload: Payload) => Promise<T>): Promise<T> {
  if (!cmsConfigured()) throw new Error("cms not configured");
  if (Date.now() < failedUntil) throw new Error("cms unavailable");

  try {
    const payload = await withTimeout(getCachedPayload(), 2500);
    return await withTimeout(fn(payload), 2500);
  } catch (error) {
    failedUntil = Date.now() + 15_000;
    payloadPromise = null;
    throw error;
  }
}

/**
 * Resolve a CMS read for a designed public page. A down or slow database
 * returns `fallback` for this request only. The fallback is not stored in
 * the ISR cache, so a later successful regeneration can replace it and a
 * failed regeneration keeps the last good page.
 */
export async function cmsRead<T>(load: () => Promise<T>, fallback: T): Promise<T> {
  if (!cmsConfigured()) return fallback;
  try {
    return await load();
  } catch (error) {
    unstable_rethrow(error);
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[cms] public fallback: ${message}`);
    return serveFallbackWithoutCaching(fallback);
  }
}

export function withCMS<T>(fn: (payload: Payload) => Promise<T>, fallback: T): Promise<T> {
  return cmsRead(() => cmsQuery(fn), fallback);
}
