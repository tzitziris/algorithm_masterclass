import { HTWorkspace } from "@/components/viz/hash-tables/HTWorkspace";
import { hashTablesCode } from "@/content/code/hash-tables";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Hash Tables visual lesson: highlights code at build time. */
export async function HashTablesVisual() {
  return <HTWorkspace code={await highlightSample(hashTablesCode)} />;
}
