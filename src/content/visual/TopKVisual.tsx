import { TopKWorkspace } from "@/components/viz/top-k/TopKWorkspace";
import { topkCode } from "@/content/code/top-k";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Top-K visual lesson: highlights code at build time. */
export async function TopKVisual() {
  return <TopKWorkspace code={await highlightSample(topkCode)} />;
}
