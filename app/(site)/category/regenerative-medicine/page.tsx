import { withCmsSchema } from "@/lib/cms/schema-overlay";

export const revalidate = 3600;

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PagePlaceholder from "../../components/PagePlaceholder";
import { getMeta } from "../../lib/pageMeta";
import { CLIENT_BLOGS_HIDDEN } from "../../lib/posts";
import { withCmsMetadata } from "@/lib/cms/metadata";

const meta = getMeta("/category/regenerative-medicine/")!;

export async function generateMetadata(): Promise<Metadata> {
  return withCmsMetadata('/category/regenerative-medicine/', {
  title: meta.title,
  description: meta.description,
  alternates: { canonical: `https://www.renoregen.com/category/regenerative-medicine/` },
});
}

function Page() {
  if (CLIENT_BLOGS_HIDDEN) notFound();
  return (
    <PagePlaceholder
      eyebrow="Reno Regenerative Medicine"
      title={"Regenerative Medicine"}
      intro={meta.description}
    />
  );
}

export default withCmsSchema("/category/regenerative-medicine/", Page);
