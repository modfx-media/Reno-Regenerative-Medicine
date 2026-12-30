import type { Metadata } from "next";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const require = createRequire(import.meta.url);
const { resolveTitle } = require("next/dist/lib/metadata/resolvers/resolve-title.js") as {
  resolveTitle: (
    title: unknown,
    template: string | null,
  ) => { absolute?: string };
};

/** Same template the site layout applies to string titles in child routes. */
function layoutTitleTemplate(): string {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
  const layout = readFileSync(path.join(root, "app/(site)/layout.tsx"), "utf8");
  const match = layout.match(/template:\s*"([^"]+)"/);
  assert.ok(match, "site layout is missing title.template");
  return match[1];
}

/** Document title Next emits for a page title under the site layout template. */
function renderedDocumentTitle(title: unknown): string {
  return resolveTitle(title, layoutTitleTemplate()).absolute ?? "";
}

/** Open Graph and Twitter titles are not run through the document title template. */
function renderedSocialTitle(title: unknown): string {
  return resolveTitle(title, null).absolute ?? "";
}

import { pathToRevalidateOnDelete, pathsToRevalidate } from "../../collections/hooks";
import {
  cmsDocIsPublic,
  cmsSchemaJsonLd,
  docHasRealContent,
  mergeCmsMetadata,
  pickRoutedNode,
  selectRoutedBody,
} from "./mergeDesigned";

const HOME = {
  title: {
    absolute: "Integrative Medicine Clinic in Reno, NV | Reno Regenerative Medicine",
  },
  description:
    "Looking for an integrative medicine center? Reno Regenerative Medicine helps with knee, back, and joint pain, helping your body heal naturally. Call today!",
  alternates: { canonical: "https://www.renoregen.com/" },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large" as const,
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    title: "Integrative Medicine Clinic in Reno, NV | Reno Regenerative Medicine",
    description:
      "Looking for an integrative medicine center? Reno Regenerative Medicine helps with knee, back, and joint pain, helping your body heal naturally. Call today!",
    url: "https://www.renoregen.com/",
  },
  twitter: {
    card: "summary_large_image" as const,
    title: "Integrative Medicine Clinic in Reno, NV | Reno Regenerative Medicine",
    description:
      "Looking for an integrative medicine center? Reno Regenerative Medicine helps with knee, back, and joint pain, helping your body heal naturally. Call today!",
  },
};

const CONTACT = {
  title: "Contact Us | Pain Management Clinic in Reno, NV",
  description:
    "Find relief at Reno Regenerative. Explore our Contact Us page to learn how our Reno pain management clinic can help you. Call now!",
  alternates: { canonical: "https://www.renoregen.com/contact/" },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large" as const,
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    title: "Contact Us | Pain Management Clinic in Reno, NV",
    description:
      "Find relief at Reno Regenerative. Explore our Contact Us page to learn how our Reno pain management clinic can help you. Call now!",
    url: "https://www.renoregen.com/contact/",
    images: [{ url: "https://www.renoregen.com/images/og.jpg", width: 1200, height: 630, alt: "Clinic" }],
  },
  twitter: {
    card: "summary_large_image" as const,
    title: "Contact Us | Pain Management Clinic in Reno, NV",
    description:
      "Find relief at Reno Regenerative. Explore our Contact Us page to learn how our Reno pain management clinic can help you. Call now!",
  },
};

const LOCATION = {
  title: {
    absolute: "Knee Pain Treatment Near Sparks, NV | Reno Regenerative Medicine",
  },
  description: "Non-surgical knee pain treatment for patients from Sparks, NV.",
  alternates: { canonical: "https://www.renoregen.com/knee-pain-sparks-nv/" },
  robots: { index: true, follow: true },
  openGraph: {
    title: "Knee Pain Treatment Near Sparks, NV | Reno Regenerative Medicine",
    description: "Non-surgical knee pain treatment for patients from Sparks, NV.",
    url: "https://www.renoregen.com/knee-pain-sparks-nv/",
  },
  twitter: {
    card: "summary_large_image" as const,
    title: "Knee Pain Treatment Near Sparks, NV | Reno Regenerative Medicine",
    description: "Non-surgical knee pain treatment for patients from Sparks, NV.",
  },
};

const BLOG = {
  title: "Knee Pain After Hiking",
  description: "What to do when knees hurt after a Reno trail.",
  alternates: { canonical: "https://www.renoregen.com/blog/knee-pain-after-hiking/" },
  openGraph: {
    title: "Knee Pain After Hiking",
    description: "What to do when knees hurt after a Reno trail.",
    url: "https://www.renoregen.com/blog/knee-pain-after-hiking/",
    type: "article" as const,
  },
};

