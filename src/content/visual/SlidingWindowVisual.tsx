import { SlidingWindowWorkspace } from "@/components/viz/sliding-window/SlidingWindowWorkspace";
import { slidingWindowCode } from "@/content/code/sliding-window";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Sliding Window visual lesson: highlights code at build time. */
export async function SlidingWindowVisual() {
  return <SlidingWindowWorkspace code={await highlightSample(slidingWindowCode)} />;
}
