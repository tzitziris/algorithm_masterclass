import { QueueWorkspace } from "@/components/viz/queues/QueueWorkspace";
import { queueCode } from "@/content/code/queues";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Queues visual lesson: highlights code at build time. */
export async function QueuesVisual() {
  return <QueueWorkspace code={await highlightSample(queueCode)} />;
}
