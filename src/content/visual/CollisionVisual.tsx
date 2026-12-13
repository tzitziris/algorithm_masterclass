import { CHWorkspace } from "@/components/viz/collision-handling/CHWorkspace";
import { collisionCode } from "@/content/code/collision-handling";
import { highlightSample } from "@/lib/code/highlight";

/** Server entry of the Collision Handling visual lesson: highlights code at build time. */
export async function CollisionVisual() {
  return <CHWorkspace code={await highlightSample(collisionCode)} />;
}
