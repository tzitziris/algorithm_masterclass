import { MemoryWorkspace } from "@/components/viz/memory/MemoryWorkspace";
import { memoryProgramCode } from "@/content/code/memory";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Memory & Pointers visual lesson: highlights code at build time. */
export async function MemoryVisual() {
  return <MemoryWorkspace code={await highlightSample(memoryProgramCode)} />;
}
