import { MedianWorkspace } from "@/components/viz/median-of-a-stream/MedianWorkspace";
import { medianCode } from "@/content/code/median-of-a-stream";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Median of a Stream visual lesson: highlights code at build time. */
export async function MedianVisual() {
  return <MedianWorkspace code={await highlightSample(medianCode)} />;
}
