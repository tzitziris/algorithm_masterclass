"use client";

import { GridScene, type GridCell } from "@/components/viz/graphs/GridScene";
import type { GridState } from "@/lib/algorithms/breadth-first-search/bfs";

const H = { wall: 0.3, wave: 0.26, found: 0.12, empty: 0.05 };

/** The grid of a search: the last ring stands higher, the route back is green. */
export function WaveGrid({
  state: s,
  onCell,
  testId = "wave-grid",
}: {
  state: GridState;
  onCell?(id: number): void;
  testId?: string;
}) {
  const path = new Set(s.path);
  const cellOf = (id: number): GridCell => {
    if (s.walls.has(id)) return { text: "", role: "wall", h: H.wall };
    const d = s.dist[id];
    // the target carries its letter until the wave reaches it, then its distance too
    const goal = id === s.target;
    if (d < 0)
      return goal
        ? { text: "T", role: "compare", h: H.wave }
        : { text: "", role: "empty", h: H.empty };
    const text = goal ? `T${d}` : s.starts.includes(id) ? "S" : String(d);
    if (path.has(id)) return { text, role: "found", h: H.wave };
    if (d === s.wave && !s.finished) return { text, role: "write", h: H.wave };
    return { text, role: "read", h: H.found };
  };
  return (
    <GridScene
      testId={testId}
      rows={s.rows}
      cols={s.cols}
      cellOf={cellOf}
      onCell={onCell}
      nameOf={(id) =>
        `γραμμή ${Math.floor(id / s.cols) + 1}, στήλη ${(id % s.cols) + 1}${s.walls.has(id) ? ", τείχος" : s.dist[id] >= 0 ? `, απόσταση ${s.dist[id]}` : ""}`
      }
      data={{
        "data-wave": String(s.wave),
        "data-found": String(s.dist.filter((d) => d >= 0).length),
        "data-path": s.path.join(","),
        "data-target": s.target === undefined ? "" : String(s.dist[s.target]),
      }}
      label={`Πλέγμα ${s.rows} × ${s.cols} με ${s.walls.size} τείχη. Κύμα ως απόσταση ${s.wave}${s.path.length ? `, διαδρομή ${s.path.length - 1} βημάτων ως τον στόχο` : ""}.`}
    />
  );
}
