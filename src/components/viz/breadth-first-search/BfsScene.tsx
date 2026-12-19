"use client";

import {
  GraphScene,
  type Band,
  type EdgeTone,
  type GraphChip,
} from "@/components/viz/graphs/GraphScene";
import type { ShelfRow } from "@/components/viz/graphs/GraphShelf";
import type { NodeRole } from "@/components/viz/trees/TreeScene";
import {
  bandsOf,
  distances,
  wrongOf,
  type BfsState,
} from "@/lib/algorithms/breadth-first-search/bfs";
import { keyOf, type GraphLayout } from "@/lib/algorithms/graphs/graph";

const CAPTION: Record<BfsState["mode"], string> = {
  queue: "ουρά",
  late: "ουρά",
  stack: "στοίβα",
  waves: "δακτύλιος",
  path: "διαδρομή",
  weights: "βάρη",
};

/** The shelves in front: what waits, and what the arrays of the code hold. */
function shelvesOf(s: BfsState, places: number): ShelfRow[] {
  const nodes = s.graph.nodes;
  const names = (j: number) => nodes[j];
  const wrong = new Set(s.mode === "stack" ? wrongOf(s).map((w) => w.node) : []);
  const twice = (n: string) => s.queue.filter((q) => q.node === n).length > 1;
  const waiting: ShelfRow = {
    id: "queue",
    caption: CAPTION[s.mode],
    places,
    items: s.queue.map((q, place) => ({
      id: q.id,
      place,
      text: q.node,
      role: s.mode === "late" && twice(q.node) ? "over" : s.mode === "waves" ? "write" : "move",
    })),
  };
  const dist: ShelfRow = {
    id: "dist",
    caption: "dist[ ]",
    places,
    nameOf: (j) => names(j) ?? "",
    hot: s.via === undefined ? undefined : nodes.indexOf(s.via),
    items: nodes.map((n, place) => {
      const d = s.dist[n];
      const now = n === s.via && s.verdict === "new";
      const ring = s.mode === "waves" && !s.finished && d === s.ring;
      return {
        id: `dist-${n}`,
        place,
        text: d === undefined ? "−1" : String(d),
        role: d === undefined ? "off" : wrong.has(n) ? "over" : now || ring ? "write" : "read",
      };
    }),
  };
  if (s.mode === "late")
    return [
      waiting,
      {
        id: "seen",
        caption: "seen[ ]",
        places,
        nameOf: (j) => names(j) ?? "",
        hot: s.via === undefined ? undefined : nodes.indexOf(s.via),
        items: nodes.map((n, place) => ({
          id: `seen-${n}`,
          place,
          text: s.marked!.includes(n) ? "✓" : "–",
          role: s.marked!.includes(n) ? (n === s.at ? "write" : "read") : "off",
        })),
      },
    ];
  if (s.mode === "path")
    return [
      {
        id: "parent",
        caption: "parent[ ]",
        places,
        nameOf: (j) => names(j) ?? "",
        hot: s.at === undefined ? undefined : nodes.indexOf(s.at),
        items: nodes.map((n, place) => ({
          id: `parent-${n}`,
          place,
          text: s.parent[n] ?? "–",
          role: n === s.at ? "write" : s.path.includes(n) ? "found" : "plain",
        })),
      },
      {
        id: "route",
        caption: "διαδρομή",
        places,
        items: (s.finished ? [...s.path].reverse() : s.path).map((n, place) => ({
          id: `route-${n}`,
          place,
          text: n,
          role: "found",
        })),
      },
    ];
  if (s.mode === "weights") {
    const now = s.sum !== undefined && !s.finished ? [{ nodes: s.path, cost: s.sum }] : [];
    const closed = s.routes ?? [];
    // while a route is walked it is the last row; the same one is not shown twice
    const walking = now.length && closed.at(-1)?.nodes.join() !== s.path.join() ? now : [];
    const rows = [...closed, ...walking];
    const weight = (u: string, v: string) =>
      s.graph.edges.find(
        (e) => (e.u === u && e.v === v) || (!s.graph.directed && e.u === v && e.v === u),
      )?.w ?? 1;
    return ["BFS", "άλλη"].map((caption, k) => {
      const r = rows[k];
      const n = r ? r.nodes.length - 1 : 0;
      return {
        id: `cost-${k}`,
        caption,
        places,
        nameOf: (j) =>
          !r ? "" : j < n ? `${r.nodes[j]}–${r.nodes[j + 1]}` : j === places - 1 ? "σύνολο" : "",
        hot: !s.finished && k === rows.length - 1 && n ? n - 1 : undefined,
        items: !r
          ? []
          : [
              ...r.nodes.slice(1).map((v, j) => ({
                id: `cost-${k}-${j}`,
                place: j,
                text: String(weight(r.nodes[j], v)),
                role: "plain" as NodeRole,
              })),
              {
                id: `sum-${k}`,
                place: places - 1,
                text: String(r.cost),
                role: (k === 0 ? "read" : "found") as NodeRole,
              },
            ],
      };
    });
  }
  return [waiting, dist];
}

