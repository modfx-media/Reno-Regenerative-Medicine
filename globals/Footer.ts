import type { GlobalConfig } from "payload";

import { authenticated } from "../collections/access";
import { revalidateGlobal } from "../collections/hooks";
import { globalDraftVersions } from "../collections/versions";

export const Footer: GlobalConfig = {
  slug: "footer",
  versions: globalDraftVersions,
  hooks: {
    afterChange: [revalidateGlobal],
  },
  access: {
    read: () => true,
    update: authenticated,
  },
  fields: [
    { name: "blurb", type: "textarea" },
    { name: "phone", type: "text" },
    { name: "address", type: "textarea" },
    { name: "facebookUrl", type: "text" },
    { name: "youtubeUrl", type: "text" },
  ],
};
