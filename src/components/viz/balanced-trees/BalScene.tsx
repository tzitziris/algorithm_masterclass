"use client";

import {
  TreeScene,
  type NodeChip,
  type NodeRole,
  type Tray,
} from "@/components/viz/trees/TreeScene";
import { balanceOf, signed, type BalState } from "@/lib/algorithms/balanced-trees/avl";
import { idsInOrder } from "@/lib/algorithms/bst-deletion/deletion";
import { heightOf, type Layout } from "@/lib/algorithms/trees/tree";

/** One column per value: a rotation changes shelves, never columns. */
export const layoutOf = (s: BalState): Layout => ({
  cols: s.cols.length,
  rows: s.rows,
  at: Object.fromEntries(
    Object.keys(s.tree.nodes).map((id) => [id, { col: s.cols.indexOf(id), depth: s.depth[id] }]),
  ),
});

/**
 * BalScene: the corner of a node says how much taller its right side is. In a
 * red-black tree the corner counts the black nodes on the way down instead.
 */
export function BalScene({
  state: s,
  onNode,
  testId = "bal-scene",
}: {
  state: BalState;
  onNode?(id: string): { name: string; run(): void } | undefined;
  testId?: string;
}) {
  const layout = layoutOf(s);
  const path = new Set(s.path);
  const stale = new Set(s.stale);
  const red = s.red && new Set(s.red);
  const { nodes, root } = s.tree;

  const roleOf = (id: string): NodeRole => {
    if (red) return id === s.current ? "write" : red.has(id) ? "over" : "black";
    if (id === s.lean) return "over";
    if (id === s.up) return "read";
    if (id === s.current) return "write";
    if (id === s.lifted) return "found";
    if (id === s.mid) return "compare";
    if (id === s.added) return "found";
    return path.has(id) ? "moved" : "plain";
  };

  const chips: NodeChip[] = [];
  const chip = (node: string | undefined, text: string, tone: NodeChip["tone"]) => {
    // one chip per node, so that two texts never cover each other
    if (node !== undefined && nodes[node] && !chips.some((c) => c.node === node))
      chips.push({ id: `chip-${node}`, node, text, tone });
  };
  if (s.lean !== undefined)
    chip(
      s.lean,
      stale.has(s.lean) ? "κατεβαίνει" : `γέρνει ${signed(balanceOf(s.tree, s.lean))}`,
      "danger",
    );
  // the two stand next to each other while the subtree crosses: one text at a time
  if (s.up !== undefined && s.mid === undefined)
    chip(s.up, stale.has(s.up) ? "ανεβαίνει" : "γέρνει ανάποδα", "accent");
  if (s.lifted !== undefined)
    chip(s.lifted, `ανέβηκε: ${signed(balanceOf(s.tree, s.lifted))}`, "done");
  chip(s.mid, "άλλαξε πλευρά", "compare");
  if (s.say) chip(s.current, s.say, "hot");
  chip(s.broken, "χαλάει κανόνα", "danger");
  if (s.verdict && root)
    chip(
      root,
      `ισχύουν: ${s.blacks[root]} ${s.blacks[root] === 1 ? "μαύρος" : "μαύροι"} παντού`,
      "done",
    );
  if (s.x !== undefined && s.added === String(s.x)) chip(s.added, "νέος κόμβος", "done");

  const trays: Tray[] = [
    {
      id: "sorted",
      caption: "ΣΕ ΣΕΙΡΑ",
      cells: layout.cols,
      aligned: true,
      // during a rotation a few nodes are off the tree for a moment, not lost
      items: s.cols
        .filter((id) => nodes[id])
        .map((id) => ({ id, text: nodes[id].value, role: roleOf(id) })),
    },
  ];
  return (
    <TreeScene
      testId={testId}
      tree={s.tree}
      layout={layout}
      roleOf={roleOf}
      hotEdge={(child) => path.has(child)}
      badgeOf={(id) => {
        // a chip over the node would cover its corner
        if (stale.has(id) || chips.some((c) => c.node === id)) return undefined;
        if (red) return s.blacks[id] === undefined ? undefined : String(s.blacks[id]);
        const b = balanceOf(s.tree, id);
        return { text: signed(b), quiet: b === 0, bad: Math.abs(b) > 1 };
      }}
      hole={s.gone && { col: s.cols.indexOf(s.gone.id), depth: s.gone.depth }}
      chips={chips}
      trays={trays}
      onNode={onNode}
      data={{
        "data-values": idsInOrder(s.tree).join(","),
        "data-root": root ?? "",
        "data-height": String(heightOf(s.tree)),
        "data-current": s.current ?? "",
        "data-lean": s.lean ?? "",
        "data-lifted": s.lifted ?? "",
        "data-mid": s.mid ?? "",
        "data-red": s.red?.join(",") ?? "",
        "data-verdict": s.verdict === undefined ? "" : String(s.verdict),
      }}
      label={`Δέντρο αναζήτησης με ${Object.keys(nodes).length} κόμβους και ύψος ${heightOf(s.tree)}.${s.lean ? ` Γέρνει το ${s.lean}.` : ""}${s.lifted ? ` Ανέβηκε το ${s.lifted}.` : ""}`}
    />
  );
}
