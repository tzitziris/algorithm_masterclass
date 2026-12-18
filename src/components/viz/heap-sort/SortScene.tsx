"use client";

import {
  TreeScene,
  type NodeChip,
  type NodeRole,
  type Tray,
} from "@/components/viz/trees/TreeScene";
import {
  heapLayout,
  parentOf,
  treeOf,
  valuesOf,
  type HeapState,
} from "@/lib/algorithms/binary-heaps/heap";

/**
 * SortScene: heap sort on one array. The heap is the tree at the back; the
 * array is the shelf in front, with a wall (the fence) before the sorted part.
 * Sorted items stay where they stand in the tree, faded and cut off from their
 * parent, with a tick; on the shelf they are green. With `leaky` (the trap)
 * the cut pointers stay, because the code still follows them.
 */
export function SortScene({
  state: s,
  tags,
  leaky = false,
  testId = "sort-scene",
}: {
  state: HeapState;
  /** a letter after the value of an item, to tell equal values apart */
  tags?: Record<string, string>;
  leaky?: boolean;
  testId?: string;
}) {
  const n = s.items.length;
  const end = s.end ?? n;
  const layout = heapLayout(s.items, Math.max(n, 1));
  const pos = Object.fromEntries(s.items.map((x, i) => [x.id, i]));
  const tree = treeOf(s.items);
  const name = (id: string, value: number) => `${value}${tags?.[id] ?? ""}`;
  for (const nd of Object.values(tree.nodes)) {
    nd.value = name(nd.id, +nd.value);
    if (!leaky) {
      if (nd.left && pos[nd.left] >= end) nd.left = null;
      if (nd.right && pos[nd.right] >= end) nd.right = null;
    }
  }
  const path = new Set(s.path);
  const stale = new Set(s.stale ?? []);
  const sorted = (i: number) => i >= end;

  const roleAt = (i: number, shelf: boolean): NodeRole => {
    if (stale.has(i)) return "over";
    if (i === s.current) return "write";
    if (i === s.other) return sorted(i) ? "over" : "compare";
    if (sorted(i)) return shelf ? "found" : "off";
    if (path.has(i)) return "moved";
    if (i === 0 && s.current === undefined && s.answer === undefined && n > 0) return "read";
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
    if (id && !chips.some((c) => c.node === id))
      chips.push({ id: `chip-${i}`, node: id, text, tone });
  };
  for (const i of stale) chip(i, sorted(i) ? "χαλασμένο" : "γύρισε στον heap", "danger");
  if (s.other !== undefined && sorted(s.other) && s.current !== undefined && !sorted(s.current))
    chip(s.other, "πίσω από τον φράχτη!", "danger");
  if (s.say)
    chip(
      s.current,
      s.say === "ρίζα" ? "κορυφή" : s.say,
      ["σταματά", "φύλλο", "στη θέση του"].includes(s.say) ? "done" : "hot",
    );
  if (s.current === undefined && s.answer === undefined && end > 1)
    chip(0, s.kind === "max" ? "το μεγαλύτερο" : "το μικρότερο", "accent");

  const trays: Tray[] = [
    {
      id: "array",
      caption: "a[ ]",
      cells: Math.max(n, 1),
      fence: end,
      items: s.items.map((x, i) => ({
        id: x.id,
        text: name(x.id, x.value),
        role: roleAt(i, true),
      })),
    },
  ];
  const values = valuesOf(s.items);
  return (
    <TreeScene
      testId={testId}
      tree={tree}
      layout={layout}
      roleOf={(id) => roleAt(pos[id], false)}
      hotEdge={(id) => hot(pos[id])}
      badgeOf={(id) => (roleAt(pos[id], false) === "off" ? { text: "✓" } : undefined)}
      chips={chips}
      trays={trays}
      data={{
        "data-kind": s.kind,
        "data-array": values.join(","),
        "data-end": String(end),
        "data-sorted": values.slice(end).join(","),
        "data-heap": values.slice(0, end).join(","),
        "data-current": s.current === undefined ? "" : String(s.current),
        "data-stale": [...stale].join(","),
        "data-round": String(s.round ?? 0),
        "data-answer": s.answer === undefined ? "" : String(s.answer),
      }}
      label={`Heap sort σε ${n} στοιχεία. Heap: ${values.slice(0, end).join(", ") || "κανένα"}. Ταξινομημένα πίσω από τον φράχτη: ${values.slice(end).join(", ") || "κανένα"}.`}
    />
  );
}
