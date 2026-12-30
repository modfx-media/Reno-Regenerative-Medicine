import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  FieldHook,
  GlobalAfterChangeHook,
  TextField,
} from "payload";

import { normalizePath } from "@/lib/cms/paths";

export const emptyStringToNull: FieldHook = ({ value }) => {
  if (value === "") return null;
  return value;
};

type StatusDoc = {
  path?: unknown;
  _status?: unknown;
};

function publicPath(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  return normalizePath(value) ?? undefined;
}

/** Paths whose cached HTML must be dropped after a publish, unpublish, move, or delete. */
export function pathsToRevalidate(doc?: StatusDoc | null, previousDoc?: StatusDoc | null): string[] {
  const path = publicPath(doc?.path);
  const prev = publicPath(previousDoc?.path);
  const paths: string[] = [];
  if (doc?._status === "published" && path) paths.push(path);
  if (
    previousDoc?._status === "published" &&
    prev &&
    (prev !== path || doc?._status !== "published")
  ) {
    paths.push(prev);
  }
  return paths;
}

export function pathToRevalidateOnDelete(doc?: StatusDoc | null): string[] {
  const path = publicPath(doc?.path);
  return path ? [path] : [];
}

async function attempt(run: () => void) {
  try {
    run();
  } catch {
    // Payload CLI, scripts, and tests have no Next.js static generation store.
  }
}

async function loadNextCache() {
  try {
    return await import("next/cache");
  } catch {
    return null;
  }
}

async function revalidateCms(collectionSlug: string, paths: string[]) {
  const nextCache = await loadNextCache();
  if (!nextCache) return;
  attempt(() => nextCache.revalidateTag("cms", "max"));
  attempt(() => nextCache.revalidateTag(collectionSlug, "max"));
  for (const path of paths) attempt(() => nextCache.revalidatePath(path));
}

export const revalidatePublished: CollectionAfterChangeHook = async ({ doc, previousDoc, collection, context }) => {
  if (context?.disableRevalidate) return doc;
  await revalidateCms(collection.slug, pathsToRevalidate(doc, previousDoc));
  return doc;
};

export const revalidateDeleted: CollectionAfterDeleteHook = async ({ doc, collection, context }) => {
  if (context?.disableRevalidate) return doc;
  await revalidateCms(collection.slug, pathToRevalidateOnDelete(doc));
  return doc;
};

export const revalidateGlobal: GlobalAfterChangeHook = async ({ doc, context }) => {
  if (context?.disableRevalidate) return doc;
  const nextCache = await loadNextCache();
  if (!nextCache) return doc;
  attempt(() => nextCache.revalidateTag("cms", "max"));
  attempt(() => nextCache.revalidatePath("/", "layout"));
  return doc;
};

/** Unique text that stores null instead of "" so Postgres allows many blanks. */
export function optionalUniqueText(name: string, label?: string): TextField {
  return {
    name,
    type: "text",
    label,
    unique: true,
    index: true,
    required: false,
    hooks: {
      beforeValidate: [emptyStringToNull],
    },
  };
}
