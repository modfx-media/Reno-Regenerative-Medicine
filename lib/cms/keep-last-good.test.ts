import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { cmsQuery } from "./safe";
import {
  FALLBACK_REVALIDATE_SECONDS,
  isProductionBuild,
  serveFallbackWithoutCaching,
} from "./keep-last-good";
import { fetchLiveGoogleReviews } from "../google-reviews";

test("cached CMS reads throw instead of returning an empty fallback", async () => {
  const previousSecret = process.env.PAYLOAD_SECRET;
  const previousUrl = process.env.DATABASE_URL;
  delete process.env.PAYLOAD_SECRET;
  delete process.env.DATABASE_URL;
  try {
    await assert.rejects(() => cmsQuery(async () => []), /cms not configured/);
  } finally {
    if (previousSecret === undefined) delete process.env.PAYLOAD_SECRET;
    else process.env.PAYLOAD_SECRET = previousSecret;
    if (previousUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = previousUrl;
  }
});

test("Places reads throw when credentials or the live count are missing", async () => {
  const previousPlaces = process.env.GOOGLE_PLACES_API_KEY;
  const previousGoogle = process.env.GOOGLE_API_KEY;
  delete process.env.GOOGLE_PLACES_API_KEY;
  delete process.env.GOOGLE_API_KEY;
  try {
    await assert.rejects(() => fetchLiveGoogleReviews(), /credentials are not configured/);
  } finally {
    if (previousPlaces === undefined) delete process.env.GOOGLE_PLACES_API_KEY;
    else process.env.GOOGLE_PLACES_API_KEY = previousPlaces;
    if (previousGoogle === undefined) delete process.env.GOOGLE_API_KEY;
    else process.env.GOOGLE_API_KEY = previousGoogle;
  }
});

test("the fallback path calls connection() outside of next build", async () => {
  const previousPhase = process.env.NEXT_PHASE;
  delete process.env.NEXT_PHASE;
  let connected = 0;
  try {
    assert.equal(isProductionBuild(), false);
    const value = await serveFallbackWithoutCaching("designed", async () => {
      connected += 1;
    });
    assert.equal(value, "designed");
    assert.equal(connected, 1);
  } finally {
    if (previousPhase === undefined) delete process.env.NEXT_PHASE;
    else process.env.NEXT_PHASE = previousPhase;
  }
});

test("next build returns the fallback without calling connection()", async () => {
  const previousPhase = process.env.NEXT_PHASE;
  process.env.NEXT_PHASE = "phase-production-build";
  let connected = 0;
  try {
    assert.equal(isProductionBuild(), true);
    const value = await serveFallbackWithoutCaching(["static"], async () => {
      connected += 1;
    });
    assert.deepEqual(value, ["static"]);
    assert.equal(connected, 0);
    assert.equal(FALLBACK_REVALIDATE_SECONDS, 60);
  } finally {
    if (previousPhase === undefined) delete process.env.NEXT_PHASE;
    else process.env.NEXT_PHASE = previousPhase;
  }
});

test("cached helpers throw and callers keep fallbacks off the ISR cache", () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
  const safe = readFileSync(path.join(root, "lib/cms/safe.ts"), "utf8");
  const reviews = readFileSync(path.join(root, "lib/google-reviews.ts"), "utf8");
  const sitemap = readFileSync(path.join(root, "app/(site)/sitemap.ts"), "utf8");
  const ranked = readFileSync(path.join(root, "lib/ranked/posts.ts"), "utf8");
  const liveDoc = readFileSync(path.join(root, "lib/cms/live-doc.ts"), "utf8");
  const blog = readFileSync(path.join(root, "lib/cms/blog-posts.ts"), "utf8");

  assert.match(safe, /serveFallbackWithoutCaching\(fallback\)/);
  assert.doesNotMatch(safe, /return fallback;\n  }\n}\n\nexport function withCMS/);

  assert.match(reviews, /AbortSignal\.timeout\(PLACES_TIMEOUT_MS\)/);
  assert.match(reviews, /throw new Error/);
  assert.match(reviews, /serveFallbackWithoutCaching\(fallbackPayload\(\)\)/);
  assert.doesNotMatch(reviews, /return fallbackPayload\(\);\n    }/);

  assert.match(sitemap, /cachedSitemapEntries\(\)/);
  assert.match(sitemap, /if \(isProductionBuild\(\)\) return designed/);
  assert.match(sitemap, /throw err/);
  assert.doesNotMatch(sitemap, /cmsRead/);

  assert.match(ranked, /throw err/);
  assert.doesNotMatch(ranked, /article HTML failed/);
  assert.match(ranked, /article HTML missing/);

  assert.match(liveDoc, /cachedPathCandidates\(pathname\)/);
  assert.doesNotMatch(liveDoc, /cmsRead\(\(\) => cachedPathCandidates/);

  assert.match(blog, /cachedPublishedPosts\(\)/);
  assert.match(blog, /serveFallbackWithoutCaching\(hardcodedOnlyPosts\(\)\)/);
  assert.match(blog, /throw error/);
});
