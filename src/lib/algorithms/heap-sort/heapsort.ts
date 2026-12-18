/**
 * Heap sort in place: build a max-heap, then again and again swap the root
 * (the biggest) with the last item of the heap, fence that cell off and sift
 * the new root down, never looking past the fence. Also the trap of a
 * forgotten fence, equal values that change order, a sorted input that saves
 * nothing, stopping after k rounds, and comparisons per item against merge sort.
 */
import {
  at,
  before,
  kindWord,
  leftOf,
  recorder,
  siftDown,
  valuesOf,
  type HeapRun,
  type Item,
  type Kind,
  type Rec,
} from "@/lib/algorithms/binary-heaps/heap";
import { lastParent as lastParentOf } from "@/lib/algorithms/building-a-heap/build";

const swapped = (items: readonly Item[], i: number, j: number) => {
  const out = [...items];
  [out[i], out[j]] = [out[j], out[i]];
  return out;
};
const list = (xs: readonly number[]) => xs.join(", ");
/** the order heap sort leaves behind: rising with a max-heap, falling with a min-heap */
export const orderWord = (kind: Kind) => (kind === "max" ? "αύξουσα" : "φθίνουσα");

export interface SortOptions {
  /** max-heap (rising order, the default) or min-heap (falling order) */
  kind?: Kind;
  /** stop after this many rounds: the biggest k are then at the end */
  rounds?: number;
  /** sift down over the whole array instead of the heap: the trap */
  noFence?: boolean;
  /** the build is not shown (the array is already a heap) */
  built?: boolean;
  /** prefix of the lines: hs (the default), tk (stop after k), nf (no fence) */
  tag?: "hs" | "tk" | "nf";
}

/** Sift down every parent, from the last one back to the root. Lines: <tag>-build, dn-*. */
function build(r: Rec, tag: string) {
  const n = r.s.items.length;
  if (n === 0) return;
  for (let i = lastParentOf(n); i >= 0; i--) {
    r.push(
      `${tag}-build`,
      `Θέση ${i}, ${at(r, i)}: κατεβαίνει, όπως στην κατασκευή heap. Τα υποδέντρα των παιδιών του είναι ήδη heaps.`,
      { current: i, other: undefined, path: [i], round: 0 },
    );
    siftDown(r, i);
  }
  r.push(
    `${tag}-build`,
    `Ο πίνακας είναι ${r.s.kind}-heap: ${list(valuesOf(r.s.items))}. Στη ρίζα το ${kindWord(r.s.kind)}, ${at(r, 0)}.`,
    { current: undefined, other: undefined, path: [], round: 0 },
  );
}

/**
 * One round: swap the root with the last place of the heap, fence it off,
 * sift the new root down. Lines: hs-swap, hs-fix, dn-*.
 */
function round(r: Rec, end: number, k: number, noFence: boolean, tag: string) {
  const [top, last] = [at(r, 0), at(r, end)];
  r.swapped();
  r.push(
    `${tag}-swap`,
    `Το ${top} ανταλλάσσει θέση με το τελευταίο στοιχείο του heap, ${last}, στη θέση ${end}. Εκεί ακριβώς ανήκει το ${top}: ο φράχτης κλείνει πίσω του.`,
    {
      items: swapped(r.s.items, 0, end),
      current: end,
      other: 0,
      path: [],
      end,
      round: k,
      say: "στη θέση του",
    },
  );
  if (end <= 1) return;
  r.push(
    `${tag}-fix`,
    noFence
      ? `Το ${last} κατεβαίνει από τη ρίζα, αλλά το siftDown παίρνει όλο τον πίνακα, μαζί με όσα είναι πίσω από τον φράχτη.`
      : `Ο heap έχει τώρα ${end} ${end === 1 ? "στοιχείο" : "στοιχεία"}, και η ρίζα του, ${last}, μάλλον είναι λάθος. Κατεβαίνει, χωρίς να κοιτάξει πίσω από τον φράχτη.`,
    { current: 0, other: undefined, path: [0] },
  );
  siftDown(r, 0, false, noFence ? undefined : end);
}

/**
 * Heap sort of `items`, traced. Lines: hs-build, hs-swap, hs-fix, hs-done and
 * dn-* (tk-* in place of hs-* with `rounds`, nf-* with `noFence`).
 * Counters: compares, swaps.
 */
