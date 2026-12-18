import { SortWorkspace } from "@/components/viz/heap-sort/SortWorkspace";
import { sortCode } from "@/content/code/heap-sort";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Heap Sort visual lesson: highlights code at build time. */
export async function SortVisual() {
  return <SortWorkspace code={await highlightSample(sortCode)} />;
}
