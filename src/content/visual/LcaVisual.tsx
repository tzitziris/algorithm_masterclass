import { LCAWorkspace } from "@/components/viz/lowest-common-ancestor/LCAWorkspace";
import { lcaCode } from "@/content/code/lowest-common-ancestor";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Lowest Common Ancestor visual lesson: highlights code at build time. */
export async function LcaVisual() {
  return <LCAWorkspace code={await highlightSample(lcaCode)} />;
}
