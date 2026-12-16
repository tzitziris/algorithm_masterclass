"use client";

import { HeapScene } from "@/components/viz/binary-heaps/HeapScene";
import type { Tray } from "@/components/viz/trees/TreeScene";
import type { HeapState } from "@/lib/algorithms/binary-heaps/heap";

/**
 * TopKScene: the small heap, and in front the stream value by value: the one
 * being read, the ones kept, the ones dropped at once, the ones that came in
 * and were pushed out later. Then the answer, and for words their counts.
 */
export function TopKScene({
  state: s,
  counts,
  room = 3,
  testId = "topk-scene",
}: {
  state: HeapState;
  /** places on the answer shelf */
  room?: number;
  /** words and their counts, for the most frequent words */
  counts?: [string, number][];
  testId?: string;
}) {
  const shelves: Tray[] = [];
  if (s.stream)
    shelves.push({
      id: "stream",
      caption: "ΡΟΗ",
      cells: s.stream.length,
      items: s.stream.map((v, i) => {
        const fate = s.fate?.[i];
        return {
          id: `v${i}`,
          text: String(v),
          role:
            i === s.at && fate === undefined
              ? ("write" as const)
              : fate === "in"
                ? ("found" as const)
                : fate === "out"
                  ? ("off" as const)
                  : fate === "gone"
                    ? ("moved" as const)
                    : ("plain" as const),
        };
      }),
    });
  if (counts)
    shelves.push({
      id: "counts",
      caption: "ΜΕΤΡΗΣΗ",
      cells: counts.length,
      items: counts.map(([w, c]) => ({
        id: `c${w}`,
        text: `${w}${c}`,
        role: s.items.some((x) => x.id === `f${w}`)
          ? ("found" as const)
          : s.left?.includes(`f${w}`)
            ? ("off" as const)
            : ("plain" as const),
      })),
    });
  if (s.result)
    shelves.push({
      id: "result",
      caption: "ΑΠΑΝΤΗΣΗ",
      cells: Math.max(room, s.result.length, 1),
      items: s.result.map((v) => ({
        id: `r-${v}`,
        text: String(v),
        role: "found" as const,
      })),
    });
  const fates = s.fate ?? [];
  return (
    <div
      className="absolute inset-0"
      data-testid={testId}
      data-kept={[...s.items.filter((x) => x.id !== "hole").map((x) => x.value)]
        .sort((a, b) => b - a)
        .join(",")}
      data-top={s.items[0] && s.items[0].id !== "hole" ? String(s.items[0].value) : ""}
      data-dropped={String(fates.filter((f) => f === "out").length)}
      data-result={(s.result ?? []).join(",")}
    >
      <HeapScene
        testId={`${testId}-heap`}
        state={s}
        shelves={shelves}
        tagOf={counts ? (id) => (id.startsWith("f") ? id.slice(1) : undefined) : undefined}
      />
    </div>
  );
}
