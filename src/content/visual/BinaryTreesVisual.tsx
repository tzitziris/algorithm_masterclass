import { BTWorkspace } from "@/components/viz/binary-trees/BTWorkspace";
import { binaryTreesCode } from "@/content/code/binary-trees";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Binary Trees visual lesson: highlights code at build time. */
export async function BinaryTreesVisual() {
  return <BTWorkspace code={await highlightSample(binaryTreesCode)} />;
}
