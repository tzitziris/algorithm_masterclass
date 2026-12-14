import { TTWorkspace } from "@/components/viz/tree-traversals/TTWorkspace";
import { traversalsCode } from "@/content/code/tree-traversals";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Tree Traversals visual lesson: highlights code at build time. */
export async function TraversalsVisual() {
  return <TTWorkspace code={await highlightSample(traversalsCode)} />;
}
