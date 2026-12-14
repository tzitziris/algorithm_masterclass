"use client";

import {
  TreeScene,
  type NodeChip,
  type NodeRole,
  type Tray,
} from "@/components/viz/trees/TreeScene";
import type { Row, RowId, TTState } from "@/lib/algorithms/tree-traversals/walks";
import type { Layout } from "@/lib/algorithms/trees/tree";

export const ROW_NAMES: Record<RowId, string> = {
  pre: "PRE-ORDER",
  in: "IN-ORDER",
  post: "POST-ORDER",
  out: "ΕΞΟΔΟΣ",
  queue: "ΟΥΡΑ",
  stack: "ΣΤΟΙΒΑ",
};
const PASS = ["", "πριν", "ανάμεσα", "μετά"];

/**
 * TTScene: a tree with its output in front of it, and the queue or the stack
 * between the two when there is one. A node that waits has the same colour on
 * the tree and in the container.
 */
export function TTScene({
  state: s,
  layout,
  cells,
  shadow,
  rebuild,
  ghosts = rebuild || false,
  onSlot,
  onNode,
  testId = "tt-scene",
}: {
  state: TTState;
  layout: Layout;
  /** places in every row */
  cells: number;
  /** the output stands under the nodes it came from */
  shadow?: boolean;
  /** the rows are the input, and the tree is the result */
  rebuild?: boolean;
  /** outline the empty places (only with the slot layout) */
  ghosts?: boolean;
  onSlot?(depth: number, pos: number): (() => void) | undefined;
  onNode?(id: string): { name: string; run(): void } | undefined;
  testId?: string;
}) {
  const at = s.current;
  const visited = new Set(s.visited);
  const box = s.rows.find((r) => r.id === "queue" || r.id === "stack");
  const waiting = new Set([...(box?.items ?? []), ...s.path]);
  const roleOf = (id: string): NodeRole =>
    id === at ? "write" : visited.has(id) ? "read" : waiting.has(id) ? "moved" : "plain";

  const itemRole = (row: Row, id: string, k: number): NodeRole => {
    if (rebuild) {
      if (id === at) return "write";
      if (visited.has(id)) return "off";
      return row.range && k >= row.range.from && k < row.range.to ? "moved" : "plain";
    }
    if (row === box) return "moved";
    return k === row.items.length - 1 && id === at ? "write" : "read";
  };
  const trays: Tray[] = s.rows.map((row) => ({
    id: row.id,
    caption: ROW_NAMES[row.id],
    cells,
    aligned: shadow && row.id === "out",
    items: row.items.map((id, k) => ({
      id,
      text: s.tree.nodes[id]?.value ?? id,
      role: itemRole(row, id, k),
    })),
  }));

  const chips: NodeChip[] = [];
  const value = at === undefined ? undefined : s.values[at];
  if (at !== undefined) {
    const chip = (text: string, tone: NodeChip["tone"]) =>
      chips.push({ id: "now-chip", node: at, text, tone });
    if (s.pass) chip(`${s.pass}ο πέρασμα: ${PASS[s.pass]}`, "hot");
    else if (value !== undefined) chip(`= ${value}`, "done");
    else if (!rebuild && visited.has(at) && s.rows.length)
      chip(`${s.visited.indexOf(at) + 1}ος στη σειρά`, "hot");
    else if (!rebuild) chip("όχι ακόμη", "muted");
  }
  return (
    <TreeScene
      testId={testId}
      tree={s.tree}
      layout={layout}
      roleOf={roleOf}
      hotEdge={(child) => s.path.indexOf(child) > 0}
      badgeOf={(id) => {
        const v = s.values[id] ?? s.passes[id];
        // the chip over the current node already says it
        return v === undefined || id === at ? undefined : String(v);
      }}
      ghosts={ghosts}
      chips={chips}
      trays={trays}
      onSlot={onSlot}
      onNode={onNode}
      data={{
        "data-visited": s.visited.join(""),
        "data-current": at ?? "",
        "data-path": s.path.join(""),
        ...Object.fromEntries(s.rows.map((r) => [`data-${r.id}`, r.items.join("")])),
      }}
      label={`Δυαδικό δέντρο με ${Object.keys(s.tree.nodes).length} κόμβους. ${s.rows.map((r) => `${ROW_NAMES[r.id].toLowerCase()}: ${r.items.join(", ") || "κενό"}`).join(". ")}.${at ? ` Τώρα: ${at}.` : ""}`}
    />
  );
}
