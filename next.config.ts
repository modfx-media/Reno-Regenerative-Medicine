import { withPayload } from "@payloadcms/next/withPayload";
import type { NextConfig } from "next";
import path from "path";
import { fileURLToPath } from "url";

const dirname = path.dirname(fileURLToPath(import.meta.url));

type RemotePattern = {
  protocol?: "http" | "https";
  hostname: string;
  port?: string;
  pathname?: string;
  search?: string;
};

const FALLBACK_SITE_HOSTS = ["renoregen.com", "www.renoregen.com"];
// Confirmed from this repo's Vercel deployment statuses: the production
// project host, plus deployment/preview hosts scoped to the modfxmediateam team.
const VERCEL_PROJECT_HOST = "reno-regenerative-medicine.vercel.app";
const VERCEL_PREVIEW_HOST = "reno-regenerative-medicine-*-modfxmediateam.vercel.app";
const BLOB_HOST = "*.public.blob.vercel-storage.com";

function isLocalHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  return host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "[::1]";
}

function hostnameFromEnv(value: string | undefined): string | null {
  if (!value || !value.trim()) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    const hostname = url.hostname.toLowerCase().replace(/\.$/, "");
    if (!hostname || isLocalHostname(hostname)) return null;
    return hostname;
  } catch {
    return null;
  }
}

function apexAndWww(hostname: string): string[] {
  if (isLocalHostname(hostname)) return [];
  // Don't mint a www. twin for Vercel or Blob hosts. Those are added explicitly.
  if (
    hostname.endsWith(".vercel.app") ||
    hostname.endsWith(".vercel-storage.com") ||
    hostname.indexOf("*") !== -1
  ) {
    return [hostname];
  }
  const apex = hostname.indexOf("www.") === 0 ? hostname.slice(4) : hostname;
  if (!apex || apex.indexOf(".") === -1 || isLocalHostname(apex)) return [];
  return [apex, "www." + apex];
}

function patternHostname(pattern: RemotePattern | URL): string | null {
  try {
    if (pattern instanceof URL) {
      const hostname = pattern.hostname.toLowerCase().replace(/\.$/, "");
      return hostname || null;
    }
    if (!pattern.hostname) return null;
    return pattern.hostname.toLowerCase();
  } catch {
    return null;
  }
}

function payloadMediaRemotePatterns(
  existing: ReadonlyArray<RemotePattern | URL> = [],
): Array<RemotePattern | URL> {
  const patterns: Array<RemotePattern | URL> = [];
  const seen = new Set<string>();

  for (const pattern of existing) {
    const hostname = patternHostname(pattern);
    if (!hostname || seen.has(hostname)) continue;
    seen.add(hostname);
    patterns.push(pattern);
  }

  const hosts: string[] = FALLBACK_SITE_HOSTS.slice();
  const configured = [process.env.NEXT_PUBLIC_SERVER_URL, process.env.NEXT_PUBLIC_SITE_URL];
  for (let i = 0; i < configured.length; i++) {
    const hostname = hostnameFromEnv(configured[i]);
    if (!hostname) continue;
    const pair = apexAndWww(hostname);
    for (let j = 0; j < pair.length; j++) hosts.push(pair[j]);
  }
  hosts.push(BLOB_HOST, VERCEL_PROJECT_HOST, VERCEL_PREVIEW_HOST);

  for (let i = 0; i < hosts.length; i++) {
    const hostname = hosts[i];
    if (!hostname || seen.has(hostname.toLowerCase())) continue;
    seen.add(hostname.toLowerCase());
    patterns.push({
      protocol: "https",
      hostname,
      pathname: "/**",
    });
  }

  return patterns;
}

