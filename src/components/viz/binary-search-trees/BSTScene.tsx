"use client";

import {
  TreeScene,
  type NodeChip,
  type NodeRole,
  type Tray,
} from "@/components/viz/trees/TreeScene";
import { boundsText, inOrder, type BSTState } from "@/lib/algorithms/binary-search-trees/bst";
import { inorderLayout } from "@/lib/algorithms/trees/tree";

/**
 * BSTScene: one column per value, smaller values to the left. The shelf in
 * front shows the same values in a row, each under its node, so the search in
 * the tree is seen as a search in a sorted row. Ruled out values are grey.
 */
export function BSTScene({
  state: s,
  onNode,
  picked,
  testId = "bst-scene",
}: {
  state: BSTState;
  onNode?(id: string): { name: string; run(): void } | undefined;
  /** node chosen by the reader, in a lab */
  picked?: string;
  testId?: string;
}) {
  const layout = inorderLayout(s.plan);
  const path = new Set(s.path);
  const off = new Set(s.off);
  const out = new Set(s.out);
  const ok = new Set(s.ok);
  const smaller = new Set(s.smaller);
  const bigger = new Set(s.bigger);
  const rule = smaller.size + bigger.size > 0;

  const roleOf = (id: string): NodeRole => {
    if (id === picked) return "compare";
    if (id === s.wrong) return "over";
    if (id === s.answer || id === s.added) return "found";
    if (id === s.current) return "write";
    if (smaller.has(id) || id === s.best) return "read";
    if (bigger.has(id)) return "move";
    if (off.has(id)) return "off";
    if (rule) return "plain";
    if (out.has(id) || ok.has(id)) return "found";
    return path.has(id) ? "moved" : "plain";
  };

  const chips: NodeChip[] = [];
  const chip = (node: string, text: string, tone: NodeChip["tone"]) =>
    chips.push({ id: `chip-${node}`, node, text, tone });
  const { root } = s.tree;
  if (s.current !== undefined && s.say) chip(s.current, s.say, "hot");
  if (s.added !== undefined && s.x !== undefined) chip(s.added, "νέος κόμβος", "done");
  if (s.answer != null && s.x !== undefined)
    chip(s.answer, Number(s.answer) === s.x ? "βρέθηκε" : "απάντηση", "done");
  if (s.answer === null && s.empty) chip(s.empty.parent, `δεν υπάρχει ${s.x}`, "danger");
  else if (s.answer === null && root) chip(root, "δεν υπάρχει", "danger");
  if (s.wrong !== undefined)
    chip(
      s.wrong,
      s.verdict
        ? "χαλάει τον κανόνα"
        : s.bounds
          ? `έξω από ${boundsText(s.bounds)}`
          : "λάθος πλευρά",
      "danger",
    );
  if (s.verdict && root)
    chip(
      root,
      s.wrong === undefined ? "true" : "λέει true",
      s.wrong === undefined ? "done" : "hot",
    );

  const row = s.shelf === "all" ? inOrder(s.tree) : s.out;
  const trays: Tray[] = s.shelf
    ? [
        {
          id: "sorted",
          caption: "ΣΕ ΣΕΙΡΑ",
          cells: layout.cols,
          aligned: true,
          items: row.map((id) => ({ id, text: id, role: roleOf(id) })),
        },
      ]
    : [];

  const asked = s.x !== undefined && !s.tree.nodes[String(s.x)] ? String(s.x) : undefined;
  const answer = s.answer === undefined ? "" : (s.answer ?? "null");
  return (
    <TreeScene
      testId={testId}
      tree={s.tree}
      layout={layout}
      roleOf={roleOf}
      hotEdge={(child) => path.has(child) || (child === s.added && path.size > 0)}
      empty={s.empty}
      hole={s.empty && asked ? layout.at[asked] : undefined}
      chips={chips}
      trays={trays}
      onNode={onNode}
      data={{
        "data-current": s.current ?? "",
        "data-path": s.path.join(","),
        "data-off": s.off.join(","),
        "data-out": s.out.join(","),
        "data-answer": answer,
        "data-wrong": s.wrong ?? "",
        "data-verdict": s.verdict === undefined ? "" : String(s.verdict),
        "data-values": inOrder(s.tree).join(","),
        "data-rows": String(layout.rows),
      }}
      label={`Δυαδικό δέντρο με ${Object.keys(s.tree.nodes).length} κόμβους σε ${layout.rows} επίπεδα.${s.x !== undefined ? ` Τιμή: ${s.x}.` : ""}${s.current ? ` Τώρα: ${s.current}.` : ""}${answer ? ` Απάντηση: ${answer}.` : ""}`}
    />
  );
}
