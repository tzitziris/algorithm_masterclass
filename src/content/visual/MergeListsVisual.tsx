import { MergeWorkspace } from "@/components/viz/merge-sorted-lists/MergeWorkspace";
import { mergeCode } from "@/content/code/merge-sorted-lists";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Merging Sorted Lists visual lesson: highlights code at build time. */
export async function MergeListsVisual() {
  return <MergeWorkspace code={await highlightSample(mergeCode)} />;
}
