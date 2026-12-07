import { KmpWorkspace } from "@/components/viz/kmp/KmpWorkspace";
import { kmpCode } from "@/content/code/kmp";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the KMP visual lesson: highlights code at build time. */
export async function KmpVisual() {
  return <KmpWorkspace code={await highlightSample(kmpCode)} />;
}
