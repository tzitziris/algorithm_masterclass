/**
 * 2D Arrays lesson, executed for real and recorded:
 *  - access m[r][c] through the row-major index k = r·C + c,
 *  - row-by-row and column-by-column walks, with a simple cache model
 *    (one cache line of LINE cells is kept; touching another line loads it),
 *  - the 4 neighbours of a cell with bounds checks,
 *  - rotation by 90° clockwise as transpose + reverse every row.
 * Every state lists the cells with their current position, so the scene can
 * slide cubes between steps (rotation) with the same keys.
 */
import { TraceRecorder, type Trace } from "@/lib/trace/types";

export const BASE = 200;
export const CELL_BYTES = 4;
/** cells per cache line in the teaching model (16 bytes) */
export const LINE = 4;

export interface GridCell {
  id: string;
  v: number;
  r: number;
  c: number;
}

export interface Probe {
  r: number;
  c: number;
  dir: string;
  ok: boolean;
}

export interface GridState {
  rows: number;
  cols: number;
  cells: GridCell[];
  /** show the memory strip under the grid */
  memory: boolean;
  /** cell in focus (access, centre of the neighbours) */
  focus?: string;
  /** cells already visited by a walk, in order */
  visited: string[];
  /** cell being visited now */
  cur?: string;
  /** strip indexes of the previous and current visit */
  stride?: { from: number; to: number };
  /** neighbour probes made so far */
  probes?: Probe[];
  /** cache model: line currently loaded and loads so far */
  cache?: { line: number | null; loads: number };
  /** rotation phase */
  phase?: "start" | "transpose" | "reverse";
}

export interface GridRun {
  trace: Trace<GridState>;
}

export const cellId = (r: number, c: number) => `${r}-${c}`;
export const flatIndex = (r: number, c: number, cols: number) => r * cols + c;
export const addressOf = (k: number) => BASE + CELL_BYTES * k;

export function cellsOf(m: readonly (readonly number[])[]): GridCell[] {
  return m.flatMap((row, r) => row.map((v, c) => ({ id: cellId(r, c), v, r, c })));
}

const base = (m: readonly (readonly number[])[], memory: boolean): GridState => ({
  rows: m.length,
  cols: m[0]?.length ?? 0,
  cells: cellsOf(m),
  memory,
  visited: [],
});

/** Access m[r][c]: compute k = r·C + c, then read one cell. */
export function traceAccess(m: readonly (readonly number[])[], r: number, c: number): GridRun {
  const R = m.length;
  const C = m[0].length;
  const rec = new TraceRecorder<GridState>(["reads"]);
  const k = flatIndex(r, c, C);
  rec.push({
    state: { ...base(m, true), focus: cellId(r, c) },
    line: "index",
    message: `Κελί (${r}, ${c}) σε πίνακα ${R}×${C}: θέση στη μνήμη k = ${r}·${C} + ${c} = **${k}**, διεύθυνση ${BASE} + ${CELL_BYTES}·${k} = ${addressOf(k)}.`,
    vars: { r, c, k },
  });
  rec.count("reads");
  rec.push({
    state: { ...base(m, true), focus: cellId(r, c), cur: cellId(r, c) },
    line: "read",
    message: `Ένα διάβασμα: m[${r}][${c}] = **${m[r][c]}**. Κανένα ψάξιμο, O(1).`,
    vars: { r, c, k, value: m[r][c] },
  });
  return { trace: rec.steps };
}

/** Walk every cell in the given order, recording memory strides and cache-line loads. */
export function traceWalk(m: readonly (readonly number[])[], order: "rows" | "cols"): GridRun {
  const R = m.length;
  const C = m[0].length;
  const rec = new TraceRecorder<GridState>(["visits", "loads"]);
  const visited: string[] = [];
  let line: number | null = null;
  let prev: number | null = null;
  const seq: [number, number][] = [];
  if (order === "rows") for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) seq.push([r, c]);
  else for (let c = 0; c < C; c++) for (let r = 0; r < R; r++) seq.push([r, c]);
  for (const [r, c] of seq) {
    const k = flatIndex(r, c, C);
    rec.count("visits");
    const ln = Math.floor(k / LINE);
    const miss = ln !== line;
    if (miss) {
      rec.count("loads");
      line = ln;
    }
    visited.push(cellId(r, c));
    rec.push({
      state: {
        ...base(m, true),
        visited: [...visited],
        cur: cellId(r, c),
        stride: prev === null ? undefined : { from: prev, to: k },
        cache: { line, loads: rec.counters.loads },
      },
      line: "visit",
      message:
        `(${r}, ${c}) → k = ${k}` +
        (prev === null
          ? ""
          : `, άλμα ${k - prev >= 0 ? "+" : "−"}${Math.abs(k - prev)} στη μνήμη`) +
        (miss
          ? `. **Νέα γραμμή cache** (κελιά ${ln * LINE}–${Math.min(R * C, ln * LINE + LINE) - 1}).`
          : ". Ήδη στην cache."),
      vars: { r, c, k },
    });
    prev = k;
  }
  rec.push({
    state: {
      ...base(m, true),
      visited: [...visited],
      cache: { line, loads: rec.counters.loads },
    },
    line: "done",
    message: `Επισκέφθηκε και τα ${R * C} κελιά με **${rec.counters.loads} φορτώσεις γραμμών cache** (μοντέλο: μία γραμμή ${LINE} κελιών).`,
  });
  return { trace: rec.steps };
}

