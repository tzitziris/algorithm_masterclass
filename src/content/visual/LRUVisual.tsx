import { LRUWorkspace } from "@/components/viz/lru-cache/LRUWorkspace";
import { lruCode } from "@/content/code/lru-cache";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the LRU Cache visual lesson: highlights code at build time. */
export async function LRUVisual() {
  return <LRUWorkspace code={await highlightSample(lruCode)} />;
}
