import { RecursionWorkspace } from "@/components/viz/recursion/RecursionWorkspace";
import { recursionCode } from "@/content/code/recursion";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Recursion visual lesson: highlights code at build time. */
export async function RecursionVisual() {
  return <RecursionWorkspace code={await highlightSample(recursionCode)} />;
}