export const DIRS: { dr: number; dc: number; name: string }[] = [
  { dr: -1, dc: 0, name: "πάνω" },
  { dr: 1, dc: 0, name: "κάτω" },
  { dr: 0, dc: -1, name: "αριστερά" },
  { dr: 0, dc: 1, name: "δεξιά" },
];

/** The 4 neighbours of (r, c), each checked against the bounds. */
export function traceNeighbours(m: readonly (readonly number[])[], r: number, c: number): GridRun {
  const R = m.length;
  const C = m[0].length;
  const rec = new TraceRecorder<GridState>(["checks"]);
  const probes: Probe[] = [];
  rec.push({
    state: { ...base(m, false), focus: cellId(r, c), probes: [] },
    line: "begin",
    message: `Οι γείτονες του (${r}, ${c}): ±1 στη γραμμή ή στη στήλη.`,
    vars: { r, c },
  });
  for (const d of DIRS) {
    const nr = r + d.dr;
    const nc = c + d.dc;
    rec.count("checks");
    const ok = nr >= 0 && nr < R && nc >= 0 && nc < C;
    probes.push({ r: nr, c: nc, dir: d.name, ok });
    rec.push({
      state: {
        ...base(m, false),
        focus: cellId(r, c),
        probes: probes.map((p) => ({ ...p })),
        cur: ok ? cellId(nr, nc) : undefined,
      },
      line: ok ? "in" : "out",
      message: ok
        ? `${d.name}: (${nr}, ${nc}) είναι μέσα στον πίνακα, τιμή ${m[nr][nc]}.`
        : `${d.name}: (${nr}, ${nc}) είναι **εκτός** (γραμμές 0…${R - 1}, στήλες 0…${C - 1}). Χωρίς έλεγχο: ArrayIndexOutOfBoundsException.`,
      vars: { nr, nc },
    });
  }
  const n = probes.filter((p) => p.ok).length;
  rec.push({
    state: { ...base(m, false), focus: cellId(r, c), probes: probes.map((p) => ({ ...p })) },
    line: "done",
    message: `Το (${r}, ${c}) έχει **${n}** γείτονες μέσα στον πίνακα.`,
  });
  return { trace: rec.steps };
}

/** Rotate 90° clockwise: transpose (r, c) → (c, r), then reverse every row: (c, r) → (c, R − 1 − r). */
export function traceRotate(m: readonly (readonly number[])[]): GridRun & { result: number[][] } {
  const R = m.length;
  const C = m[0].length;
  const rec = new TraceRecorder<GridState>(["moves"]);
  const start = cellsOf(m);
  rec.push({
    state: { rows: R, cols: C, cells: start, memory: false, visited: [], phase: "start" },
    line: "start",
    message: `Πίνακας ${R}×${C}. Μετά την περιστροφή θα είναι ${C}×${R}.`,
  });
  rec.count("moves", R * C);
  const transposed = start.map((x) => ({ ...x, r: x.c, c: x.r }));
  rec.push({
    state: { rows: C, cols: R, cells: transposed, memory: false, visited: [], phase: "transpose" },
    line: "transpose",
    message: `Ανάστροφος: κάθε (r, c) πάει στο (c, r). Οι γραμμές έγιναν στήλες: ${C}×${R}.`,
  });
  rec.count("moves", R * C);
  const rotated = transposed.map((x) => ({ ...x, c: R - 1 - x.c }));
  rec.push({
    state: { rows: C, cols: R, cells: rotated, memory: false, visited: [], phase: "reverse" },
    line: "reverse",
    message: `Αντιστροφή κάθε γραμμής: (c, r) → (c, ${R - 1} − r). Ο πίνακας γύρισε **90° δεξιά**.`,
  });
  const result = Array.from({ length: C }, () => new Array<number>(R).fill(0));
  for (const x of rotated) result[x.r][x.c] = x.v;
  return { trace: rec.steps, result };
}

/** Reference rotation: out[c][R − 1 − r] = m[r][c]. */
export function rotateRef(m: readonly (readonly number[])[]): number[][] {
  const R = m.length;
  const C = m[0].length;
  const out = Array.from({ length: C }, () => new Array<number>(R).fill(0));
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) out[c][R - 1 - r] = m[r][c];
  return out;
}
