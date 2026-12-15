import { HeapWorkspace } from "@/components/viz/binary-heaps/HeapWorkspace";
import { heapCode } from "@/content/code/binary-heaps";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Binary Heaps visual lesson: highlights code at build time. */
export async function HeapVisual() {
  return <HeapWorkspace code={await highlightSample(heapCode)} />;
}
