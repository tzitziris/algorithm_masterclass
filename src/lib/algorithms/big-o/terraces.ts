/**
 * Pure layout of the Big-O "terraces" scene: one isometric slab per growth
 * class, carrying one cube per operation that the real implementation
 * performs in its worst case (counts come from STEP_COUNTERS, which unit tests
 * prove equal to the execution traces).
 *
 * The theoretical function g(n) (1, log₂n, n, n²) is reported separately and
 * is never used to decide how many cubes are drawn.
 */
import type { Box } from "@/lib/iso/iso";
import { STEP_COUNTERS } from "./bounds";

export type ClassKey = (typeof STEP_COUNTERS)[number]["key"];

export interface ClassInfo {
  key: ClassKey;
  /** Big-O label, e.g. "O(n²)" */
  big: string;
  /** Greek name of the class */
  name: string;
  /** Function the slab stands for (as written in the code panel) */
  fn: string;
  /** What one cube means for this function */
  unit: string;
  /** Theoretical growth function, as text and as a value */
  g: string;
  theory(n: number): number;
}

export const CLASSES: ClassInfo[] = [
  {
    key: "first",
    big: "O(1)",
    name: "σταθερή",
    fn: "first(a)",
    unit: "ανάγνωση",
    g: "1",
    theory: () => 1,
  },
  {
    key: "binary",
    big: "O(log n)",
    name: "λογαριθμική",
    fn: "binarySearch(a, x)",
    unit: "σύγκριση",
    g: "log₂ n",
    theory: (n) => (n <= 0 ? 0 : Math.log2(n)),
  },
  {
    key: "sum",
    big: "O(n)",
    name: "γραμμική",
    fn: "sum(a)",
    unit: "πρόσθεση",
    g: "n",
    theory: (n) => n,
  },
  {
    key: "pairs",
    big: "O(n²)",
    name: "τετραγωνική",
    fn: "hasDuplicatePair(a)",
    unit: "σύγκριση",
    g: "n²",
    theory: (n) => n * n,
  },
];

export const classInfo = (key: ClassKey) => CLASSES.find((c) => c.key === key)!;

/** Worst-case operation count of the real implementation. */
export function opsOf(key: ClassKey, n: number): number {
  return STEP_COUNTERS.find((c) => c.key === key)!.steps(n);
}

/** Geometry constants (world units; one cell = 1). */
export const PAD = 0.32;
export const SLAB_H = 0.75;
export const CUBE = 0.68;
export const GAP = 0.9;
export const STRIP_GAP = 1.1;
export const STRIP_H = 0.26;

export interface CubeCell {
  /** column (world x index) and row (world y index) inside the slab */
  col: number;
  row: number;
  /** pair (i, j) for hasDuplicatePair; iteration index otherwise */
  label?: string;
}

export interface SlabLayout {
  info: ClassInfo;
  ops: number;
  theory: number;
  cols: number;
  rows: number;
  /** slab box in world units */
  box: Box;
  /** cubes in execution order: cube k is the (k+1)-th counted operation */
  cells: CubeCell[];
}

export interface TerraceLayout {
  n: number;
  /** back-to-front painter's order */
  slabs: SlabLayout[];
  /** the input array a[0..n-1] as flat memory cells, in front of the slabs */
  strip: Box[];
}

function cellsFor(key: ClassKey, n: number): { cols: number; rows: number; cells: CubeCell[] } {
  const ops = opsOf(key, n);
  if (key === "pairs") {
    const cells: CubeCell[] = [];
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) cells.push({ col: j, row: i, label: `(${i},${j})` });
    return { cols: Math.max(1, n), rows: Math.max(1, n), cells };
  }
  const cells = Array.from({ length: ops }, (_, k) => ({ col: k, row: 0 }));
  return { cols: Math.max(1, ops), rows: 1, cells };
}

/** Layout for input size n (1 ≤ n). */
export function terraceLayout(n: number): TerraceLayout {
  const order: ClassKey[] = ["first", "binary", "sum", "pairs"]; // front → back
  let yFront = 0;
  const built: SlabLayout[] = [];
  for (const key of order) {
    const { cols, rows, cells } = cellsFor(key, n);
    const w = cols + 2 * PAD;
    const d = rows + 2 * PAD;
    const box: Box = { x: 0, y: yFront - d, z: 0, w, d, h: SLAB_H };
    built.push({
      info: classInfo(key),
      ops: cells.length,
      theory: classInfo(key).theory(n),
      cols,
      rows,
      box,
      cells,
    });
    yFront -= d + GAP;
  }
  const strip: Box[] = Array.from({ length: n }, (_, i) => ({
    x: PAD + i + 0.06,
    y: STRIP_GAP,
    z: 0,
    w: 0.88,
    d: 0.88,
    h: STRIP_H,
  }));
  return { n, slabs: built.reverse(), strip };
}

/** World box of cube k on a slab. */
export function cubeBox(slab: SlabLayout, cell: CubeCell): Box {
  const off = (1 - CUBE) / 2;
  return {
    x: slab.box.x + PAD + cell.col + off,
    y: slab.box.y + PAD + cell.row + off,
    z: SLAB_H,
    w: CUBE,
    d: CUBE,
    h: CUBE,
  };
}

/** Worst-case inputs used by the scene (sorted, distinct; the search target is absent and larger than all). */
export function worstCaseInput(n: number): { a: number[]; target: number } {
  const a = Array.from({ length: n }, (_, i) => (i + 1) * 3);
  return { a, target: (n + 1) * 3 };
}

/** Growth factor when n doubles, e.g. ops(2n)/ops(n). */
export function doublingFactor(key: ClassKey, n: number): number | null {
  const a = opsOf(key, n);
  const b = opsOf(key, 2 * n);
  return a === 0 ? null : b / a;
}
