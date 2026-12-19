"use client";

import {
  GraphScene,
  type EdgeTone,
  type GraphChip,
  type StoreRow,
} from "@/components/viz/graphs/GraphScene";
import type { NodeRole } from "@/components/viz/trees/TreeScene";
import { edgeKey, keyOf, matrixOf, type GraphLayout } from "@/lib/algorithms/graphs/graph";
import type { RepState } from "@/lib/algorithms/graph-representation/represent";

const same = (a: { row: string; col: number } | undefined, row: string, col: number) =>
  a !== undefined && a.row === row && a.col === col;

/**
 * RepScene: one graph and its store. The node whose row is read, the cell
 * read now, what was found; in the trap, the entries the list lacks.
 */
export function RepScene({
  state: s,
  layout,
  testId = "rep-scene",
}: {
  state: RepState;
  layout: GraphLayout;
  testId?: string;
}) {
  const g = s.graph;
  const building = s.op === "build";
  const reading = s.op === "read";
  const found = new Set(s.found);
  const hot = new Set(s.hot);
  const lost = new Set(s.missing.map((m) => keyOf(m.row, m.to, g.directed)));
  const ended = s.at !== undefined && s.cell === undefined && s.seen.length > 0;

  const roleOf = (n: string): NodeRole => {
    if (!s.nodes.includes(n)) return "off";
    if (n === s.at) return "write";
    if (s.best && n === s.best.to) return "found";
    if (n === s.target)
      return s.answer === true ? "found" : s.answer === false ? "over" : "compare";
    if (found.has(n)) return "read";
    if (building) {
      const e = g.edges.find((x) => edgeKey(x, g.directed) === s.fresh);
      if (e && (e.u === n || e.v === n)) return "read";
    }
    if (reading) return "off";
    return "plain";
  };
  const edgeTone = (key: string): EdgeTone => {
    if (hot.has(key)) return "hot";
    if (s.missing.length && (lost.has(key) || lost.has(key.split("-").reverse().join("-"))))
      return "bad";
    if (reading) return "dim";
    return "plain";
  };

  const m = matrixOf(g);
  const cellRole = (row: string, col: number, hit: boolean): NodeRole => {
    if (same(s.cell, row, col)) {
      if (s.store === "matrix" && s.target !== undefined) return hit ? "found" : "over";
      if (s.best && row === s.at && s.list[row][col]?.to === s.best.to) return "found";
      return "write";
    }
    if (s.seen.some((c) => same(c, row, col))) {
      if (s.best && s.list[row]?.[col]?.to === s.best.to) return "found";
      return hit ? "read" : "off";
    }
    return "plain";
  };
  const rows: StoreRow[] = s.nodes.map((n, i) => {
    if (s.store === "matrix")
      return {
        node: n,
        role: roleOf(n),
        caption: `m[${i}]`,
        cells: g.nodes.map((v, j) => {
          const value = m[i][j];
          return {
            text: String(value),
            flat: value === 0,
            role: cellRole(n, j, value !== 0),
          };
        }),
      };
    const xs = s.list[n] ?? [];
    return {
      node: n,
      role: roleOf(n),
      caption: `adj[${i}]`,
      cells: [
        ...xs.map((x, j) => ({
          text: x.w === undefined ? x.to : `${x.to} ${x.w}`,
          role: cellRole(n, j, s.target === undefined || x.to === s.target),
        })),
        ...s.missing
          .filter((x) => x.row === n)
          .map((x) => ({ text: x.to, role: "plain" as const, missing: true })),
      ],
    };
  });

  const chips: GraphChip[] = [];
  if (building && s.at && s.fresh) {
    const k = (s.list[s.at] ?? []).length - 1;
    if (k >= 0) chips.push({ id: "chip-new", cell: [s.at, k], text: "νέα εγγραφή", tone: "hot" });
  } else if (building && s.at)
    chips.push({ id: "chip-at", node: s.at, text: "νέος κόμβος", tone: "hot" });
  else if (s.at) {
    const lostHere = s.missing.filter((x) => x.row === s.at);
    if (ended && lostHere.length === 0 && s.found.length === 0)
      chips.push({ id: "chip-at", node: s.at, text: "κανένας γείτονας", tone: "muted" });
    else if (lostHere.length && s.cell === undefined)
      chips.push({ id: "chip-at", node: s.at, text: "άδεια λίστα!", tone: "danger" });
    else chips.push({ id: "chip-at", node: s.at, text: "u", tone: "hot" });
  }
  if (s.target)
    chips.push({
      id: "chip-target",
      node: s.target,
      text: s.answer === true ? "v: ναι ✓" : s.answer === false ? "v: όχι" : "v",
      tone: s.answer === true ? "done" : s.answer === false ? "danger" : "compare",
    });

  const entries = Object.values(s.list).reduce((t, xs) => t + xs.length, 0);
  return (
    <GraphScene
      testId={testId}
      nodes={s.nodes}
      layout={layout}
      edges={s.edges}
      directed={g.directed}
      weighted={s.weighted}
      roleOf={roleOf}
      edgeTone={edgeTone}
      fresh={s.fresh}
      table={{
        kind: s.store,
        rows,
        cols: g.nodes.length,
        header: s.store === "matrix" ? g.nodes : undefined,
        hotCol:
          s.store === "matrix"
            ? (s.cell?.col ?? (s.target ? g.nodes.indexOf(s.target) : undefined))
            : undefined,
      }}
      chips={chips}
      data={{
        "data-store": s.store,
        "data-nodes": s.nodes.join(","),
        "data-edges": String(s.edges.length),
        "data-entries": String(entries),
        "data-at": s.at ?? "",
        "data-found": s.found.join(","),
        "data-cell": s.cell ? `${s.cell.row}:${s.cell.col}` : "",
        "data-answer": s.answer === undefined ? "" : String(s.answer),
        "data-missing": String(s.missing.length),
        "data-directed": String(g.directed),
      }}
      label={`Γράφος με ${s.nodes.length} κόμβους και ${s.edges.length} ακμές${g.directed ? " με κατεύθυνση" : ""}, αποθηκευμένος σε ${s.store === "list" ? `λίστα γειτνίασης με ${entries} εγγραφές` : `πίνακα γειτνίασης ${g.nodes.length} × ${g.nodes.length}`}.`}
    />
  );
}
