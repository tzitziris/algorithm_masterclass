"use client";

import { TreeScene, type NodeChip, type NodeRole } from "@/components/viz/trees/TreeScene";
import { statsOf, type BTState } from "@/lib/algorithms/binary-trees/measure";
import { under, type Layout } from "@/lib/algorithms/trees/tree";

/** how the nodes of the path look: a walk leaves a trail, open calls wait, a parent is just a node */
export type PathStyle = "walk" | "calls" | "build";

/** BTScene: a recorded state of this lesson on the shared tree scene. */
export function BTScene({
  state: s,
  layout,
  style = "calls",
  fresh,
  ghosts,
  nulls,
  onSlot,
  onNode,
  testId = "bt-scene",
}: {
  state: BTState;
  layout: Layout;
  style?: PathStyle;
  /** marked nodes are new, not found */
  fresh?: boolean;
  ghosts?: boolean;
  nulls?: boolean;
  onSlot?(depth: number, pos: number): (() => void) | undefined;
  onNode?(id: string): { name: string; run(): void } | undefined;
  testId?: string;
}) {
  const inside = s.focus ? new Set(under(s.tree, s.focus)) : undefined;
  const marked = new Set(s.marked);
  const done = Object.keys(s.returned).length > 0 && s.path.length <= 1;
  const roleOf = (id: string): NodeRole => {
    if (inside && !inside.has(id)) return "off";
    if (marked.has(id)) return fresh ? "write" : "found";
    if (id === s.current) return s.returned[id] !== undefined && done ? "found" : "write";
    if (s.returned[id] !== undefined) return "read";
    if (s.path.includes(id) && style !== "build") return style === "walk" ? "read" : "moved";
    return "plain";
  };
  const chips: NodeChip[] = [];
  const at = s.current;
  if (at) {
    const value = s.returned[at];
    if (value !== undefined)
      chips.push({ id: "value-chip", node: at, text: `επιστρέφει ${value}`, tone: "done" });
    else if (s.empty)
      chips.push({
        id: "value-chip",
        node: at,
        text: s.empty.side === "left" ? "αριστερά: null" : "δεξιά: null",
        tone: "danger",
      });
    else if (style === "walk" && s.path.length)
      chips.push({
        id: "value-chip",
        node: at,
        text: `βάθος ${s.path.length - 1}`,
        tone: marked.has(at) ? "done" : "hot",
      });
  }
  const { nodes, leaves, height } = statsOf(s.tree);
  return (
    <TreeScene
      testId={testId}
      tree={s.tree}
      layout={layout}
      roleOf={roleOf}
      hotEdge={(child) => s.path.indexOf(child) > 0}
      badgeOf={(id) =>
        // the chip over the current node already says it
        s.returned[id] === undefined || id === at ? undefined : String(s.returned[id])
      }
      ghosts={ghosts}
      nulls={nulls}
      empty={s.empty}
      chips={chips}
      onSlot={onSlot}
      onNode={onNode}
      data={{
        "data-nodes": Object.keys(s.tree.nodes).join(""),
        "data-path": s.path.join(""),
        "data-returned": Object.entries(s.returned)
          .map(([k, v]) => `${k}${v}`)
          .join(","),
        "data-marked": s.marked.join(""),
      }}
      label={`Δυαδικό δέντρο με ${nodes} κόμβους, ${leaves} φύλλα, ύψος ${height}.${at ? ` Τώρα: ${at}.` : ""}`}
    />
  );
}
