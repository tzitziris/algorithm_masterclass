import { BFWorkspace } from "@/components/viz/bloom-filters/BFWorkspace";
import { bloomCode } from "@/content/code/bloom-filters";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Bloom Filters visual lesson: highlights code at build time. */
export async function BloomVisual() {
  return <BFWorkspace code={await highlightSample(bloomCode)} />;
}
