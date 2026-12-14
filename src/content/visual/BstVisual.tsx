import { BSTWorkspace } from "@/components/viz/binary-search-trees/BSTWorkspace";
import { bstCode } from "@/content/code/binary-search-trees";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Binary Search Trees visual lesson: highlights code at build time. */
export async function BstVisual() {
  return <BSTWorkspace code={await highlightSample(bstCode)} />;
}
