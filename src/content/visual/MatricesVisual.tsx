import { MatricesWorkspace } from "@/components/viz/matrices/MatricesWorkspace";
import { matrixCode } from "@/content/code/matrices";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the 2D Arrays visual lesson: highlights code at build time. */
export async function MatricesVisual() {
  return <MatricesWorkspace code={await highlightSample(matrixCode)} />;
}
