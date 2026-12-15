import { SegWorkspace } from "@/components/viz/segment-trees/SegWorkspace";
import { segCode } from "@/content/code/segment-trees";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Segment Trees visual lesson: highlights code at build time. */
export async function SegVisual() {
  return <SegWorkspace code={await highlightSample(segCode)} />;
}
