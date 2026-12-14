import { TrieWorkspace } from "@/components/viz/tries/TrieWorkspace";
import { trieCode } from "@/content/code/tries";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Tries visual lesson: highlights code at build time. */
export async function TrieVisual() {
  return <TrieWorkspace code={await highlightSample(trieCode)} />;
}
