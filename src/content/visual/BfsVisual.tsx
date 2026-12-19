import { BfsWorkspace } from "@/components/viz/breadth-first-search/BfsWorkspace";
import { bfsCode } from "@/content/code/breadth-first-search";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Breadth-First Search visual lesson: highlights code at build time. */
export async function BfsVisual() {
  return <BfsWorkspace code={await highlightSample(bfsCode)} />;
}
