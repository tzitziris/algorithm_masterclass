"use client";

import {
  TreeScene,
  type NodeChip,
  type NodeRole,
  type Tray,
} from "@/components/viz/trees/TreeScene";
import type { Tree } from "@/lib/algorithms/trees/tree";
import {
  isHole,
  label,
  leftOf,
  parentOf,
  pqLayout,
  type PQState,
} from "@/lib/algorithms/priority-queues/pq";

/**
 * PQScene: the heap behind the queue, priority on the node and name on its
 * corner, and in front two shelves: who is waiting, in order of arrival, and
 * who came out, in order of service. Old entries are grey.
 */
export function PQScene({
  state: s,
  room,
  captions = ["ΑΝΑΜΟΝΗ", "ΒΓΗΚΑΝ"],
  testId = "pq-scene",
}: {
  state: PQState;
  /** places on the shelves, so that they do not grow during a run */
  room: { waiting: number; served: number };
  captions?: [string, string];
  testId?: string;
}) {
  const places = Math.max(s.places, s.entries.length, 1);
  const layout = pqLayout(s.entries, places);
  const pos = Object.fromEntries(s.entries.map((e, i) => [e.id, i]));
  const live = s.entries.filter((e) => !isHole(e));
  const tree: Tree = {
    root: live.length && !isHole(s.entries[0]) ? s.entries[0].id : null,
    nodes: Object.fromEntries(
      live.map((e) => {
        const i = pos[e.id];
        const kid = (c: number) => (s.entries[c] && !isHole(s.entries[c]) ? s.entries[c].id : null);
        return [
          e.id,
          { id: e.id, value: String(e.pri), left: kid(leftOf(i)), right: kid(leftOf(i) + 1) },
        ];
      }),
    ),
  };
  const path = new Set(s.path);
  const idle = s.current === undefined;
  const current = s.current === undefined ? undefined : s.entries[s.current];

  const roleOf = (id: string): NodeRole => {
    const i = pos[id];
    const e = s.entries[i];
    if (i === s.current) return "write";
    if (i === s.other) return "compare";
    if (e.stale) return "off";
    if (idle && i === 0) return "found";
    if (path.has(i)) return "moved";
    return "plain";
  };
  const chips: NodeChip[] = [];
  if (s.say && current && !isHole(current))
    chips.push({
      id: `chip-${current.name}`,
      node: current.id,
      text: s.say,
      tone: s.say === "παλιά" ? "danger" : "hot",
    });
  else if (idle && live.length && !isHole(s.entries[0]))
    chips.push({ id: "chip-next", node: s.entries[0].id, text: "επόμενος", tone: "done" });

  const trays: Tray[] = [
    {
      id: "waiting",
      caption: captions[0],
      cells: Math.max(room.waiting, 1),
      items: s.waiting.map((e) => ({
        id: `w-${e.name}`,
        text: label(e),
        role: current && current.name === e.name ? ("write" as const) : ("plain" as const),
      })),
    },
    {
      id: "served",
      caption: captions[1],
      cells: Math.max(room.served, 1),
      items: s.served.map((e) => ({
        id: `s-${e.name}-${e.seq}`,
        text: label(e),
        role: "found" as const,
      })),
    },
  ];

  return (
    <TreeScene
      testId={testId}
      tree={tree}
      layout={layout}
      roleOf={roleOf}
      hotEdge={(id) => {
        const i = pos[id];
        return (
          i > 0 &&
          ((i === s.current && parentOf(i) === s.other) ||
            (i === s.other && parentOf(i) === s.current) ||
            (path.has(i) && path.has(parentOf(i))))
        );
      }}
      badgeOf={(id) => {
        const e = s.entries[pos[id]];
        return { text: e.name, quiet: !!e.stale };
      }}
      hole={s.hole ? { depth: 0, col: layout.at[s.entries[0].id]?.col ?? 0 } : undefined}
      chips={chips}
      trays={trays}
      data={{
        "data-queue": live.map((e) => label(e) + (e.stale ? "*" : "")).join(","),
        "data-waiting": s.waiting.map(label).join(","),
        "data-served": s.served.map(label).join(","),
        "data-next": live.length && !isHole(s.entries[0]) ? s.entries[0].name : "",
        "data-now": s.now === undefined ? "" : String(s.now),
      }}
      label={`Ουρά προτεραιότητας: περιμένουν ${s.waiting.map(label).join(", ") || "κανείς"}. Βγήκαν: ${s.served.map(label).join(", ") || "κανείς"}.`}
    />
  );
}
