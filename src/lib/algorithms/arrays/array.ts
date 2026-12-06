/**
 * Arrays lesson: a fixed-capacity array in one contiguous block of memory
 * (base address + index × cell size). Every operation is executed for real
 * and recorded as micro-steps, so the scene, the counters, the code line and
 * the step texts all come from the same trace.
 */
import { TraceRecorder, type Trace } from "@/lib/trace/types";

/** Address of a[0] and size of one cell (an int), as in the memory lesson. */
export const BASE = 100;
export const CELL_BYTES = 4;
export const CAPACITY = 7;
export const START: readonly number[] = [7, 12, 19, 25, 31];

export const addrOf = (i: number) => BASE + i * CELL_BYTES;

export interface ArrFocus {
  /** index whose address is being computed (jump chip) */
  addr?: number;
  /** index read in this micro-step */
  read?: number;
  /** index written in this micro-step */
  write?: number;
  /** a value sliding one cell: from → to */
  move?: { from: number; to: number };
  /** index compared with the search target */
  compare?: number;
  /** indexes already checked by the search (no match) */
  scanned?: number[];
  /** index where the search matched */
  found?: number;
  /** the cell just past the block was needed: memory that belongs to someone else */
  overflow?: boolean;
  /** cell left empty by a remove */
  cleared?: number;
  /** cells whose value was moved by this operation (final positions) */
  shifted?: number[];
}

export interface ArrState {
  /** length = capacity; null = free cell */
  cells: (number | null)[];
  size: number;
  focus: ArrFocus;
  /** value produced by the operation (read value, found index), if any */
  result?: number;
}

export type ArrOp =
  | { kind: "read"; i: number }
  | { kind: "search"; x: number }
  | { kind: "insert"; i: number; x: number }
  | { kind: "remove"; i: number }
  | { kind: "append"; x: number };

export interface OpRun {
  trace: Trace<ArrState>;
  /** contents after the operation (unchanged if it failed) */
  after: number[];
  ok: boolean;
}

const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a) }, (_, k) => a + k);

const COUNTERS = ["reads", "writes", "moves", "comparisons"];

export function makeCells(values: readonly number[], capacity = CAPACITY): (number | null)[] {
  return Array.from({ length: capacity }, (_, k) => (k < values.length ? values[k] : null));
}

export function idleState(values: readonly number[], capacity = CAPACITY): ArrState {
  return { cells: makeCells(values, capacity), size: values.length, focus: {} };
}

