import { RSWorkspace } from "@/components/viz/resizing/RSWorkspace";
import { resizingCode } from "@/content/code/resizing";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Resizing & Rehashing visual lesson: highlights code at build time. */
export async function ResizingVisual() {
  return <RSWorkspace code={await highlightSample(resizingCode)} />;
}