/**
 * BfsScene: the graph with its distances, the rings tinted on the floor, and
 * in front the queue (or the stack) whose blocks slide as entries leave.
 */
export function BfsScene({
  state: s,
  layout,
  rings = true,
  places,
  testId = "bfs-scene",
}: {
  state: BfsState;
  layout: GraphLayout;
  /** tint the floor by distance, when the layout allows it */
  rings?: boolean;
  /** places of the shelves: at least the longest the queue gets */
  places?: number;
  testId?: string;
}) {
  const g = s.graph;
  const real = distances(g, s.starts);
  const wrong = new Set(wrongOf(s).map((w) => w.node));
  const waiting = s.queue.map((q) => q.node);
  const walked = new Set(s.path);
  const steps = new Set<string>();
  for (let i = 1; i < s.path.length; i++) {
    steps.add(keyOf(s.path[i - 1], s.path[i], g.directed));
    steps.add(keyOf(s.path[i], s.path[i - 1], g.directed));
  }

  const roleOf = (n: string): NodeRole => {
    if (s.mode === "path" || s.mode === "weights")
      return n === s.at ? "write" : walked.has(n) ? "found" : s.mode === "path" ? "read" : "plain";
    if (n === s.at) return "write";
    if (s.mode === "late" && waiting.filter((x) => x === n).length > 1) return "over";
    if (wrong.has(n)) return "over";
    if (s.mode === "waves") {
      if (s.dist[n] === undefined) return "plain";
      return !s.finished && s.dist[n] === s.ring ? "write" : "read";
    }
    if (waiting.includes(n)) return "move";
    if (s.order.includes(n)) return "read";
    return s.finished ? "off" : "plain";
  };
  const tree = new Set(s.tree);
  const edgeTone = (key: string): EdgeTone => {
    if (key === s.hot) return s.mode === "path" || s.mode === "weights" ? "good" : "now";
    if (steps.has(key)) return "good";
    if (s.mode === "weights") return "plain";
    if (s.mode !== "late" && tree.has(key)) return "hot";
    return s.finished || s.mode === "path" ? "dim" : "plain";
  };

  const strips = rings ? bandsOf(layout, real) : undefined;
  const bands: Band[] | undefined = strips
    ?.filter((b) => s.mode === "stack" || s.mode === "path" || b.distance <= s.ring)
    .map((b) => ({
      id: `ring-${b.distance}`,
      t0: b.t0,
      t1: b.t1,
      text: `απόσταση ${b.distance}`,
      on:
        s.mode === "waves"
          ? !s.finished && b.distance === s.ring
          : s.mode === "queue" && s.at !== undefined && b.distance === s.dist[s.at],
    }));

  const chips: GraphChip[] = [];
  if (s.at && s.mode !== "path" && s.mode !== "weights")
    chips.push({ id: "chip-at", node: s.at, text: "τώρα", tone: "hot" });
  if (s.at && s.mode === "path")
    chips.push({
      id: "chip-at",
      node: s.at,
      text: s.parent[s.at] ? `γονιός: ${s.parent[s.at]}` : "αφετηρία",
      tone: "hot",
    });
  if (s.via && s.verdict) {
    const again = s.mode === "late" && waiting.filter((x) => x === s.via).length > 1;
    chips.push({
      id: "chip-via",
      node: s.via,
      text: again ? "ξανά!" : s.verdict === "new" ? "νέος" : "γνωστός",
      tone: again ? "danger" : s.verdict === "new" ? "accent" : "muted",
    });
  }
  const size = Math.max(g.nodes.length, s.mode === "weights" ? 5 : 0, places ?? s.queue.length);
  if (waiting.length && s.mode !== "waves")
    chips.push({
      id: "chip-next",
      slot: ["queue", s.mode === "stack" ? waiting.length - 1 : 0],
      text: "επόμενος",
      tone: "ink",
    });

  return (
    <GraphScene
      testId={testId}
      nodes={g.nodes}
      layout={layout}
      edges={g.edges}
      directed={g.directed}
      weighted={s.mode === "weights"}
      roleOf={roleOf}
      edgeTone={edgeTone}
      bands={bands}
      badgeOf={(n) =>
        s.mode === "late" || s.mode === "weights" || s.dist[n] === undefined
          ? undefined
          : String(s.dist[n])
      }
      shelves={shelvesOf(s, size)}
      chips={chips}
      data={{
        "data-mode": s.mode,
        "data-at": s.at ?? "",
        "data-via": s.via ?? "",
        "data-verdict": s.verdict ?? "",
        "data-queue": waiting.join(","),
        "data-order": s.order.join(","),
        "data-dist": g.nodes.map((n) => s.dist[n] ?? -1).join(","),
        "data-path": s.path.join(","),
        "data-wrong": [...wrong].join(","),
        "data-rings": bands ? String(bands.length) : "",
      }}
      label={`Γράφος με ${g.nodes.length} κόμβους. ${CAPTION[s.mode]}: ${waiting.join(", ") || "άδεια"}. Αποστάσεις: ${g.nodes.map((n) => `${n} ${s.dist[n] ?? "άγνωστη"}`).join(", ")}.`}
    />
  );
}
