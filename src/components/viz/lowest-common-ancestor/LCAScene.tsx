"use client";

import {
  TreeScene,
  type NodeChip,
  type NodeRole,
  type Tray,
} from "@/components/viz/trees/TreeScene";
import { lcaOf, type LCAState } from "@/lib/algorithms/lowest-common-ancestor/lca";
import { under, type Layout } from "@/lib/algorithms/trees/tree";

/**
 * LCAScene: the two nodes of the question carry the names p and q, also when
 * they are pointers that climb. A call that has returned leaves its answer on
 * the corner of its node, and whatever cannot matter any more is grey.
 */
export function LCAScene({
  state: s,
  layout,
  ghosts,
  onSlot,
  onNode,
  testId = "lca-scene",
}: {
  state: LCAState;
  layout: Layout;
  ghosts?: boolean;
  onSlot?(depth: number, pos: number): (() => void) | undefined;
  onNode?(id: string): { name: string; run(): void } | undefined;
  testId?: string;
}) {
  const at = s.current;
  const { p, q } = s.at ?? s;
  const inside = s.inside === undefined ? undefined : new Set(under(s.tree, s.inside));
  const skipped = new Set(s.skipped);
  const path = new Set(s.path);
  const mine = new Set(s.ancestors);
  /** the plain recursion answers even when a node is missing */
  const right = s.answer == null || lcaOf(s.tree, s.p, s.q) === s.answer;

  const roleOf = (id: string): NodeRole => {
    if (id === s.answer) return right ? "found" : "over";
    if (id === at) return "write";
    if (id === p || id === q) return "move";
    if (skipped.has(id) || s.returned[id] === null || (inside && !inside.has(id))) return "off";
    if (s.returned[id] !== undefined || mine.has(id)) return "read";
    return path.has(id) ? "moved" : "plain";
  };

  /** one chip per node, so that two texts never cover each other */
  const texts = new Map<string, string[]>();
  const say = (id: string, text: string) => texts.set(id, [...(texts.get(id) ?? []), text]);
  if (p === q) say(p, "p = q");
  else {
    say(p, "p");
    say(q, "q");
  }
  if (s.answer != null) say(s.answer, right ? "κοινός πρόγονος" : "λάθος απάντηση");
  const { root } = s.tree;
  if (s.answer === null && root)
    say(root, s.found === undefined ? "απάντηση: null" : `βρέθηκαν ${s.found} από 2: null`);
  if (at !== undefined && at !== s.answer) {
    const value = s.returned[at];
    if (value !== undefined) say(at, `επιστρέφει ${value ?? "null"}`);
    else if (s.say) say(at, s.say);
  }
  const chips: NodeChip[] = [...texts].map(([node, parts]) => ({
    id: `chip-${node}`,
    node,
    text: parts.join(" · "),
    tone: node === s.answer ? (right ? "done" : "danger") : node === at ? "hot" : "ink",
  }));

  const trays: Tray[] = s.ancestors
    ? [
        {
          id: "ancestors",
          caption: "ΠΡΟΓΟΝΟΙ",
          cells: Math.max(layout.rows, s.ancestors.length),
          items: s.ancestors.map((id) => ({
            id,
            text: s.tree.nodes[id].value,
            role: id === s.answer ? "found" : id === at ? "write" : "read",
          })),
        },
      ]
    : [];
  const answer = s.answer === undefined ? "" : (s.answer ?? "null");
  return (
    <TreeScene
      testId={testId}
      tree={s.tree}
      layout={layout}
      roleOf={roleOf}
      hotEdge={(child) => path.has(child) && (s.inside === undefined || child !== s.tree.root)}
      badgeOf={(id) => {
        const v = s.returned[id];
        // the chip over these nodes already says it
        if (v === undefined || id === at || id === s.answer) return undefined;
        if (s.answer === null && id === root) return undefined;
        return v === null ? { text: "–", quiet: true } : v;
      }}
      ghosts={ghosts}
      chips={chips}
      trays={trays}
      onSlot={onSlot}
      onNode={onNode}
      data={{
        "data-p": p,
        "data-q": q,
        "data-current": at ?? "",
        "data-path": s.path.join(","),
        "data-answer": answer,
        "data-right": String(right),
        "data-returned": Object.entries(s.returned)
          .map(([k, v]) => `${k}:${v ?? "-"}`)
          .join(","),
      }}
      label={`Δυαδικό δέντρο με ${Object.keys(s.tree.nodes).length} κόμβους. p: ${s.p}, q: ${s.q}.${at ? ` Τώρα: ${at}.` : ""}${answer ? ` Απάντηση: ${answer}.` : ""}`}
    />
  );
}
