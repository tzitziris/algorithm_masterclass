import { BigOWorkspace } from "@/components/viz/big-o/BigOWorkspace";
import { overviewCode } from "@/content/code/big-o";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Big-O visual lesson: highlights code at build time. */
export async function BigOVisual() {
  return <BigOWorkspace code={await highlightSample(overviewCode)} />;
}
