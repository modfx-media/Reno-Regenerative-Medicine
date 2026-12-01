import { withPayload } from "@payloadcms/next/withPayload";
import type { NextConfig } from "next";
import path from "path";
import { fileURLToPath } from "url";

const dirname = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  trailingSlash: true,
  images: {
    // default allow-list is only [75] — add higher values used by next/image `quality` props.
    qualities: [75, 90, 95],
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
