import { MaxSubarrayWorkspace } from "@/components/viz/maximum-subarray/MaxSubarrayWorkspace";
import { maxSubarrayCode } from "@/content/code/maximum-subarray";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Maximum Subarray visual lesson: highlights code at build time. */
export async function MaxSubarrayVisual() {
  return <MaxSubarrayWorkspace code={await highlightSample(maxSubarrayCode)} />;
}
