import { ArraysWorkspace } from "@/components/viz/arrays/ArraysWorkspace";
import { arraysCode } from "@/content/code/arrays";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Arrays visual lesson: highlights code at build time. */
export async function ArraysVisual() {
  return <ArraysWorkspace code={await highlightSample(arraysCode)} />;
}
