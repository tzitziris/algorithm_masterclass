import { PrefixWorkspace } from "@/components/viz/prefix-sums/PrefixWorkspace";
import { prefixCode } from "@/content/code/prefix-sums";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Prefix Sums visual lesson: highlights code at build time. */
export async function PrefixVisual() {
  return <PrefixWorkspace code={await highlightSample(prefixCode)} />;
}
