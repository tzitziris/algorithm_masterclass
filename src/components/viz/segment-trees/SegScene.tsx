"use client";

import {
  TreeScene,
  type NodeChip,
  type NodeRole,
  type Tray,
} from "@/components/viz/trees/TreeScene";
import {
  byIndex,
  cellLayout,
  fmt,
  leafId,
  maxIndex,
  rangeText,
  segLayout,
  shapeOf,
  type SegState,
} from "@/lib/algorithms/segment-trees/segtree";
import type { Tree } from "@/lib/algorithms/trees/tree";

export type SegShow = "cells" | "tree" | "storage";

/**
 * SegScene: one shelf per level, a bracket under every node for the cells it
 * stands for, and in front the array itself, the prefix sums, or the array
 * that stores the tree. Roles: the node being visited, nodes taken whole,
 * nodes left out, nodes split, and values that changed.
 */
export function SegScene({
  state: s,
  show = "tree",
  onNode,
  testId = "seg-scene",
}: {
  state: SegState;
  show?: SegShow;
  onNode?(id: string): { name: string; run(): void } | undefined;
  testId?: string;
}) {
  const shape = shapeOf(s.n);
  const cellsOnly = show === "cells";
  const layout = cellsOnly ? cellLayout(s.n) : segLayout(shape);
  const exists = (id: string) =>
    cellsOnly ? shape.nodes[id].lo === shape.nodes[id].hi : id in s.values;
  const ids = Object.keys(shape.nodes).filter(exists);
  const tree: Tree = {
    root: cellsOnly ? null : shape.root,
    nodes: Object.fromEntries(
      ids.map((id) => {
        const nd = shape.nodes[id];
        const kid = (c: string | null) => (c !== null && !cellsOnly && exists(c) ? c : null);
        return [
          id,
          {
            id,
            value: cellsOnly ? String(s.cells[nd.lo]) : fmt(s.values[id]),
            left: kid(nd.left),
            right: kid(nd.right),
          },
        ];
      }),
    ),
  };
  const [taken, outside, split, seen, changed, stale, stored] = [
    s.taken,
    s.outside,
    s.split,
    s.seen,
    s.changed,
    s.stale,
    s.stored,
  ].map((xs) => new Set(xs));

  const roleOf = (id: string): NodeRole => {
    const nd = shape.nodes[id];
    if (cellsOnly) return s.cell === nd.lo ? "write" : "plain";
    if (id === s.current) return "write";
    if (taken.has(id)) return "found";
    if (changed.has(id)) return "compare";
    if (stale.has(id)) return "off";
    // with marks on the stage, grey means «waits for a mark»: nodes left out stay plain
    if (outside.has(id)) return s.add === undefined && !Object.keys(s.lazy).length ? "off" : "plain";
    if (split.has(id)) return "moved";
    if (seen.has(id)) return "moved";
    if (show === "storage" && stored.has(id)) return "read";
    return "plain";
  };

  const chips: NodeChip[] = [];
  const chip = (node: string | undefined, text: string, tone: NodeChip["tone"]) => {
    if (node !== undefined && tree.nodes[node] && !chips.some((c) => c.node === node))
      chips.push({ id: `chip-${node}`, node, text, tone });
  };
  if (s.answer !== undefined)
    chip(
      shape.root,
      s.op === "sum" ? `άθροισμα ${fmt(s.answer)}` : `ελάχιστο ${fmt(s.answer)}`,
      "done",
    );
  if (cellsOnly && s.cell !== undefined && s.was !== undefined)
    chip(leafId(s.cell), `ήταν ${s.was}`, "danger");
  if (!cellsOnly && s.was !== undefined && s.cell !== undefined && s.current === leafId(s.cell))
    chip(leafId(s.cell), `ήταν ${s.was}`, "danger");
  if (s.say) chip(s.current, s.say, s.say === "έξω" ? "danger" : "hot");

  const trays: Tray[] = [];
  if (show === "storage") {
    const places = maxIndex(shape) + 1;
    const at = Object.fromEntries(byIndex(shape).map((id) => [shape.nodes[id].index, id]));
    trays.push({
      id: "storage",
      caption: "tree[ ]",
      cells: places,
      items: Array.from({ length: places }, (_, k) => {
        const id = at[k];
        const has = id !== undefined && stored.has(id);
        return {
          id: `slot-${k}`,
          text: has ? fmt(s.values[id]) : "·",
          role: !has ? ("off" as const) : id === s.current ? ("write" as const) : ("read" as const),
        };
      }),
    });
  } else if (cellsOnly && s.prefix) {
    trays.push({
      id: "prefix",
      caption: "P[ ]",
      cells: s.n,
      aligned: true,
      items: s.prefix.map((x, k) => ({
        id: leafId(k),
        text: String(x),
        role:
          s.fixed.at(-1) === k
            ? ("write" as const)
            : s.fixed.includes(k)
              ? ("compare" as const)
              : ("plain" as const),
      })),
    });
  } else if (!cellsOnly) {
    trays.push({
      id: "cells",
      caption: "a[ ]",
      cells: s.n,
      aligned: true,
      items: s.cells.map((x, k) => ({
        id: leafId(k),
        text: String(x),
        role:
          s.cell === k && s.was !== undefined
            ? ("write" as const)
            : s.range && (k < s.range[0] || k > s.range[1])
              ? ("off" as const)
              : s.range
                ? ("read" as const)
                : ("plain" as const),
      })),
    });
  }

  const visit = s.current ? shape.nodes[s.current] : undefined;
  return (
    <TreeScene
      testId={testId}
      tree={tree}
      layout={layout}
      roleOf={roleOf}
      hotEdge={(id) => seen.has(id) || (changed.has(id) && !cellsOnly)}
      badgeOf={(id) => {
        if (show === "storage")
          return { text: String(shape.nodes[id].index), quiet: !stored.has(id) };
        const tag = s.lazy[id];
        return tag ? `+${tag}` : undefined;
      }}
      shelfLabel={(k) => (cellsOnly ? "a[ ]" : `βάθος ${k}`)}
      spanOf={(id) => {
        const nd = shape.nodes[id];
        if (cellsOnly) return { from: layout.at[id].col, to: layout.at[id].col, text: `${nd.lo}` };
        return {
          from: 2 * nd.lo,
          to: 2 * nd.hi,
          text: rangeText(nd.lo, nd.hi),
          hot: visit?.id === id,
        };
      }}
      chips={chips}
      trays={trays}
      onNode={onNode}
      data={{
        "data-n": String(s.n),
        "data-nodes": String(ids.length),
        "data-seen": s.seen.join(","),
        "data-taken": s.taken.join(","),
        "data-current": s.current ?? "",
        "data-answer": s.answer === undefined ? "" : fmt(s.answer),
        "data-lazy": Object.entries(s.lazy)
          .map(([k, v]) => `${k}:${v}`)
          .join(","),
        "data-root": s.values[shape.root] === undefined ? "" : fmt(s.values[shape.root]),
      }}
      label={`Segment tree για ${s.op === "sum" ? "άθροισμα" : "ελάχιστο"} πάνω στον πίνακα ${s.cells.join(", ")}.${s.range ? ` Εύρος: κελιά ${s.range[0]} έως ${s.range[1]}.` : ""}${s.answer !== undefined ? ` Απάντηση: ${fmt(s.answer)}.` : ""}`}
    />
  );
}
