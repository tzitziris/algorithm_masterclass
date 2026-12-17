/**
 * Median of a stream: the lower half in a max-heap, the upper half in a
 * min-heap. Every value of the lower half is ≤ every value of the upper half,
 * and the sizes differ by at most one, so the two tops are the middle. Also
 * the two traps (a min-heap for the lower half, no rebalancing), a percentile
 * with halves of unequal size, and plain versions for counts.
 */
import {
  HOLE,
  levelsFor,
  plainHeap,
  pushOne,
  siftDown,
  siftUp,
  still,
  type HeapState,
  type Kind,
  type Rec,
} from "@/lib/algorithms/binary-heaps/heap";
import { TraceRecorder, type Trace } from "@/lib/trace/types";

export type Half = "low" | "high";
export interface MedianState {
  /** the lower half: a max-heap (a min-heap in the trap) */
  low: HeapState;
  /** the upper half: a min-heap */
  high: HeapState;
  stream: number[];
  /** place in the stream of the value being read */
  at?: number;
  /** the answer after every value read so far */
  medians: number[];
  /** the answer shown in the middle */
  median?: number;
  /** the tops the answer is made of */
  tops?: Half[];
  /** the half being worked on */
  side?: Half;
  /** id of the item crossing to the other half */
  moving?: string;
  /** the answer shown is wrong */
  wrong?: boolean;
  /** the halves whose top makes the answer wrong */
  bad?: Half[];
  /** the right answer, when the shown one is wrong */
  truth?: number;
  /** the percentile asked for; the median is 50 */
  pct?: number;
  /** levels drawn per half: the tree keeps its size during a run */
  levels?: number;
  /** text over the middle */
  say?: string;
}
export interface MedianRun {
  trace: Trace<MedianState>;
  after: MedianState;
}

/** halves are always drawn with at least one place */
const empty = (kind: Kind) => still([], kind, { places: 1 });
/** no focus left on a half */
export const calm = (h: HeapState): HeapState => ({
  ...h,
  current: undefined,
  other: undefined,
  path: [],
  say: undefined,
  added: undefined,
  hole: undefined,
});
export const other = (h: Half): Half => (h === "low" ? "high" : "low");
export const sizes = (s: MedianState) =>
  [s.low, s.high].map((h) => h.items.filter((x) => x.id !== HOLE.id).length) as [number, number];
/** a number with a Greek decimal comma */
export const fmt = (x: number | undefined) =>
  x === undefined ? "–" : String(Math.round(x * 100) / 100).replace(".", ",");
/** "of the lower half"; with a percentile the parts are not halves */
const halfWord = (h: Half, pct?: number) =>
  `${h === "low" ? "κάτω" : "πάνω"} ${pct ? "μέρους" : "μισού"}`;
const halfName = (h: Half, pct?: number) =>
  `${h === "low" ? "κάτω" : "πάνω"} ${pct ? "μέρος" : "μισό"}`;

