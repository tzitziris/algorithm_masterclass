import { FSWorkspace } from "@/components/viz/fast-slow/FSWorkspace";
import { fastSlowCode } from "@/content/code/fast-slow";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Fast & Slow Pointers visual lesson: highlights code at build time. */
export async function FastSlowVisual() {
  return <FSWorkspace code={await highlightSample(fastSlowCode)} />;
}