const nextConfig: NextConfig = {
  trailingSlash: true,
  images: {
    // default allow-list is only [75] — add higher values used by next/image `quality` props.
    qualities: [75, 90, 95],
    remotePatterns: payloadMediaRemotePatterns(),
  },
  outputFileTracingExcludes: {
    "*": ["./public/images/**", "./public/**/*.mp4", "./public/**/*.webm"],
  },
  outputFileTracingIncludes: {
    "/admin": [
      "./node_modules/@img/sharp-linux-x64/**/*",
      "./node_modules/@img/sharp-libvips-linux-x64/**/*",
    ],
    "/admin/**/*": [
      "./node_modules/@img/sharp-linux-x64/**/*",
      "./node_modules/@img/sharp-libvips-linux-x64/**/*",
    ],
    "/api/**/*": [
      "./node_modules/@img/sharp-linux-x64/**/*",
      "./node_modules/@img/sharp-libvips-linux-x64/**/*",
    ],
  },
  serverExternalPackages: [
    "pg",
    "@payloadcms/db-vercel-postgres",
    "@neondatabase/serverless",
    "@vercel/postgres",
  ],
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      ".cjs": [".cts", ".cjs"],
      ".js": [".ts", ".tsx", ".js", ".jsx"],
      ".mjs": [".mts", ".mjs"],
    };
    return webpackConfig;
  },
  turbopack: {
    root: path.resolve(dirname),
  },
  async redirects() {
    return [
      // --- Appointments page removed: legacy /appointments/ → /contact/ ---
      { source: "/appointments", destination: "/contact/", permanent: true },
      { source: "/appointments/", destination: "/contact/", permanent: true },

      // --- Patient reviews legacy URLs ---
      { source: "/patient-reviews", destination: "/reviews/", permanent: true },
      { source: "/patient-reviews/", destination: "/reviews/", permanent: true },

      // --- Contact route: legacy /contact-us/ from Vercel redesign → live /contact/ ---
      { source: "/contact-us", destination: "/contact/", permanent: true },
      { source: "/contact-us/", destination: "/contact/", permanent: true },

      // --- Service detail pages: old /services/<slug>/ → root-level /<slug>/ ---
      // Knee Decompression intentionally stays under /services/knee-decompression/.
      { source: "/services/joint-injections", destination: "/joint-injections/", permanent: true },
      { source: "/services/joint-injections/", destination: "/joint-injections/", permanent: true },
      { source: "/services/trigger-point-injections", destination: "/trigger-point-injections/", permanent: true },
      { source: "/services/trigger-point-injections/", destination: "/trigger-point-injections/", permanent: true },
      { source: "/services/therapeutic-exercise", destination: "/physical-therapy/", permanent: true },
      { source: "/services/therapeutic-exercise/", destination: "/physical-therapy/", permanent: true },
      { source: "/services/nutritional-ivs", destination: "/nutritional-ivs/", permanent: true },
      { source: "/services/nutritional-ivs/", destination: "/nutritional-ivs/", permanent: true },
      { source: "/services/spinal-decompression", destination: "/spinal-decompression/", permanent: true },
      { source: "/services/spinal-decompression/", destination: "/spinal-decompression/", permanent: true },
      { source: "/services/bioidentical-hormones", destination: "/bioidentical-hormone-optimization-therapy/", permanent: true },
      { source: "/services/bioidentical-hormones/", destination: "/bioidentical-hormone-optimization-therapy/", permanent: true },
      { source: "/services/gainswave", destination: "/ed-shockwave-therapy/", permanent: true },
      { source: "/services/gainswave/", destination: "/ed-shockwave-therapy/", permanent: true },
      { source: "/gainswave", destination: "/ed-shockwave-therapy/", permanent: true },
      { source: "/gainswave/", destination: "/ed-shockwave-therapy/", permanent: true },
      { source: "/services/chiropractic-care", destination: "/chiropractic-care/", permanent: true },
      { source: "/services/chiropractic-care/", destination: "/chiropractic-care/", permanent: true },
      { source: "/services/massage-therapy", destination: "/massage-therapy/", permanent: true },
      { source: "/services/massage-therapy/", destination: "/massage-therapy/", permanent: true },

      // --- Blog post slug aliases (old WP slugs → new shortened slugs) ---
      {
        source: "/everyday-habits-that-quietly-worsen-knee-pain-in-reno/",
        destination: "/habits-that-quietly-worsen-knee-pain/",
        permanent: true,
      },
      {
        source: "/backpackers-guide-to-sciatica-treatment-options-in-reno/",
        destination: "/backpackers-guide-sciatica-treatment-options/",
        permanent: true,
      },
      {
        source: "/life-after-whiplash-when-to-seek-integrative-pain-care/",
        destination: "/life-after-whiplash-when-seek-care/",
        permanent: true,
      },
      {
        source: "/understanding-regenerative-medicine-for-chronic-back-pain/",
        destination: "/regenerative-medicine-for-chronic-back-pain/",
        permanent: true,
      },
      {
        source: "/warning-signs-your-back-pain-needs-spinal-decompression/",
        destination: "/signs-back-pain-needs-spinal-decompression/",
        permanent: true,
      },
      {
        source: "/is-regenerative-medicine-right-for-your-knee-pain/",
        destination: "/is-regenerative-medicine-right-for-knee-pain/",
        permanent: true,
      },
    ];
  },
};

export default withPayload(nextConfig, { devBundleServerPackages: false });
