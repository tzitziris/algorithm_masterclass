"use client";

import {
  TreeScene,
  type NodeChip,
  type NodeRole,
  type Tray,
} from "@/components/viz/trees/TreeScene";
import {
  heapLayout,
  HOLE,
  parentOf,
  placeOf,
  treeOf,
  type HeapState,
} from "@/lib/algorithms/binary-heaps/heap";

/**
 * HeapScene: the heap as a tree, one shelf per level, and the same items in
 * front as the array that really stores them. A swap moves both the node and
 * its cell. Roles follow places: the one that moves, the one it is compared
 * with, places checked, places a search skipped.
 */
export function HeapScene({
  state: s,
  onNode,
  shelves,
  tagOf,
  testId = "heap-scene",
}: {
  state: HeapState;
  onNode?(id: string): { name: string; run(): void } | undefined;
  /** shelves in front instead of the array and what came out */
  shelves?: Tray[];
  /** a name on the corner of a node */
  tagOf?(id: string): string | undefined;
  testId?: string;
}) {
  const items = s.items.filter((x) => x.id !== HOLE.id);
  const placed = s.items.map((x, i) => ({ ...x, i })).filter((x) => x.id !== HOLE.id);
  const layout = heapLayout(s.items, Math.max(s.places, s.items.length, 1));
  const pos = Object.fromEntries(placed.map((x) => [x.id, x.i]));
  const tree = treeOf(s.items);
  delete tree.nodes[HOLE.id];
  if (tree.root === HOLE.id) tree.root = null;
  for (const nd of Object.values(tree.nodes)) {
    if (nd.left === HOLE.id) nd.left = null;
    if (nd.right === HOLE.id) nd.right = null;
  }
  const path = new Set(s.path);
  const checked = new Set(s.checked);
  const skipped = new Set(s.skipped);
  const broken = new Set(s.broken ?? []);
  const done = s.answer !== undefined;

  const roleAt = (i: number, id: string): NodeRole => {
    if (i === s.bad || (s.bad !== undefined && i === parentOf(s.bad))) return "over";
    if (broken.has(i) || broken.has(2 * i + 1) || broken.has(2 * i + 2)) return "over";
    if (i === s.current) return "write";
    if (i === s.other) return "compare";
    if (skipped.has(i)) return "off";
    if (checked.has(i)) return "found";
    if (done && i === 0 && (typeof s.answer === "number" || checked.size > 0)) return "found";
    if (id === s.added && s.current === undefined) return "found";
    if (path.has(i)) return "moved";
    if (s.done !== undefined && i >= s.done) return "found";
    return "plain";
  };
  const hot = (i: number) =>
    i > 0 &&
    ((i === s.current && parentOf(i) === s.other) ||
      (i === s.other && parentOf(i) === s.current) ||
      (path.has(i) && path.has(parentOf(i))));

  const chips: NodeChip[] = [];
  const chip = (i: number | undefined, text: string, tone: NodeChip["tone"]) => {
    const id = i === undefined ? undefined : s.items[i]?.id;
    if (id && id !== HOLE.id && !chips.some((c) => c.node === id))
      chips.push({ id: `chip-${i}`, node: id, text, tone });
  };
  if (s.bad !== undefined) chip(s.bad, "σπάει ο κανόνας", "danger");
  if (s.say)
    chip(
      s.current,
      s.say,
      ["σταματά", "ρίζα", "βρέθηκε", "φύλλο"].includes(s.say) ? "done" : "hot",
    );
  if (done && typeof s.answer === "number") chip(0, `επόμενο: ${items[0]?.value ?? "–"}`, "done");

  const places = Math.max(s.places, s.items.length);
  const trays: Tray[] = shelves ?? [
    {
      id: "array",
      caption: "a[ ]",
      cells: Math.max(places, 1),
      items: s.items.map((x, i) =>
        x.id === HOLE.id
          ? { id: `gap-${i}`, text: "·", role: "off" as const }
          : { id: x.id, text: String(x.value), role: roleAt(i, x.id) },
      ),
    },
  ];
  if (s.out.length && !shelves)
    trays.push({
      id: "out",
      caption: "ΒΓΗΚΕ",
      cells: 1,
      items: s.out.map((v, k) => ({ id: `out-${k}`, text: String(v), role: "found" as const })),
    });

  return (
    <TreeScene
      testId={testId}
      tree={tree}
      layout={layout}
      roleOf={(id) => roleAt(pos[id], id)}
      hotEdge={(id) => hot(pos[id])}
      badgeOf={(id) =>
        tagOf?.(id) !== undefined
          ? { text: tagOf(id)! }
          : s.numbers
            ? { text: String(pos[id]), quiet: !path.has(pos[id]) }
            : s.badges?.[pos[id]] !== undefined
              ? { text: s.badges[pos[id]], quiet: s.badges[pos[id]] === "0" }
              : undefined
      }
      hole={s.hole === undefined ? undefined : placeOf(s.hole, places)}
      chips={chips}
      trays={trays}
      onNode={onNode}
      data={{
        "data-kind": s.kind,
        "data-values": items.map((x) => x.value).join(","),
        "data-array": s.items.map((x) => (x.id === HOLE.id ? "_" : x.value)).join(","),
        "data-current": s.current === undefined ? "" : String(s.current),
        "data-out": s.out.join(","),
        "data-bad": s.bad === undefined ? "" : String(s.bad),
        "data-broken": (s.broken ?? []).join(","),
        "data-answer": s.answer === undefined ? "" : String(s.answer),
      }}
      label={`${s.kind === "min" ? "Min" : "Max"}-heap με ${items.length} στοιχεία: ${items.map((x) => x.value).join(", ") || "κανένα"}.${items.length ? ` Στη ρίζα το ${items[0].value}.` : ""}`}
    />
  );
}