const emptyLexical = {
  root: {
    type: "root",
    children: [{ type: "paragraph", children: [{ type: "text", text: "   " }] }],
  },
};

const realLexical = {
  root: {
    type: "root",
    children: [{ type: "paragraph", children: [{ type: "text", text: "A full section of care." }] }],
  },
};

function pageDoc(input: {
  meta?: Record<string, unknown>;
  content?: unknown;
  excerpt?: string;
}): Record<string, unknown> {
  return {
    title: "Contact",
    path: "/contact/",
    _status: "published",
    excerpt: input.excerpt ?? "Imported excerpt that must not become the meta description.",
    meta: input.meta ?? {},
    content: input.content === undefined ? emptyLexical : input.content,
  };
}

function ogDescription(meta: ReturnType<typeof mergeCmsMetadata>): string | undefined {
  const og = meta.openGraph;
  if (!og || Array.isArray(og)) return undefined;
  return og.description;
}

function ogTitle(meta: ReturnType<typeof mergeCmsMetadata>): unknown {
  const og = meta.openGraph;
  if (!og || Array.isArray(og)) return undefined;
  return og.title;
}

function twitterTitle(meta: ReturnType<typeof mergeCmsMetadata>): unknown {
  const twitter = meta.twitter;
  if (!twitter || typeof twitter !== "object") return undefined;
  return twitter.title;
}

test("published doc with empty or thin content still renders the designed component", () => {
  const empty = pageDoc({ content: emptyLexical });
  const thin = pageDoc({ content: null, excerpt: "Only an excerpt." });
  assert.equal(docHasRealContent(empty), false);
  assert.equal(docHasRealContent(thin), false);
  assert.equal(selectRoutedBody({ hasDesignedPage: true, doc: empty }), "designed");
  assert.equal(selectRoutedBody({ hasDesignedPage: true, doc: thin }), "designed");
  assert.equal(selectRoutedBody({ hasDesignedPage: true, doc: pageDoc({ content: realLexical }) }), "designed");

  const html = renderToStaticMarkup(
    pickRoutedNode(
      selectRoutedBody({ hasDesignedPage: true, doc: thin }),
      createElement("article", { id: "designed-contact" }, "Contact the Reno clinic"),
      createElement("article", { id: "generic" }, "Imported excerpt"),
    ),
  );
  assert.match(html, /id="designed-contact"/);
  assert.match(html, /Contact the Reno clinic/);
  assert.doesNotMatch(html, /id="generic"/);
  assert.doesNotMatch(html, /Imported excerpt/);
});

test("publishing a doc with empty meta leaves the hardcoded head unchanged", () => {
  const doc = pageDoc({
    meta: { title: "  ", description: "", noIndex: false, noFollow: false },
    content: [],
  });
  doc.title = "Document title must not become the title tag";
  doc.excerpt = "Excerpt must not become the meta description.";
  assert.equal(mergeCmsMetadata(HOME, doc, "/"), HOME);
  assert.equal(mergeCmsMetadata(CONTACT, doc, "/contact/"), CONTACT);
  assert.equal(mergeCmsMetadata(LOCATION, doc, "/knee-pain-sparks-nv/"), LOCATION);
  assert.equal(mergeCmsMetadata(BLOG, doc, "/blog/knee-pain-after-hiking/"), BLOG);
  assert.equal(mergeCmsMetadata(CONTACT, null, "/contact/"), CONTACT);
  assert.equal(mergeCmsMetadata(BLOG, undefined, "/blog/knee-pain-after-hiking/"), BLOG);
  assert.equal(layoutTitleTemplate(), "%s | Reno Regenerative Medicine");
  assert.equal(
    renderedDocumentTitle(CONTACT.title),
    "Contact Us | Pain Management Clinic in Reno, NV | Reno Regenerative Medicine",
  );
  assert.equal(
    renderedDocumentTitle(BLOG.title),
    "Knee Pain After Hiking | Reno Regenerative Medicine",
  );
  assert.equal(
    renderedDocumentTitle(HOME.title),
    "Integrative Medicine Clinic in Reno, NV | Reno Regenerative Medicine",
  );
  assert.equal(
    renderedDocumentTitle(LOCATION.title),
    "Knee Pain Treatment Near Sparks, NV | Reno Regenerative Medicine",
  );
});

