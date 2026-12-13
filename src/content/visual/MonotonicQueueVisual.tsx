import { MQWorkspace } from "@/components/viz/monotonic-queue/MQWorkspace";
import { monotonicQueueCode } from "@/content/code/monotonic-queue";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Monotonic Queue visual lesson: highlights code at build time. */
export async function MonotonicQueueVisual() {
  return <MQWorkspace code={await highlightSample(monotonicQueueCode)} />;
}
