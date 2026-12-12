import { BBWorkspace } from "@/components/viz/balanced-brackets/BBWorkspace";
import { bracketsCode } from "@/content/code/balanced-brackets";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Balanced Brackets visual lesson: highlights code at build time. */
export async function BracketsVisual() {
  return <BBWorkspace code={await highlightSample(bracketsCode)} />;
}