test("a meta description edit changes only the description tags", () => {
  const doc = pageDoc({
    meta: { description: "Published meta description" },
  });
  const meta = mergeCmsMetadata(CONTACT, doc, "/contact/");
  assert.equal(meta.description, "Published meta description");
  assert.equal(ogDescription(meta), "Published meta description");
  const twitter = meta.twitter;
  assert.ok(twitter && typeof twitter === "object" && !Array.isArray(twitter));
  if (twitter && typeof twitter === "object") {
    assert.equal(twitter.description, "Published meta description");
    assert.equal(twitter.title, CONTACT.twitter.title);
  }
  assert.equal(meta.title, CONTACT.title);
  assert.equal(ogTitle(meta), CONTACT.openGraph.title);
  assert.deepEqual(meta.robots, CONTACT.robots);
  assert.deepEqual(meta.alternates, CONTACT.alternates);
  assert.deepEqual(meta.openGraph && "images" in meta.openGraph ? meta.openGraph.images : null, CONTACT.openGraph.images);
  assert.equal(cmsSchemaJsonLd("/contact/", doc), null);

  const homeWithoutTwitter = { ...HOME, twitter: undefined };
  const homeMeta = mergeCmsMetadata(homeWithoutTwitter, doc, "/");
  assert.equal(homeMeta.description, "Published meta description");
  assert.equal(homeMeta.twitter, undefined);
  assert.deepEqual(homeMeta.title, HOME.title);
  assert.deepEqual(homeMeta.robots, HOME.robots);
});

test("title, canonical, image, and robots overlay only the fields that are set", () => {
  const titled = mergeCmsMetadata(CONTACT, pageDoc({ meta: { title: "New contact title" } }), "/contact/");
  assert.deepEqual(titled.title, { absolute: "New contact title" });
  assert.equal(renderedDocumentTitle(titled.title), "New contact title");
  assert.equal(ogTitle(titled), "New contact title");
  assert.equal(twitterTitle(titled), "New contact title");
  assert.equal(titled.description, CONTACT.description);

  const absolute = mergeCmsMetadata(
    HOME,
    pageDoc({ meta: { title: "Integrative clinic in Reno" } }),
    "/",
  );
  assert.deepEqual(absolute.title, { absolute: "Integrative clinic in Reno" });
  assert.equal(renderedDocumentTitle(absolute.title), "Integrative clinic in Reno");
  assert.equal(ogTitle(absolute), "Integrative clinic in Reno");
  assert.equal(twitterTitle(absolute), "Integrative clinic in Reno");

  const suffixed = mergeCmsMetadata(
    CONTACT,
    pageDoc({ meta: { title: "Already suffixed | Reno Regenerative Medicine" } }),
    "/contact/",
  );
  assert.deepEqual(suffixed.title, { absolute: "Already suffixed | Reno Regenerative Medicine" });
  assert.equal(
    renderedDocumentTitle(suffixed.title),
    "Already suffixed | Reno Regenerative Medicine",
  );

  const canonical = mergeCmsMetadata(
    CONTACT,
    pageDoc({ meta: { canonicalUrl: "https://reno-regenerative-medicine.vercel.app/contact/" } }),
    "/contact/",
  );
  assert.equal(
    canonical.alternates && "canonical" in canonical.alternates ? canonical.alternates.canonical : undefined,
    "https://www.renoregen.com/contact/",
  );
  assert.equal(canonical.title, CONTACT.title);

  const robots = mergeCmsMetadata(CONTACT, pageDoc({ meta: { noIndex: true } }), "/contact/").robots;
  assert.ok(robots && typeof robots === "object");
  if (robots && typeof robots === "object") {
    assert.equal(robots.index, false);
    assert.equal(robots.follow, true);
    assert.ok(robots.googleBot && typeof robots.googleBot === "object");
    if (robots.googleBot && typeof robots.googleBot === "object") {
      assert.equal(robots.googleBot.index, false);
      assert.equal(robots.googleBot.follow, true);
      assert.equal(robots.googleBot["max-image-preview"], "large");
      assert.equal(robots.googleBot["max-snippet"], -1);
      assert.equal(robots.googleBot["max-video-preview"], -1);
    }
  }

  const image = mergeCmsMetadata(
    CONTACT,
    pageDoc({ meta: { image: { url: "https://cdn.example.com/contact.jpg", alt: "Front desk" } } }),
    "/contact/",
  );
  const images = image.openGraph && !Array.isArray(image.openGraph) ? image.openGraph.images : undefined;
  assert.deepEqual(images, [
    {
      url: "https://cdn.example.com/contact.jpg",
      width: 1200,
      height: 630,
      alt: "Front desk",
    },
  ]);
  assert.equal(image.title, CONTACT.title);
  assert.equal(image.description, CONTACT.description);
});

