import { SMWorkspace } from "@/components/viz/sets-and-maps/SMWorkspace";
import { setsMapsCode } from "@/content/code/sets-and-maps";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Sets & Maps visual lesson: highlights code at build time. */
export async function SetsMapsVisual() {
  return <SMWorkspace code={await highlightSample(setsMapsCode)} />;
}
