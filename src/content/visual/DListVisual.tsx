import { DListWorkspace } from "@/components/viz/doubly-linked-lists/DListWorkspace";
import { dlistCode } from "@/content/code/doubly-linked-lists";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Doubly Linked Lists visual lesson: highlights code at build time. */
export async function DListVisual() {
  return <DListWorkspace code={await highlightSample(dlistCode)} />;
}