test("a published CMS title and description render verbatim on every routed page type", () => {
  const cmsTitle = "Our Story | Drug-Free Pain Relief in Reno";
  const cmsDescription = `Published meta description ${"detail ".repeat(40)}`.trim();
  assert.ok(cmsTitle.length > 40);
  assert.ok(cmsDescription.length > 160);
  assert.equal(cmsDescription.endsWith("detail"), true);

  const cases: { name: string; fallback: Metadata; path: string }[] = [
    { name: "home", fallback: HOME, path: "/" },
    { name: "page", fallback: CONTACT, path: "/contact/" },
    { name: "location", fallback: LOCATION, path: "/knee-pain-sparks-nv/" },
    { name: "blog", fallback: BLOG, path: "/blog/knee-pain-after-hiking/" },
  ];

  for (const item of cases) {
    const titled = mergeCmsMetadata(
      item.fallback,
      pageDoc({ meta: { title: `  ${cmsTitle}  ` } }),
      item.path,
    );
    assert.deepEqual(titled.title, { absolute: cmsTitle }, item.name);
    assert.equal(renderedDocumentTitle(titled.title), cmsTitle, item.name);
    assert.equal(ogTitle(titled), cmsTitle, item.name);
    assert.equal(renderedSocialTitle(ogTitle(titled)), cmsTitle, item.name);
    assert.equal(titled.description, item.fallback.description, item.name);
    const fallbackOg = item.fallback.openGraph;
    assert.ok(fallbackOg && !Array.isArray(fallbackOg), item.name);
    assert.equal(
      ogDescription(titled),
      fallbackOg && !Array.isArray(fallbackOg) ? fallbackOg.description : undefined,
      item.name,
    );
    if (item.fallback.twitter) {
      assert.equal(twitterTitle(titled), cmsTitle, item.name);
    } else {
      assert.equal(titled.twitter, undefined, item.name);
    }
    assert.deepEqual(titled.alternates, item.fallback.alternates, item.name);
    assert.deepEqual(titled.robots, item.fallback.robots, item.name);

    const described = mergeCmsMetadata(
      item.fallback,
      pageDoc({ meta: { description: `  ${cmsDescription}  ` } }),
      item.path,
    );
    assert.equal(described.title, item.fallback.title, item.name);
    assert.equal(renderedDocumentTitle(described.title), renderedDocumentTitle(item.fallback.title), item.name);
    assert.equal(described.description, cmsDescription, item.name);
    assert.equal(ogDescription(described), cmsDescription, item.name);
    if (item.fallback.twitter) {
      const twitter = described.twitter;
      assert.ok(twitter && typeof twitter === "object");
      if (twitter && typeof twitter === "object") {
        assert.equal(twitter.description, cmsDescription, item.name);
        assert.equal(twitter.title, item.fallback.twitter.title, item.name);
      }
    }

    const both = mergeCmsMetadata(
      item.fallback,
      pageDoc({ meta: { title: cmsTitle, description: cmsDescription } }),
      item.path,
    );
    assert.equal(renderedDocumentTitle(both.title), cmsTitle, item.name);
    assert.equal(both.description, cmsDescription, item.name);
    assert.equal(ogTitle(both), cmsTitle, item.name);
    assert.equal(ogDescription(both), cmsDescription, item.name);
  }

  const longTitle = `${"Regenerative ".repeat(12)}care in Reno`;
  const longOnly = mergeCmsMetadata(LOCATION, pageDoc({ meta: { title: longTitle } }), "/knee-pain-sparks-nv/");
  assert.equal(renderedDocumentTitle(longOnly.title), longTitle);
  assert.equal(longOnly.title && typeof longOnly.title === "object" && "absolute" in longOnly.title
    ? longOnly.title.absolute
    : "", longTitle);
});

test("JSON-LD is emitted only for schema fields that are set", () => {
  assert.equal(
    cmsSchemaJsonLd("/contact/", pageDoc({ meta: { description: "From the SEO tab", title: "SEO title" } })),
    null,
  );
  const overlay = cmsSchemaJsonLd("/contact/", {
    title: "Document title",
    excerpt: "Excerpt",
    meta: { schemaType: "ContactPage", breadcrumbLabel: "Contact", description: "From the SEO tab" },
  });
  assert.equal(overlay?.["@type"], "ContactPage");
  assert.equal(overlay?.alternateName, "Contact");
  assert.equal(overlay?.description, "From the SEO tab");
  assert.equal(overlay?.name, undefined);
  assert.equal(overlay?.url, "https://www.renoregen.com/contact/");
});

