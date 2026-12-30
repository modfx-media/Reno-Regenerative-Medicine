import path from "path";
import { fileURLToPath } from "url";

import type { CollectionConfig } from "payload";

import { revalidateDeleted, revalidatePublished } from "./hooks";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

export const Media: CollectionConfig = {
  slug: "media",
  access: {
    read: () => true,
  },
  admin: {
    useAsTitle: "filename",
  },
  hooks: {
    afterChange: [revalidatePublished],
    afterDelete: [revalidateDeleted],
  },
  upload: {
    staticDir: path.resolve(dirname, "../media"),
    mimeTypes: ["image/*"],
  },
  fields: [
    {
      name: "alt",
      type: "text",
    },
  ],
};
