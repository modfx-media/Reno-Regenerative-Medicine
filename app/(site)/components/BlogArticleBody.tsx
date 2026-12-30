import { RichText } from "@payloadcms/richtext-lexical/react";
import type { SerializedEditorState } from "@payloadcms/richtext-lexical/lexical";

export default function BlogArticleBody({ content, excerpt }: { content: unknown; excerpt: string }) {
  if (content && typeof content === "object" && "root" in content) {
    return <RichText data={content as SerializedEditorState} disableContainer />;
  }
  if (excerpt) return <p>{excerpt}</p>;
  return null;
}
