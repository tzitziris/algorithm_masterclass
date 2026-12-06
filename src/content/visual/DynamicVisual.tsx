import { DynamicWorkspace } from "@/components/viz/dynamic-arrays/DynamicWorkspace";
import { dynamicCode } from "@/content/code/dynamic-arrays";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Dynamic Arrays visual lesson: highlights code at build time. */
export async function DynamicVisual() {
  return <DynamicWorkspace code={await highlightSample(dynamicCode)} />;
}
