import { RingWorkspace } from "@/components/viz/circular-buffer/RingWorkspace";
import { ringCode } from "@/content/code/circular-buffer";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Circular Buffer visual lesson: highlights code at build time. */
export async function RingVisual() {
  return <RingWorkspace code={await highlightSample(ringCode)} />;
}
