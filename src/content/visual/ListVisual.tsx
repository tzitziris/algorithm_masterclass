import { ListWorkspace } from "@/components/viz/linked-lists/ListWorkspace";
import { listCode } from "@/content/code/linked-lists";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Singly Linked Lists visual lesson: highlights code at build time. */
export async function ListVisual() {
  return <ListWorkspace code={await highlightSample(listCode)} />;
}
