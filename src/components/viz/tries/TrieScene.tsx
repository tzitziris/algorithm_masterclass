"use client";

import {
  TreeScene,
  type NodeChip,
  type NodeRole,
  type Tray,
} from "@/components/viz/trees/TreeScene";
import {
  ALPHABET,
  childId,
  childrenOf,
  letterOf,
  parentOf,
  ROOT,
  trieLayout,
  type TrieState,
} from "@/lib/algorithms/tries/trie";
import type { Tree } from "@/lib/algorithms/trees/tree";

/**
 * TrieScene: every shelf is one more letter, and a tick on the corner of a node
 * says that a word ends there. The shelf in front shows the question letter by
 * letter, the words that came out, or the places one node keeps for children.
 */
export function TrieScene({
  state: s,
  words,
  onNode,
  testId = "trie-scene",
}: {
  state: TrieState;
  /** show the words that come out, and room for this many */
  words?: number;
  onNode?(id: string): { name: string; run(): void } | undefined;
  testId?: string;
}) {
  const layout = trieLayout(s.plan);
  const ids = [ROOT, ...s.nodes];
  const tree: Tree = {
    root: ROOT,
    nodes: Object.fromEntries(
      ids.map((id) => [id, { id, value: letterOf(id), left: null, right: null }]),
    ),
  };
  const path = new Set(s.path);
  const ends = new Set(s.ends);
  const added = new Set(s.added);
  const out = new Set(s.out);
  const last = s.path.at(-1);
  const listing = words !== undefined;

  const roleOf = (id: string): NodeRole => {
    if (id === s.answer) return "found";
    if (id === last && s.missing === undefined && s.slots === undefined) {
      if (s.answer === true) return "found";
      if (s.answer === false) return "over";
    }
    if (id === s.current) return "write";
    if (id === s.best) return "read";
    if (out.has(id) || added.has(id)) return "found";
    if (path.has(id)) return "moved";
    // only what hangs from the prefix can come out
    if (listing && s.word && !id.startsWith(s.word)) return "off";
    return "plain";
  };

  const chips: NodeChip[] = [];
  const chip = (node: string | undefined, text: string, tone: NodeChip["tone"]) => {
    if (node !== undefined && tree.nodes[node] && !chips.some((c) => c.node === node))
      chips.push({ id: `chip-${node}`, node, text, tone });
  };
  if (typeof s.answer === "string")
    chip(s.answer, s.best === undefined ? "τέλος λέξης" : "η μακρύτερη", "done");
  if (s.missing !== undefined)
    chip(parentOf(s.missing), `δεν έχει ${letterOf(s.missing)}`, "danger");
  if (s.missing === undefined && s.answer === true) chip(last, "λέξη", "done");
  if (s.missing === undefined && s.answer === false) chip(last, "μόνο αρχή λέξης", "danger");
  if (s.say) chip(s.current ?? last, s.say, "hot");
  if (s.answer === undefined) chip(s.best, "υποψήφια", "accent");

  const letters = Array.from(s.word ?? "");
  const trays: Tray[] =
    s.slots !== undefined
      ? [
          {
            id: "slots",
            caption: `ΠΑΙΔΙΑ: ${letterOf(s.slots)}`,
            cells: ALPHABET.length,
            items: Array.from(ALPHABET, (letter) => ({
              id: letter,
              text: letter,
              role: ids.includes(childId(s.slots!, letter)) ? ("found" as const) : ("off" as const),
            })),
          },
        ]
      : listing
        ? [
            {
              id: "words",
              caption: "ΒΓΗΚΑΝ",
              cells: Math.max(words, 1),
              items: s.out.map((w) => ({ id: w, text: w, role: "found" as const })),
            },
          ]
        : letters.length
          ? [
              {
                id: "letters",
                caption: "ΛΕΞΗ",
                cells: letters.length,
                items: letters.map((text, i) => ({
                  id: String(i),
                  text,
                  role:
                    typeof s.answer === "string" && i < s.answer.length
                      ? ("found" as const)
                      : i < s.at
                        ? ("moved" as const)
                        : i === s.at && s.missing !== undefined
                          ? ("over" as const)
                          : ("plain" as const),
                })),
              },
            ]
          : [];

  const holes = [...s.gone, ...(s.missing === undefined ? [] : [s.missing])]
    .map((id) => layout.at[id])
    .filter((p) => p !== undefined);
  const answer = s.answer === undefined ? "" : String(s.answer);
  return (
    <TreeScene
      testId={testId}
      tree={tree}
      layout={layout}
      parents={Object.fromEntries(s.nodes.map((id) => [id, parentOf(id)]))}
      roleOf={roleOf}
      hotEdge={(id) => path.has(id)}
      badgeOf={(id) => (ends.has(id) ? "✓" : undefined)}
      hole={holes}
      chips={chips}
      trays={trays}
      onNode={onNode}
      data={{
        "data-nodes": String(s.nodes.length),
        "data-words": s.ends.join(","),
        "data-path": s.path.join(","),
        "data-current": s.current ?? "",
        "data-missing": s.missing ?? "",
        "data-out": s.out.join(","),
        "data-answer": answer,
        "data-children": childrenOf(s, s.current ?? ROOT).length.toString(),
      }}
      label={`Trie με ${s.nodes.length} κόμβους και λέξεις: ${s.ends.join(", ") || "καμία"}.${s.word ? ` Ερώτηση: ${s.word}.` : ""}${answer ? ` Απάντηση: ${answer}.` : ""}`}
    />
  );
}
