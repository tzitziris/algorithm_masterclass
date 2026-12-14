import { DelWorkspace } from "@/components/viz/bst-deletion/DelWorkspace";
import { deletionCode } from "@/content/code/bst-deletion";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the BST Deletion visual lesson: highlights code at build time. */
export async function DeletionVisual() {
  return <DelWorkspace code={await highlightSample(deletionCode)} />;
}
