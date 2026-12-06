import { DivideWorkspace } from "@/components/viz/divide-and-conquer/DivideWorkspace";
import { divideCode } from "@/content/code/divide-and-conquer";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Divide & Conquer visual lesson: highlights code at build time. */
export async function DivideVisual() {
  return <DivideWorkspace code={await highlightSample(divideCode)} />;
}
