import { IntervalsWorkspace } from "@/components/viz/merge-intervals/IntervalsWorkspace";
import { intervalsCode } from "@/content/code/merge-intervals";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Merge Intervals visual lesson: highlights code at build time. */
export async function IntervalsVisual() {
  return <IntervalsWorkspace code={await highlightSample(intervalsCode)} />;
}
