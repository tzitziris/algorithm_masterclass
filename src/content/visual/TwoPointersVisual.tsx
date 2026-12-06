import { TwoPointersWorkspace } from "@/components/viz/two-pointers/TwoPointersWorkspace";
import { twoPointersCode } from "@/content/code/two-pointers";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Two Pointers visual lesson: highlights code at build time. */
export async function TwoPointersVisual() {
  return <TwoPointersWorkspace code={await highlightSample(twoPointersCode)} />;
}