export function traceHeapSort(items: readonly Item[], opts: SortOptions = {}): HeapRun {
  const kind = opts.kind ?? "max";
  const n = items.length;
  const tag = opts.tag ?? (opts.noFence ? "nf" : opts.rounds !== undefined ? "tk" : "hs");
  const r = recorder(items, kind, { end: n, round: 0 });
  if (!opts.built) build(r, tag);
  const rounds = Math.max(0, Math.min(opts.rounds ?? n - 1, n - 1));
  for (let k = 1; k <= rounds; k++) {
    const end = n - k;
    const prev = valuesOf(r.s.items);
    round(r, end, k, !!opts.noFence, tag);
    const now = valuesOf(r.s.items);
    // the swap only moves places 0 and end: anything else past the fence was moved by the sift
    const moved = now.flatMap((v, i) => (i > end && v !== prev[i] ? [i] : []));
    if (moved.length) {
      const i = moved[0];
      // where the value that left the sorted part went, inside the heap
      const back = now.findIndex((v, j) => j < end && v === prev[i]);
      r.push(
        `${tag}-fix`,
        `Το ${prev[i]} γύρισε μέσα στον heap, και στη θέση ${i}, που ήταν ήδη τελειωμένη, κάθεται τώρα το ${now[i]}. Η ταξινόμηση χάλασε.`,
        {
          current: undefined,
          other: undefined,
          path: [],
          stale: back >= 0 ? [back, ...moved] : moved,
          answer: false,
        },
      );
      return r.end();
    }
  }
  const values = valuesOf(r.s.items);
  const done = rounds >= n - 1;
  r.push(
    `${tag}-done`,
    done
      ? `${n > 1 ? `Στον heap έμεινε μόνο το ${values[0]}, ${kindWord(kind) === "μεγαλύτερο" ? "το μικρότερο" : "το μεγαλύτερο"}, ήδη στη θέση 0. ` : ""}Ο πίνακας είναι σε ${orderWord(kind)} σειρά: ${list(values)}. Χωρίς δεύτερο πίνακα.`
      : `Σταματάμε μετά από ${rounds} ${rounds === 1 ? "γύρο" : "γύρους"}: τα ${rounds} ${kindWord(kind) === "μεγαλύτερο" ? "μεγαλύτερα" : "μικρότερα"} είναι στο τέλος, ${list(values.slice(n - rounds))}. Τα υπόλοιπα ${n - rounds} μένουν heap.`,
    { current: undefined, other: undefined, path: [], end: done ? 0 : n - rounds, answer: true },
  );
  return r.end();
}

/** places from `end` on whose value is out of order, or smaller than something left in the heap */
export function staleOf(values: readonly number[], end: number, kind: Kind = "max"): number[] {
  const out: number[] = [];
  for (let i = end; i < values.length; i++) {
    const heapBad = values.slice(0, end).some((x) => before(kind, x, values[i]));
    const orderBad = i > end && before(kind, values[i - 1], values[i]);
    if (heapBad || orderBad) out.push(i);
  }
  return out;
}

/* ---------- plain versions, for checks and counts ---------- */

/** Heap sort of a copy, counting comparisons and swaps. Stops after `rounds` rounds if given. */
export function heapSort(values: readonly number[], kind: Kind = "max", rounds?: number) {
  const a = [...values];
  const n = a.length;
  let [compares, swaps] = [0, 0];
  const down = (i: number, size: number) => {
    while (leftOf(i) < size) {
      let c = leftOf(i);
      if (c + 1 < size) {
        compares++;
        if (before(kind, a[c + 1], a[c])) c++;
      }
      compares++;
      if (!before(kind, a[c], a[i])) return;
      [a[i], a[c]] = [a[c], a[i]];
      swaps++;
      i = c;
    }
  };
  for (let i = lastParentOf(n); i >= 0; i--) down(i, n);
  const stop = n - Math.min(rounds ?? n, n);
  for (let end = n - 1; end >= stop && end > 0; end--) {
    [a[0], a[end]] = [a[end], a[0]];
    swaps++;
    down(0, end);
  }
  return { a, compares, swaps };
}

/** Top-down merge sort of a copy, counting comparisons. */
export function mergeSortCompares(values: readonly number[]) {
  const a = [...values];
  const tmp = new Array<number>(a.length);
  let compares = 0;
  const sort = (lo: number, hi: number) => {
    if (hi - lo < 2) return;
    const mid = (lo + hi) >> 1;
    sort(lo, mid);
    sort(mid, hi);
    let [i, j, k] = [lo, mid, lo];
    while (i < mid && j < hi) {
      compares++;
      tmp[k++] = a[j] < a[i] ? a[j++] : a[i++];
    }
    while (i < mid) tmp[k++] = a[i++];
    while (j < hi) tmp[k++] = a[j++];
    for (let q = lo; q < hi; q++) a[q] = tmp[q];
  };
  sort(0, a.length);
  return { a, compares };
}

/** Comparisons of insertion sort: one per item already in place, plus one per shift. */
export function insertionCompares(values: readonly number[]) {
  const a = [...values];
  let compares = 0;
  for (let i = 1; i < a.length; i++) {
    const x = a[i];
    let j = i - 1;
    while (j >= 0) {
      compares++;
      if (a[j] <= x) break;
      a[j + 1] = a[j];
      j--;
    }
    a[j + 1] = x;
  }
  return compares;
}

/** a deterministic list of n values from 0 to 99.999 */
export function randomValues(n: number, seed = 20261217) {
  let s = seed;
  return Array.from({ length: n }, () => {
    s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
    return (s >> 8) % 100000;
  });
}

/**
 * Comparisons per item for n = step, 2·step, …: heap sort on random values,
 * heap sort on values already sorted, merge sort on random values; and log₂ n,
 * the theoretical line, kept apart.
 */
export function sortCosts(points: number, step: number) {
  return Array.from({ length: points }, (_, k) => {
    const n = (k + 1) * step;
    const values = randomValues(n, 20261217 + 13 * k);
    const rising = Array.from({ length: n }, (_, i) => i);
    const per = (x: number) => +(x / n).toFixed(1);
    return {
      n,
      heap: per(heapSort(values).compares),
      sorted: per(heapSort(rising).compares),
      merge: per(mergeSortCompares(values).compares),
      log: +Math.log2(n).toFixed(1),
    };
  });
}

/** equal values keep their order? `tags` names each item; true when every pair of equals keeps it */
export function keepsOrder(before: readonly Item[], after: readonly Item[]) {
  const pos = new Map(before.map((x, i) => [x.id, i]));
  return after.every(
    (x, i) =>
      i === 0 || after[i - 1].value !== x.value || pos.get(after[i - 1].id)! < pos.get(x.id)!,
  );
}