/** The median of values, by sorting: the check for everything else. */
export function medianBySort(values: readonly number[]): number | undefined {
  if (!values.length) return undefined;
  const s = [...values].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
/** nearest rank: the value with ⌈p · n / 100⌉ values at or below it */
export const rankFor = (pct: number, n: number) => Math.max(1, Math.ceil((pct * n) / 100));
export function percentileBySort(values: readonly number[], pct: number): number | undefined {
  if (!values.length) return undefined;
  return [...values].sort((a, b) => a - b)[rankFor(pct, values.length) - 1];
}

function recorder(stream: readonly number[], more: Partial<MedianState> = {}) {
  const rec = new TraceRecorder<MedianState>(["compares", "swaps", "moves"]);
  let s: MedianState = {
    low: empty("max"),
    high: empty("min"),
    stream: [...stream],
    medians: [],
    ...more,
  };
  return {
    get s() {
      return s;
    },
    compare: () => rec.count("compares"),
    swapped: () => rec.count("swaps"),
    moved: () => rec.count("moves"),
    push(line: string, message: string, next: Partial<MedianState>) {
      s = { ...s, say: undefined, ...next };
      rec.push({ state: s, line, message });
    },
    end: (): MedianRun => ({ trace: rec.steps, after: s }),
  };
}
type MedRec = ReturnType<typeof recorder>;

/**
 * One half seen as a heap of its own, so that the heap helpers (push, sift up,
 * sift down) work on it. Every step they record is shown on `line`.
 */
function sideRec(m: MedRec, half: Half, line: string): Rec {
  return {
    get s() {
      return m.s[half];
    },
    compare: m.compare,
    swapped: m.swapped,
    push(_line: string, message: string, next: Partial<HeapState>) {
      m.push(line, message, {
        [half]: { ...m.s[half], say: undefined, ...next },
        [other(half)]: calm(m.s[other(half)]),
        side: half,
      } as Partial<MedianState>);
    },
    end: () => ({ trace: [], after: m.s[half] }),
  } as unknown as Rec;
}

/** Put x on its side: compare with the top of the lower half, push, sift up. */
function place(m: MedRec, x: number, n: number, line: string, lines: [string, string]) {
  const low = m.s.low.items;
  let half: Half = "low";
  if (!low.length) {
    m.push(
      line,
      `Έρχεται το ${x}. Το ${halfName("low", m.s.pct)} είναι άδειο: το ${x} πάει εκεί.`,
      {
        at: n,
        side: "low",
        tops: undefined,
        moving: undefined,
        low: calm(m.s.low),
        high: calm(m.s.high),
      },
    );
  } else {
    const top = low[0].value;
    m.compare();
    half = x <= top ? "low" : "high";
    m.push(
      line,
      half === "low"
        ? `Έρχεται το ${x}. ${x} ≤ ${top}, την κορυφή του ${halfWord("low", m.s.pct)}: ανήκει στο ${halfName("low", m.s.pct)}.`
        : `Έρχεται το ${x}. ${x} > ${top}, την κορυφή του ${halfWord("low", m.s.pct)}: ανήκει στο ${halfName("high", m.s.pct)}.`,
      {
        at: n,
        side: half,
        tops: undefined,
        moving: undefined,
        low: { ...calm(m.s.low), current: 0, say: `${x} ${half === "low" ? "≤" : ">"} ${top}` },
        high: calm(m.s.high),
      },
    );
  }
  pushOne(sideRec(m, half, half === "low" ? lines[0] : lines[1]), { id: `s${n}`, value: x });
}

/** The top of `from` crosses to `to`: up there, then the hole is filled from below. */
function cross(m: MedRec, from: Half, line: string) {
  const to = other(from);
  const items = m.s[from].items;
  const top = items[0];
  const rest = items.slice(1);
  m.moved();
  m.push(
    line,
    `Το ${top.value} φεύγει από την κορυφή του ${halfWord(from, m.s.pct)} και μπαίνει στην επόμενη ελεύθερη θέση του ${halfWord(to, m.s.pct)}.`,
    {
      [from]: {
        ...calm(m.s[from]),
        items: rest.length ? [HOLE, ...rest] : [],
        hole: rest.length ? 0 : undefined,
      },
      [to]: {
        ...calm(m.s[to]),
        items: [...m.s[to].items, top],
        current: m.s[to].items.length,
        path: [m.s[to].items.length],
        places: Math.max(m.s[to].places, m.s[to].items.length + 1),
      },
      moving: top.id,
      side: to,
    } as Partial<MedianState>,
  );
  siftUp(sideRec(m, to, line), m.s[to].items.length - 1);
  if (rest.length) {
    const last = rest[rest.length - 1];
    const fill = [last, ...rest.slice(0, -1)];
    m.push(
      line,
      fill.length > 1
        ? `Στο ${halfName(from, m.s.pct)} η κορυφή άδειασε: τη γεμίζει το τελευταίο, ${last.value}, και κατεβαίνει όσο χρειάζεται.`
        : `Στο ${halfName(from, m.s.pct)} έμεινε μόνο το ${last.value}: γίνεται η κορυφή.`,
      {
        [from]: { ...calm(m.s[from]), items: fill, current: 0, path: [0] },
        [to]: calm(m.s[to]),
        moving: undefined,
        side: from,
      } as Partial<MedianState>,
    );
    if (fill.length > 1) siftDown(sideRec(m, from, line), 0);
  }
}

/** The median from the two tops. */
function answer(m: MedRec, lines: [string, string]) {
  const [a, b] = sizes(m.s);
  const lt = m.s.low.items[0]?.value;
  const ht = m.s.high.items[0]?.value;
  const both = { low: calm(m.s.low), high: calm(m.s.high), moving: undefined, side: undefined };
  if (a === b) {
    const med = (lt + ht) / 2;
    m.push(
      lines[0],
      `Ίσα μισά, ${a} και ${b}: η διάμεσος είναι στη μέση των δύο κορυφών, (${lt} + ${ht}) / 2 = ${fmt(med)}.`,
      {
        ...both,
        median: med,
        medians: [...m.s.medians, med],
        tops: ["low", "high"],
        say: `(${lt} + ${ht}) / 2`,
      },
    );
  } else {
    const big: Half = a > b ? "low" : "high";
    const med = big === "low" ? lt : ht;
    m.push(
      lines[1],
      `Το ${halfName(big, m.s.pct)} έχει ένα παραπάνω: η κορυφή του, ${med}, είναι η διάμεσος.`,
      {
        ...both,
        median: med,
        medians: [...m.s.medians, med],
        tops: [big],
        say: big === "low" ? "κορυφή αριστερά" : "κορυφή δεξιά",
      },
    );
  }
}

/**
 * Every value of the stream: to its side, rebalance if one half has two more,
 * read the median. Lines: md-cmp, md-low, md-high, md-check, md-move, md-even, md-odd.
 */
export function traceMedian(stream: readonly number[]): MedianRun {
  const m = recorder(stream);
  stream.forEach((x, n) => {
    place(m, x, n, "md-cmp", ["md-low", "md-high"]);
    const [a, b] = sizes(m.s);
    const calmed = { low: calm(m.s.low), high: calm(m.s.high), side: undefined };
    if (Math.abs(a - b) < 2) {
      m.push(
        "md-check",
        `Κάτω ${a}, πάνω ${b}: ${a === b ? "ίσα" : "διαφέρουν κατά ένα"}. Τα μισά είναι ακόμα μισά.`,
        calmed,
      );
    } else {
      const big: Half = a > b ? "low" : "high";
      m.push(
        "md-check",
        `Κάτω ${a}, πάνω ${b}: διαφέρουν κατά δύο, τα μισά δεν είναι πια μισά. Η κορυφή του ${halfWord(big, m.s.pct)}, ${m.s[big].items[0].value}, περνά απέναντι.`,
        {
          ...calmed,
          [big]: { ...calm(m.s[big]), current: 0, say: "περνά απέναντι" },
          moving: m.s[big].items[0].id,
          side: big,
        },
      );
      cross(m, big, "md-move");
    }
    answer(m, ["md-even", "md-odd"]);
  });
  return m.end();
}

/**
 * The trap: the lower half in a min-heap. Its top is its smallest, far from
 * the middle. Lines: wr-push, wr-read.
 */
export function traceWrongLow(lower: readonly number[], upper: readonly number[]): MedianRun {
  const all = [...lower, ...upper];
  // build the upper half as a correct min-heap, without recording it
  const pre = recorder(all);
  upper.forEach((x, i) => pushOne(sideRec(pre, "high", "wr-push"), { id: `u${i}`, value: x }));
  const m = recorder(all, {
    low: empty("min"),
    high: calm({ ...pre.s.high, places: pre.s.high.items.length }),
    at: lower.length - 1,
  });
  lower.forEach((x, i) => pushOne(sideRec(m, "low", "wr-push"), { id: `l${i}`, value: x }));
  const lt = m.s.low.items[0].value;
  const ht = m.s.high.items[0].value;
  const [a, b] = sizes(m.s);
  const shown = a === b ? (lt + ht) / 2 : a > b ? lt : ht;
  const truth = medianBySort(all)!;
  m.push(
    "wr-read",
    `Η κορυφή του κάτω μισού είναι το ${lt}: το μικρότερο, όχι το μεγαλύτερο. Η «διάμεσος» βγαίνει ${a === b ? `(${lt} + ${ht}) / 2 = ` : ""}${fmt(shown)}, ενώ η σωστή είναι ${fmt(truth)}.`,
    {
      low: calm(m.s.low),
      high: calm(m.s.high),
      side: undefined,
      median: shown,
      medians: [shown],
      tops: ["low", "high"],
      wrong: true,
      bad: ["low"],
      truth,
      say: `σωστή: ${fmt(truth)}`,
    },
  );
  return m.end();
}

/** The trap: no rebalancing. Lines: nb-push, nb-miss. */
export function traceNoBalance(stream: readonly number[]): MedianRun {
  const m = recorder(stream);
  stream.forEach((x, n) => place(m, x, n, "nb-push", ["nb-push", "nb-push"]));
  const [a, b] = sizes(m.s);
  const lt = m.s.low.items[0]?.value;
  const ht = m.s.high.items[0]?.value;
  const shown = a === b ? (lt + ht) / 2 : a > b ? lt : ht;
  const truth = medianBySort(stream)!;
  m.push(
    "nb-miss",
    `Κάτω ${a}, πάνω ${b}. Οι κορυφές, ${lt} και ${ht}, δεν είναι πια η μέση: η «διάμεσος» βγαίνει ${fmt(shown)}, ενώ η σωστή είναι ${fmt(truth)}.`,
    {
      low: calm(m.s.low),
      high: calm(m.s.high),
      side: undefined,
      median: shown,
      medians: [shown],
      tops: a > b ? ["low"] : ["high"],
      wrong: shown !== truth,
      bad: shown !== truth ? (a > b ? ["low"] : ["high"]) : undefined,
      truth,
      say: `σωστή: ${fmt(truth)}`,
    },
  );
  return m.end();
}

/**
 * The p-th percentile: the lower part keeps ⌈p · n / 100⌉ values, and its top
 * is the answer. Lines: pc-push, pc-want, pc-move, pc-read.
 */
export function tracePercentile(stream: readonly number[], pct: number): MedianRun {
  const m = recorder(stream, { pct });
  stream.forEach((x, n) => {
    place(m, x, n, "pc-push", ["pc-push", "pc-push"]);
    const want = rankFor(pct, n + 1);
    let [a] = sizes(m.s);
    m.push(
      "pc-want",
      `${n + 1} τιμές: το κάτω μέρος πρέπει να έχει ⌈${pct}% · ${n + 1}⌉ = ${want}. Έχει ${a}.`,
      { low: calm(m.s.low), high: calm(m.s.high), side: undefined },
    );
    while (a !== want) {
      cross(m, a > want ? "low" : "high", "pc-move");
      [a] = sizes(m.s);
    }
    const top = m.s.low.items[0].value;
    m.push(
      "pc-read",
      `Το ${pct}ό εκατοστημόριο είναι η κορυφή του κάτω μέρους: ${top}. ${want === n + 1 ? "Όλες οι τιμές είναι ως εκεί." : `${want} από ${n + 1} τιμές είναι ως εκεί.`}`,
      {
        low: calm(m.s.low),
        high: calm(m.s.high),
        moving: undefined,
        side: undefined,
        median: top,
        medians: [...m.s.medians, top],
        tops: ["low"],
        say: `${pct}%`,
      },
    );
  });
  return m.end();
}

/** levels for both halves, the most that a run needs, so that the tree keeps its size */
export function fixLevels(run: MedianRun): MedianRun {
  const levels = Math.max(
    1,
    ...run.trace.map((t) =>
      levelsFor(Math.max(t.state.low.items.length, t.state.high.items.length)),
    ),
  );
  const set = (s: MedianState) => ({ ...s, levels });
  return { trace: run.trace.map((t) => ({ ...t, state: set(t.state) })), after: set(run.after) };
}

/* ---------- plain versions, for counts and checks ---------- */

/** The median after every value, with the work of the two heaps. */
export function runningMedians(values: readonly number[]) {
  const low = plainHeap("max");
  const high = plainHeap("min");
  const medians: number[] = [];
  let [compares, moves] = [0, 0];
  for (const x of values) {
    compares++;
    if (!low.a.length || x <= low.a[0]) low.push(x);
    else high.push(x);
    if (low.a.length > high.a.length + 1) {
      high.push(low.pop()!);
      moves++;
    } else if (high.a.length > low.a.length + 1) {
      low.push(high.pop()!);
      moves++;
    }
    medians.push(
      low.a.length === high.a.length
        ? (low.a[0] + high.a[0]) / 2
        : low.a.length > high.a.length
          ? low.a[0]
          : high.a[0],
    );
  }
  return { medians, moves, work: compares + low.work + high.work, low: low.a, high: high.a };
}

/** The p-th percentile after every value, kept with two heaps. */
export function runningPercentile(values: readonly number[], pct: number) {
  const low = plainHeap("max");
  const high = plainHeap("min");
  let [compares, moves] = [0, 0];
  let last: number | undefined;
  values.forEach((x, i) => {
    compares++;
    if (!low.a.length || x <= low.a[0]) low.push(x);
    else high.push(x);
    const want = rankFor(pct, i + 1);
    while (low.a.length !== want) {
      if (low.a.length > want) high.push(low.pop()!);
      else low.push(high.pop()!);
      moves++;
    }
    last = low.a[0];
  });
  return { answer: last, moves, work: compares + low.work + high.work };
}

/** Pairs i < j with a[i] > a[j]: the shifts of inserting into a sorted array. */
export function inversions(values: readonly number[]): number {
  const a = [...values];
  const tmp = new Array<number>(a.length);
  let count = 0;
  for (let w = 1; w < a.length; w *= 2)
    for (let lo = 0; lo < a.length - w; lo += 2 * w) {
      const mid = lo + w;
      const hi = Math.min(lo + 2 * w, a.length);
      let [i, j, k] = [lo, mid, lo];
      while (i < mid && j < hi) {
        if (a[j] < a[i]) {
          count += mid - i;
          tmp[k++] = a[j++];
        } else tmp[k++] = a[i++];
      }
      while (i < mid) tmp[k++] = a[i++];
      while (j < hi) tmp[k++] = a[j++];
      for (let t = lo; t < hi; t++) a[t] = tmp[t];
    }
  return count;
}

/** Insert every value into a sorted array: binary search, then shift the bigger ones. */
export function sortedArrayWork(values: readonly number[]): number {
  let search = 0;
  for (let i = 0; i < values.length; i++) search += Math.ceil(Math.log2(i + 1));
  return search + inversions(values);
}

/** Work per value for 100, 200, … random values: a sorted array and two heaps. */
export function medianCosts(points: number, step: number) {
  return Array.from({ length: points }, (_, j) => {
    const n = (j + 1) * step;
    let s = 20261216 + 13 * j;
    const values = Array.from({ length: n }, () => {
      s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
      return (s >> 8) % 1_000_000;
    });
    return {
      n,
      sorted: +(sortedArrayWork(values) / n).toFixed(1),
      heaps: +(runningMedians(values).work / n).toFixed(1),
    };
  });
}
