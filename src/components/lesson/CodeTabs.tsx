import { highlightSample } from "@/lib/code/highlight";
import type { CodeSample } from "@/lib/code/types";
import { CodeView } from "./CodeView";

/**
 * Server component for MDX: highlights at build time, then hands the HTML
 * to the client viewer (language tabs + copy).
 */
export async function CodeTabs({ code, title }: { code: CodeSample; title?: string }) {
  const sample = await highlightSample(code);
  return <CodeView sample={sample} title={title} className="my-6" />;
}
