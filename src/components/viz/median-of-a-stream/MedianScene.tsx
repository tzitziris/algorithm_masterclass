"use client";

import {
  TreeScene,
  type NodeChip,
  type NodeRole,
  type Tray,
} from "@/components/viz/trees/TreeScene";
import {
  depthOf,
  HOLE,
  leftOf,
  levelsFor,
  parentOf,
  rightOf,
} from "@/lib/algorithms/binary-heaps/heap";
import {
  fmt,
  rankFor,
  type Half,
  type MedianState,
} from "@/lib/algorithms/median-of-a-stream/median";
import { useElementSize } from "@/hooks/useElementSize";
import { slotCol, type Layout, type Tree } from "@/lib/algorithms/trees/tree";

const MID = "mid";

/**
 * MedianScene: the answer at the back, and from it two heaps hanging down,
 * the lower half on the left (biggest on top) and the upper half on the right
 * (smallest on top). Their two tops stand next to the answer. In front, the
 * stream value by value, and the same values in order, where the middle is.
 */
export function MedianScene({
  state: s,
  testId = "median-scene",
}: {
  state: MedianState;
  testId?: string;
}) {
  // on a narrow stage the names of the halves would cover the answer
  const [box, size] = useElementSize<HTMLDivElement>();
  const roomy = size.width === 0 || size.width >= 560;
  const halves: Half[] = ["low", "high"];
  const levels = Math.max(
    s.levels ?? 1,
    levelsFor(Math.max(s.low.items.length, s.high.items.length, 1)),
  );
  // the answer is depth 0, the tops depth 1: a tree of levels + 1 levels
  const h = levels;
  const at: Layout["at"] = { [MID]: { depth: 0, col: slotCol(h, 0, 0) } };
  const tree: Tree = { root: MID, nodes: {} };
  const where: Record<string, { half: Half; i: number }> = {};
  for (const half of halves) {
    const items = s[half].items;
    items.forEach((item, i) => {
      if (item.id === HOLE.id) return;
      const d = depthOf(i);
      const pos = i - (2 ** d - 1);
      at[item.id] = { depth: d + 1, col: slotCol(h, d + 1, (half === "high" ? 2 ** d : 0) + pos) };
      where[item.id] = { half, i };
      const kid = (j: number) => (items[j] && items[j].id !== HOLE.id ? items[j].id : null);
      tree.nodes[item.id] = {
        id: item.id,
        value: String(item.value),
        left: kid(leftOf(i)),
        right: kid(rightOf(i)),
      };
    });
  }
  const top = (half: Half) => {
    const x = s[half].items[0];
    return x && x.id !== HOLE.id ? x.id : null;
  };
  tree.nodes[MID] = {
    id: MID,
    value: s.median === undefined ? "M" : fmt(s.median),
    left: top("low"),
    right: top("high"),
  };
  const layout: Layout = { cols: 2 ** (h + 1) - 1, rows: h + 1, at };
  const tops = new Set(s.tops ?? []);

  const roleOf = (id: string): NodeRole => {
    // between a new value and its answer, the old answer stays, hatched
    if (id === MID) return !s.tops ? "plain" : s.wrong ? "over" : "read";
    const { half, i } = where[id];
    const hs = s[half];
    if (id === s.moving) return "move";
    if (i === hs.current) return "write";
    if (i === hs.other) return "compare";
    if (i === 0 && s.bad?.includes(half)) return "over";
    if (i === 0 && tops.has(half)) return "found";
    if (hs.path.includes(i)) return "moved";
    return "plain";
  };
  const hotEdge = (id: string) => {
    const w = where[id];
    if (!w) return false;
    if (w.i === 0) return tops.has(w.half);
    const hs = s[w.half];
    const p = parentOf(w.i);
    return (
      (w.i === hs.current && p === hs.other) ||
      (w.i === hs.other && p === hs.current) ||
      (hs.path.includes(w.i) && hs.path.includes(p))
    );
  };

  const chips: NodeChip[] = [];
  if (s.say)
    chips.push({ id: "chip-mid", node: MID, text: s.say, tone: s.wrong ? "danger" : "done" });
  for (const half of halves) {
    const hs = s[half];
    const id = hs.current === undefined ? undefined : hs.items[hs.current]?.id;
    if (hs.say && id && id !== HOLE.id)
      chips.push({
        id: `chip-${half}`,
        node: id,
        text: hs.say === "ρίζα" ? "κορυφή" : hs.say,
        tone: ["σταματά", "ρίζα", "φύλλο"].includes(hs.say) ? "done" : "hot",
      });
  }

  // over each top: which half, and what kind of heap
  const pct = s.pct;
  for (const half of roomy ? halves : []) {
    const id = top(half);
    if (!id || chips.some((c) => c.node === id)) continue;
    const share = pct ? (half === "low" ? `${pct}%` : `${100 - pct}%`) : "μισό";
    const bad = s.bad?.includes(half) === true;
    chips.push({
      id: `chip-${half}-name`,
      node: id,
      text: `${half === "low" ? "κάτω" : "πάνω"} ${share} · ${s[half].kind}-heap`,
      tone: bad ? "danger" : s.side === half ? "accent" : "muted",
    });
  }

  // in front: the stream, and every value read so far, in order
  const all = halves.flatMap((half) =>
    s[half].items.filter((x) => x.id !== HOLE.id).map((x) => ({ ...x, half })),
  );
  const sorted = [...all].sort((a, b) => a.value - b.value || a.id.localeCompare(b.id));
  const n = sorted.length;
  const middle = new Set<number>(
    !n ? [] : pct ? [rankFor(pct, n) - 1] : n % 2 ? [(n - 1) / 2] : [n / 2 - 1, n / 2],
  );
  const answered = s.tops !== undefined;
  const current = (id: string) => {
    const w = where[id];
    return w !== undefined && s[w.half].current === w.i;
  };
  const trays: Tray[] = [
    {
      id: "stream",
      caption: "ΡΟΗ",
      cells: s.stream.length,
      items: s.stream.map((v, i) => ({
        id: `v${i}`,
        text: String(v),
        role:
          i === s.at && !answered
            ? ("write" as const)
            : s.at !== undefined && i <= s.at
              ? ("off" as const)
              : ("plain" as const),
      })),
    },
    {
      id: "sorted",
      caption: "ΣΕ ΣΕΙΡΑ",
      cells: s.stream.length,
      items: sorted.map((x, k) => ({
        id: `o-${x.id}`,
        text: String(x.value),
        role:
          x.id === s.moving
            ? ("move" as const)
            : current(x.id) && !answered
              ? ("write" as const)
              : answered && middle.has(k)
                ? ("found" as const)
                : ("plain" as const),
      })),
    },
  ];

  const [a, b] = halves.map((half) => s[half].items.filter((x) => x.id !== HOLE.id).length);
  return (
    <div ref={box} className="absolute inset-0">
      <TreeScene
        testId={testId}
        tree={tree}
        layout={layout}
        roleOf={roleOf}
        hotEdge={hotEdge}
        shelfLabel={(k) =>
          k === 0 ? (pct ? `${pct}%` : "διάμεσος") : k === 1 ? "κορυφές" : `βάθος ${k - 1}`
        }
        hole={halves.flatMap((half) =>
          s[half].hole === undefined
            ? []
            : [{ depth: 1, col: slotCol(h, 1, half === "high" ? 1 : 0) }],
        )}
        chips={chips}
        trays={trays}
        data={{
          "data-low": s.low.items.map((x) => (x.id === HOLE.id ? "_" : x.value)).join(","),
          "data-high": s.high.items.map((x) => (x.id === HOLE.id ? "_" : x.value)).join(","),
          "data-sizes": `${a},${b}`,
          "data-median": s.median === undefined ? "" : String(s.median),
          "data-medians": s.medians.join(","),
          "data-wrong": s.wrong ? "true" : "false",
          "data-sorted": sorted.map((x) => x.value).join(","),
        }}
        label={`Κάτω ${pct ? "μέρος" : "μισό"}, ${s.low.kind}-heap: ${
          a
            ? s.low.items
                .filter((x) => x.id !== HOLE.id)
                .map((x) => x.value)
                .join(", ")
            : "άδειο"
        }. Πάνω ${pct ? "μέρος" : "μισό"}, ${s.high.kind}-heap: ${
          b
            ? s.high.items
                .filter((x) => x.id !== HOLE.id)
                .map((x) => x.value)
                .join(", ")
            : "άδειο"
        }. ${answered ? `${pct ? `${pct}ό εκατοστημόριο` : "Διάμεσος"}: ${fmt(s.median)}.` : ""}`}
      />
    </div>
  );
}