test("generic renderer is only for CMS-only pages with real body content", () => {
  const thin = pageDoc({});
  const real = pageDoc({ content: realLexical });
  assert.equal(selectRoutedBody({ hasDesignedPage: false, doc: thin }), "none");
  assert.equal(selectRoutedBody({ hasDesignedPage: false, doc: null }), "none");
  assert.equal(selectRoutedBody({ hasDesignedPage: false, doc: real }), "generic");

  const html = renderToStaticMarkup(
    pickRoutedNode(
      "generic",
      createElement("article", { id: "designed-contact" }, "designed"),
      createElement("article", { id: "generic" }, "A full section of care."),
    ),
  );
  assert.match(html, /id="generic"/);
  assert.doesNotMatch(html, /designed-contact/);
});

test("draft documents do not change the public head, and draft preview keeps the designed body", () => {
  const draft = pageDoc({ meta: { description: "Draft description" } });
  draft._status = "draft";
  assert.equal(cmsDocIsPublic(draft, false), false);
  assert.equal(cmsDocIsPublic({ _status: "published" }, false), true);
  assert.equal(cmsDocIsPublic(draft, true), true);
  assert.equal(selectRoutedBody({ hasDesignedPage: true, doc: draft }), "designed");
  const publishedHtml = renderToStaticMarkup(
    pickRoutedNode(
      "designed",
      createElement("section", null, "Contact the clinic"),
      createElement("h1", null, "Contact"),
    ),
  );
  const draftHtml = renderToStaticMarkup(
    pickRoutedNode(
      selectRoutedBody({ hasDesignedPage: true, doc: draft }),
      createElement("section", null, "Contact the clinic"),
      createElement("h1", null, "Contact"),
    ),
  );
  assert.equal(draftHtml, publishedHtml);
  assert.doesNotMatch(draftHtml, /<h1/);
});

test("the layout route never swaps a designed page for the generic article", () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
  const route = readFileSync(path.join(root, "lib/cms/route.tsx"), "utf8");
  const layout = readFileSync(path.join(root, "app/(site)/layout.tsx"), "utf8");
  assert.doesNotMatch(route, /CmsDocumentView/);
  assert.match(route, /return children/);
  assert.match(layout, /<CMSRoute>\{children\}<\/CMSRoute>/);

  const siteRoot = path.join(root, "app/(site)");
  const pages: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir)) {
      const full = path.join(dir, entry);
      if (statSync(full).isDirectory()) {
        walk(full);
        continue;
      }
      if (entry === "page.tsx") pages.push(full);
    }
  };
  walk(siteRoot);
  assert.ok(pages.length >= 90);

  for (const file of pages) {
    const source = readFileSync(file, "utf8");
    const rel = path.relative(siteRoot, file);
    // Draft preview is dynamic and renders the draft document itself. It is not a public designed page.
    if (rel.startsWith(`next${path.sep}draft${path.sep}`)) continue;
    if (rel === "[...path]/page.tsx") {
      assert.match(source, /CmsOnlyPage/);
      assert.match(source, /cmsOnlyMetadata/);
      continue;
    }
    assert.doesNotMatch(source, /CmsDocumentView/, `${rel} must not render the generic article directly`);
    if (rel === "[pseo]/page.tsx" || rel === "blog/[slug]/page.tsx") {
      assert.match(source, /CmsOnlyPage/);
    }
    if (rel !== "[pseo]/page.tsx") {
      assert.match(source, /withCmsMetadata/, `${rel} must merge CMS metadata`);
    }
  }
});

test("unpublishing or deleting a page revalidates the previously published path", () => {
  assert.deepEqual(
    pathsToRevalidate({ path: "/about/", _status: "draft" }, { path: "/about/", _status: "published" }),
    ["/about/"],
  );
  assert.deepEqual(
    pathsToRevalidate({ path: "/services/", _status: "published" }, { path: "/about", _status: "published" }),
    ["/services/", "/about/"],
  );
  assert.deepEqual(
    pathsToRevalidate(
      { path: "/blog/post/", _status: "published" },
      { path: "/blog/post/", _status: "published" },
    ),
    ["/blog/post/"],
  );
  assert.deepEqual(
    pathsToRevalidate({ path: "/about/", _status: "draft" }, { path: "/about/", _status: "draft" }),
    [],
  );
  assert.deepEqual(pathToRevalidateOnDelete({ path: "/contact", _status: "published" }), ["/contact/"]);
  assert.deepEqual(pathToRevalidateOnDelete({ path: "/contact/", _status: "draft" }), ["/contact/"]);
});
