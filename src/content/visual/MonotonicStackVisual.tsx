import { MSWorkspace } from "@/components/viz/monotonic-stack/MSWorkspace";
import { monotonicCode } from "@/content/code/monotonic-stack";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Monotonic Stack visual lesson: highlights code at build time. */
export async function MonotonicStackVisual() {
  return <MSWorkspace code={await highlightSample(monotonicCode)} />;
}
