"use client";

import {
  TreeScene,
  type NodeChip,
  type NodeRole,
  type Tray,
} from "@/components/viz/trees/TreeScene";
import { idsInOrder, valuesOf, type DelState } from "@/lib/algorithms/bst-deletion/deletion";
import { inorderLayout, levels, type Layout } from "@/lib/algorithms/trees/tree";

/** Columns of the tree before the operation, shelves of the tree as it is now. */
export function layoutOf(s: DelState): Layout {
  const base = inorderLayout(s.base);
  const depth: Record<string, number> = {};
  levels(s.tree).forEach((level, k) => level.forEach((id) => (depth[id] = k)));
  return {
    ...base,
    at: Object.fromEntries(
      Object.entries(base.at).map(([id, p]) => [id, { col: p.col, depth: depth[id] ?? p.depth }]),
    ),
  };
}

/**
 * DelScene: every node keeps its column while a value leaves, so what moves is
 * only what really changes: one child goes up a shelf, or one node takes
 * another value. The shelf in front shows the values that are left, in order.
 */
export function DelScene({
  state: s,
  onNode,
  testId = "del-scene",
}: {
  state: DelState;
  onNode?(id: string): { name: string; run(): void } | undefined;
  testId?: string;
}) {
  const layout = layoutOf(s);
  const { nodes, root } = s.tree;
  const path = new Set(s.path);
  const lost = new Set(s.lost);
  const dead = new Set(s.dead);
  const search = s.asked !== undefined;

  const roleOf = (id: string): NodeRole => {
    if (id === s.target || lost.has(id)) return "over";
    if (search && id === s.current && s.answer !== undefined) return s.answer ? "found" : "over";
    if (id === s.heir) return "read";
    if (id === s.current) return "write";
    if (id === s.filled || id === s.lifted) return "found";
    if (dead.has(id)) return "off";
    if (s.counts[id] !== undefined) return (["read", "compare", "move"] as const)[s.counts[id]];
    return path.has(id) ? "moved" : "plain";
  };

  /** one chip per node, so that two texts never cover each other */
  const texts = new Map<string, { parts: string[]; tone: NodeChip["tone"] }>();
  const say = (id: string | null | undefined, text: string, tone: NodeChip["tone"]) => {
    if (id == null || !nodes[id]) return;
    const old = texts.get(id);
    texts.set(id, { parts: [...(old?.parts ?? []), text], tone: old?.tone ?? tone });
  };
  if (s.current !== undefined && s.say)
    say(s.current, s.say, s.answer === undefined ? "hot" : s.answer ? "done" : "danger");
  else if (s.target !== undefined && s.ignored === undefined) say(s.target, "να φύγει", "danger");
  if (s.heir !== undefined) say(s.heir, "αντικαταστάτης", "accent");
  if (s.handle !== undefined)
    say(
      s.handle,
      s.ignored === undefined ? "root" : "root: ακόμη εδώ",
      s.ignored === undefined ? (s.gone ? "done" : "ink") : "danger",
    );
  if (s.ignored != null) say(s.ignored, "επιστράφηκε", "muted");
  if (s.filled !== undefined) say(s.filled, `πήρε το ${nodes[s.filled]?.value}`, "done");
  if (s.lifted !== undefined && s.handle === undefined) say(s.lifted, "ανέβηκε", "done");
  if (s.lost.length) say(s.lost[0], "χάθηκαν", "danger");
  if (s.missing && root) say(root, `δεν υπάρχει ${s.x}`, "danger");
  const chips: NodeChip[] = [...texts].map(([node, c]) => ({
    id: `chip-${node}`,
    node,
    text: c.parts.join(" · "),
    tone: c.tone,
  }));

  const trays: Tray[] = [
    {
      id: "sorted",
      caption: "ΣΕ ΣΕΙΡΑ",
      cells: layout.cols,
      aligned: true,
      items: idsInOrder(s.tree).map((id) => ({ id, text: nodes[id].value, role: roleOf(id) })),
    },
  ];
  // a leaf that left, or a whole subtree: its place stays empty
  const hole = s.gone !== undefined && s.lifted === undefined ? layout.at[s.gone] : undefined;
  return (
    <TreeScene
      testId={testId}
      tree={s.tree}
      layout={layout}
      roleOf={roleOf}
      hotEdge={(child) => path.has(child) || child === s.lifted}
      badgeOf={(id) => (dead.has(id) && id !== s.current ? { text: "×", quiet: true } : undefined)}
      hole={hole}
      chips={chips}
      trays={trays}
      onNode={onNode}
      data={{
        "data-values": valuesOf(s.tree).join(","),
        "data-path": s.path.join(","),
        "data-root": root === null ? "" : nodes[root].value,
        "data-target": s.target ?? "",
        "data-heir": s.heir ?? "",
        "data-gone": s.gone ?? "",
        "data-lifted": s.lifted ?? "",
        "data-lost": s.lost.join(","),
        "data-dead": s.dead.join(","),
      }}
      label={`Δέντρο αναζήτησης με τιμές ${valuesOf(s.tree).join(", ")}.${s.x !== undefined ? ` Διαγραφή: ${s.x}.` : ""}`}
    />
  );
}
