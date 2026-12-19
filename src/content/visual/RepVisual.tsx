import { RepWorkspace } from "@/components/viz/graph-representation/RepWorkspace";
import { repCode } from "@/content/code/graph-representation";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Graph Representation visual lesson: highlights code at build time. */
export async function RepVisual() {
  return <RepWorkspace code={await highlightSample(repCode)} />;
}