/** Runs one operation on an array of `capacity` cells holding `values`. */
export function runOp(values: readonly number[], op: ArrOp, capacity = CAPACITY): OpRun {
  const cells = makeCells(values, capacity);
  let size = values.length;
  const r = new TraceRecorder<ArrState>(COUNTERS);
  const snap = (focus: ArrFocus, result?: number): ArrState => ({
    cells: [...cells],
    size,
    focus,
    result,
  });

  if (op.kind === "read") {
    const { i } = op;
    if (i < 0 || i >= size) {
      r.push({
        state: snap({}),
        line: "bounds",
        message: `Το index ${i} είναι έξω από τα όρια [0, ${size}): **IndexOutOfBounds**.`,
      });
      return { trace: r.steps, after: [...values], ok: false };
    }
    r.push({
      state: snap({ addr: i }),
      line: "addr",
      message: `Διεύθυνση του a[${i}] = ${BASE} + ${i} × ${CELL_BYTES} = **${addrOf(i)}**. Ένας πολλαπλασιασμός και μια πρόσθεση.`,
      vars: { i, addr: addrOf(i) },
    });
    r.count("reads");
    r.push({
      state: snap({ addr: i, read: i }, cells[i]!),
      line: "read",
      message: `Ένα άλμα στο ${addrOf(i)} και η τιμή είναι **${cells[i]}**. Κανένα άλλο κελί δεν διαβάστηκε.`,
      vars: { i, value: cells[i]! },
    });
    return { trace: r.steps, after: [...values], ok: true };
  }

  if (op.kind === "search") {
    const { x } = op;
    const scanned: number[] = [];
    for (let k = 0; k < size; k++) {
      r.count("reads");
      r.count("comparisons");
      if (cells[k] === x) {
        r.push({
          state: snap({ compare: k, found: k, scanned: [...scanned] }, k),
          line: "found",
          message: `a[${k}] = ${cells[k]} = ${x}: βρέθηκε στη θέση **${k}** μετά από ${k + 1} ${k === 0 ? "σύγκριση" : "συγκρίσεις"}.`,
          vars: { k, x },
        });
        return { trace: r.steps, after: [...values], ok: true };
      }
      r.push({
        state: snap({ compare: k, scanned: [...scanned] }),
        line: "compare",
        message: `a[${k}] = ${cells[k]} ≠ ${x}. Το index δεν βοηθά: συνεχίζουμε στο επόμενο κελί.`,
        vars: { k, x },
      });
      scanned.push(k);
    }
    r.push({
      state: snap({ scanned: [...scanned] }, -1),
      line: "missing",
      message: `Ελέγχθηκαν και τα ${size} στοιχεία: το ${x} δεν υπάρχει, επιστρέφουμε **-1**.`,
      vars: { x },
    });
    return { trace: r.steps, after: [...values], ok: false };
  }

  if (op.kind === "insert" || op.kind === "append") {
    const i = op.kind === "insert" ? op.i : size;
    const { x } = op;
    if (size === capacity) {
      r.push({
        state: snap({ overflow: true }),
        line: "full",
        message: `Όλα τα ${capacity} κελιά είναι πιασμένα. Η διεύθυνση ${addrOf(capacity)} ανήκει ήδη σε άλλα δεδομένα: ο πίνακας **δεν μπορεί να μεγαλώσει** επί τόπου.`,
        vars: { size, capacity },
      });
      return { trace: r.steps, after: [...values], ok: false };
    }
    if (i < 0 || i > size) {
      r.push({
        state: snap({}),
        line: "bounds",
        message: `Το index ${i} είναι έξω από τα όρια [0, ${size}]: **IndexOutOfBounds**.`,
      });
      return { trace: r.steps, after: [...values], ok: false };
    }
    for (let k = size - 1; k >= i; k--) {
      r.count("reads");
      r.count("writes");
      r.count("moves");
      cells[k + 1] = cells[k];
      cells[k] = null;
      r.push({
        state: snap({ move: { from: k, to: k + 1 }, shifted: range(k + 2, size + 1) }),
        line: "shift",
        message: `Το ${cells[k + 1]} πάει από τη θέση ${k} στη ${k + 1}. Ξεκινάμε από το τέλος ώστε να μη σβήσουμε τίποτα.`,
        vars: { k, i },
      });
    }
    cells[i] = x;
    size++;
    r.count("writes");
    r.push({
      state: snap({ write: i, shifted: range(i + 1, size) }),
      line: "write",
      message:
        op.kind === "append"
          ? `Το ${x} μπαίνει στο πρώτο ελεύθερο κελί, τη θέση ${i}. Δεν μετακινήθηκε τίποτα άλλο.`
          : `Η θέση ${i} είναι πια ελεύθερη: γράφουμε το **${x}**. Μετακινήθηκαν ${r.counters.moves} ${r.counters.moves === 1 ? "τιμή" : "τιμές"}.`,
      vars: { i, x, size },
    });
    return { trace: r.steps, after: cells.slice(0, size) as number[], ok: true };
  }

  // remove
  const { i } = op;
  if (i < 0 || i >= size) {
    r.push({
      state: snap({}),
      line: "bounds",
      message: `Το index ${i} είναι έξω από τα όρια [0, ${size}): **IndexOutOfBounds**.`,
    });
    return { trace: r.steps, after: [...values], ok: false };
  }
  const removed = cells[i]!;
  cells[i] = null;
  r.push({
    state: snap({ cleared: i }, removed),
    line: "take",
    message: `Βγάζουμε το **${removed}** από τη θέση ${i}. Μένει τρύπα, και ένας πίνακας δεν επιτρέπεται να έχει τρύπες.`,
    vars: { i, removed },
  });
  for (let k = i + 1; k < size; k++) {
    r.count("reads");
    r.count("writes");
    r.count("moves");
    cells[k - 1] = cells[k];
    cells[k] = null;
    r.push({
      state: snap({ move: { from: k, to: k - 1 }, shifted: range(i, k - 1) }, removed),
      line: "shift",
      message: `Το ${cells[k - 1]} πάει από τη θέση ${k} στη ${k - 1}, από αριστερά προς τα δεξιά.`,
      vars: { k, i },
    });
  }
  size--;
  r.push({
    state: snap({ shifted: range(i, size) }, removed),
    line: "size",
    message: `Το κενό έκλεισε· size = ${size}. Μετακινήθηκαν ${r.counters.moves} ${r.counters.moves === 1 ? "τιμή" : "τιμές"} για να βγει μία.`,
    vars: { size },
  });
  return { trace: r.steps, after: cells.slice(0, size) as number[], ok: true };
}

/** Plain array operations (reference implementation for the tests). */
export const ops = {
  insert: (a: readonly number[], i: number, x: number) => [...a.slice(0, i), x, ...a.slice(i)],
  remove: (a: readonly number[], i: number) => [...a.slice(0, i), ...a.slice(i + 1)],
};
