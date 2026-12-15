import { PQWorkspace } from "@/components/viz/priority-queues/PQWorkspace";
import { pqCode } from "@/content/code/priority-queues";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Priority Queues visual lesson: highlights code at build time. */
export async function PQVisual() {
  return <PQWorkspace code={await highlightSample(pqCode)} />;
}
