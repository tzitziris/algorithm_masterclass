import { BalWorkspace } from "@/components/viz/balanced-trees/BalWorkspace";
import { balancedCode } from "@/content/code/balanced-trees";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Balanced Trees visual lesson: highlights code at build time. */
export async function BalancedVisual() {
  return <BalWorkspace code={await highlightSample(balancedCode)} />;
}
