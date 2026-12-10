import { RevWorkspace } from "@/components/viz/reversing-a-list/RevWorkspace";
import { reverseCode } from "@/content/code/reversing-a-list";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Reversing a List visual lesson: highlights code at build time. */
export async function ReverseVisual() {
  return <RevWorkspace code={await highlightSample(reverseCode)} />;
}
