import { BuildWorkspace } from "@/components/viz/building-a-heap/BuildWorkspace";
import { buildCode } from "@/content/code/building-a-heap";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Building a Heap visual lesson: highlights code at build time. */
export async function BuildVisual() {
  return <BuildWorkspace code={await highlightSample(buildCode)} />;
}
