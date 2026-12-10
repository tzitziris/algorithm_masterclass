import { StackWorkspace } from "@/components/viz/stacks/StackWorkspace";
import { stackCode } from "@/content/code/stacks";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Stacks visual lesson: highlights code at build time. */
export async function StacksVisual() {
  return <StackWorkspace code={await highlightSample(stackCode)} />;
}
