import { PatternWorkspace } from "@/components/viz/pattern-matching/PatternWorkspace";
import { matchingCode } from "@/content/code/pattern-matching";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Pattern Matching visual lesson: highlights code at build time. */
export async function PatternVisual() {
  return <PatternWorkspace code={await highlightSample(matchingCode)} />;
}
