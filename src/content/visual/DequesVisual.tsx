import { DequeWorkspace } from "@/components/viz/deques/DequeWorkspace";
import { dequeCode } from "@/content/code/deques";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Deques visual lesson: highlights code at build time. */
export async function DequesVisual() {
  return <DequeWorkspace code={await highlightSample(dequeCode)} />;
}
