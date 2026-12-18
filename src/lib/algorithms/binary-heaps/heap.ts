/**
 * Binary heaps: a complete binary tree stored in an array, where every parent
 * comes before its children (smaller in a min-heap, bigger in a max-heap).
 * Index i has children 2i + 1, 2i + 2 and parent ⌊(i − 1) / 2⌋. Items keep an
 * id for life, so that the stage can follow them when they swap places.
 */
import { slotCol, type Layout, type Tree } from "@/lib/algorithms/trees/tree";
import { TraceRecorder, type Trace } from "@/lib/trace/types";

export type Kind = "min" | "max";
export interface Item {
  id: string;
  value: number;
}

export const parentOf = (i: number) => (i - 1) >> 1;
export const leftOf = (i: number) => 2 * i + 1;
export const rightOf = (i: number) => 2 * i + 2;
export const depthOf = (i: number) => Math.floor(Math.log2(i + 1));
/** levels needed for n places */
export const levelsFor = (n: number) => (n <= 0 ? 0 : depthOf(n - 1) + 1);
/** x must stand above y */
export const before = (kind: Kind, x: number, y: number) => (kind === "min" ? x < y : x > y);
export const sign = (kind: Kind) => (kind === "min" ? "<" : ">");

/** items in array order, with ids made from the tag and the place */
export const itemsOf = (values: readonly number[], tag = "h"): Item[] =>
  values.map((value, i) => ({ id: `${tag}${i}`, value }));
/** an id that no item of the heap has */
export function freshId(items: readonly Item[]): string {
  const ids = new Set(items.map((x) => x.id));
  let k = 0;
  while (ids.has(`n${k}`)) k++;
  return `n${k}`;
}
export const valuesOf = (items: readonly Item[]) => items.map((x) => x.value);

/** every parent before its children */
export const isHeap = (values: readonly number[], kind: Kind) =>
  values.every((v, i) => i === 0 || !before(kind, v, values[parentOf(i)]));

/** Place i of a tree drawn for `places` places: the columns of a perfect tree. */
export function heapLayout(items: readonly Item[], places: number): Layout {
  const h = Math.max(0, levelsFor(places) - 1);
  const at: Layout["at"] = {};
  items.forEach((item, i) => {
    const d = depthOf(i);
    at[item.id] = { depth: d, col: slotCol(h, d, i - (2 ** d - 1)) };
  });
  return { cols: 2 ** (h + 1) - 1, rows: h + 1, at };
}
export const placeOf = (i: number, places: number) => {
  const h = Math.max(0, levelsFor(places) - 1);
  const d = depthOf(i);
  return { depth: d, col: slotCol(h, d, i - (2 ** d - 1)) };
};
export function treeOf(items: readonly Item[]): Tree {
  return {
    root: items[0]?.id ?? null,
    nodes: Object.fromEntries(
      items.map((item, i) => [
        item.id,
        {
          id: item.id,
          value: String(item.value),
          left: items[leftOf(i)]?.id ?? null,
          right: items[rightOf(i)]?.id ?? null,
        },
      ]),
    ),
  };
}

/* ---------- plain operations, for counts and checks ---------- */

/** Push and pop on a plain array, counting comparisons and moves. */
export function plainHeap(kind: Kind = "min") {
  const a: number[] = [];
  let work = 0;
  const swap = (i: number, j: number) => {
    [a[i], a[j]] = [a[j], a[i]];
    work++;
  };
  const up = (i: number) => {
    while (i > 0) {
      work++;
      if (!before(kind, a[i], a[parentOf(i)])) break;
      swap(i, parentOf(i));
      i = parentOf(i);
    }
  };
  const down = (i: number) => {
    while (leftOf(i) < a.length) {
      let c = leftOf(i);
      if (c + 1 < a.length) {
        work++;
        if (before(kind, a[c + 1], a[c])) c++;
      }
      work++;
      if (!before(kind, a[c], a[i])) break;
      swap(i, c);
      i = c;
    }
  };
  return {
    a,
    get work() {
      return work;
    },
    push(x: number) {
      a.push(x);
      work++;
      up(a.length - 1);
    },
    pop(): number | undefined {
      if (!a.length) return undefined;
      const top = a[0];
      const last = a.pop()!;
      work++;
      if (a.length) {
        a[0] = last;
        down(0);
      }
      return top;
    },
  };
}

/**
 * Comparisons and moves per operation, on average, for 100 operations (every
 * other one a push, the rest pops) on n = step, 2·step, … items, the same ones
 * every time: a sorted array, an unsorted array, and a heap.
 */
export function mixedCosts(points: number, step: number, ops = 100) {
  return Array.from({ length: points }, (_, k) => {
    const n = (k + 1) * step;
    let s = 20261215 + 7 * k;
    const rnd = () => {
      s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
      return (s >> 8) % 100000;
    };
    const start = Array.from({ length: n }, rnd);
    // sorted from big to small: the smallest is at the end
    const sorted = [...start].sort((x, y) => y - x);
    const unsorted = [...start];
    const heap = plainHeap();
    for (const x of start) heap.push(x);
    const base = heap.work;
    let [ws, wu] = [0, 0];
    for (let q = 0; q < ops; q++) {
      if (q % 2 === 0) {
        const x = rnd();
        // shift every smaller value one place right, then write
        let j = sorted.length;
        while (j > 0 && sorted[j - 1] < x) j--;
        ws += sorted.length - j + 1;
        sorted.splice(j, 0, x);
        unsorted.push(x);
        wu += 1;
        heap.push(x);
      } else {
        sorted.pop();
        ws += 1;
        let m = 0;
        for (let i = 1; i < unsorted.length; i++) if (unsorted[i] < unsorted[m]) m = i;
        wu += unsorted.length;
        unsorted[m] = unsorted[unsorted.length - 1];
        unsorted.pop();
        heap.pop();
      }
    }
    return {
      n,
      sorted: Math.round(ws / ops),
      unsorted: Math.round(wu / ops),
      heap: Math.round((heap.work - base) / ops),
    };
  });
}

/* ---------- traces ---------- */

export interface HeapState {
  kind: Kind;
  items: Item[];
  /** places drawn: the tree keeps its levels during a run */
  places: number;
  current?: number;
  /** the place compared with the current one */
  other?: number;
  /** places visited in this run */
  path: number[];
  /** places whose edge to the parent was checked and holds */
  checked: number[];
  /** a place whose edge to its parent breaks the rule */
  bad?: number;
  /** places a search did not need to look at */
  skipped: number[];
  /** an empty place: the root that was taken */
  hole?: number;
  /** values handed back */
  out: number[];
  /** the item that came in */
  added?: string;
  /** index numbers on the nodes */
  numbers?: boolean;
  /** every place whose edge to its parent breaks the rule */
  broken?: number[];
  /** text on the corner of the node at a place */
  badges?: Record<number, string>;
  /** places from here to the end are roots of finished heaps */
  done?: number;
  /** a stream read one value at a time (top-k) */
  stream?: number[];
  /** place in the stream of the value being read */
  at?: number;
  /** what became of each value of the stream so far */
  fate?: ("in" | "out" | "gone")[];
  /** the answer, in order */
  result?: number[];
  /** ids of items that were pushed out */
  left?: string[];
  /** heap sort: the heap is places 0 … end − 1; from end on, the sorted part */
  end?: number;
  /** heap sort: places of the sorted part that hold a wrong value */
  stale?: number[];
  /** heap sort: the round (1 = first swap); 0 while the heap is built */
  round?: number;
  answer?: boolean | number;
  say?: string;
}
export interface HeapRun {
  trace: Trace<HeapState>;
  after: HeapState;
}

export function recorder(items: readonly Item[], kind: Kind, more: Partial<HeapState> = {}) {
  const rec = new TraceRecorder<HeapState>(["compares", "swaps"]);
  let s: HeapState = {
    kind,
    items: [...items],
    places: items.length,
    path: [],
    checked: [],
    skipped: [],
    out: [],
    ...more,
  };
  return {
    get s() {
      return s;
    },
    compare: () => rec.count("compares"),
    swapped: () => rec.count("swaps"),
    push(line: string, message: string, next: Partial<HeapState>) {
      s = { ...s, say: undefined, ...next };
      rec.push({ state: s, line, message });
    },
    end: (): HeapRun => ({ trace: rec.steps, after: s }),
  };
}
export type Rec = ReturnType<typeof recorder>;
export const still = (items: readonly Item[], kind: Kind, more: Partial<HeapState> = {}) =>
  recorder(items, kind, more).s;

export const at = (r: Rec, i: number) => r.s.items[i].value;
const swapped = (items: Item[], i: number, j: number) => {
  const out = [...items];
  [out[i], out[j]] = [out[j], out[i]];
  return out;
};
/** stands in an empty place for a moment, so that the others keep their places */
export const HOLE: Item = { id: "hole", value: 0 };
export const kindWord = (kind: Kind) => (kind === "min" ? "μικρότερο" : "μεγαλύτερο");

/** Every edge, parent against child, level by level. Lines: rl-check, rl-done. Counter: compares. */
export function traceRule(items: readonly Item[], kind: Kind): HeapRun {
  const r = recorder(items, kind);
  for (let i = 1; i < items.length; i++) {
    const [p, c] = [at(r, parentOf(i)), at(r, i)];
    r.compare();
    const ok = !before(kind, c, p);
    r.push(
      "rl-check",
      ok
        ? `Γονιός ${p}, παιδί ${c}: ${p} ${kind === "min" ? "≤" : "≥"} ${c}, ο κανόνας ισχύει.`
        : `Γονιός ${p}, παιδί ${c}: το παιδί είναι ${kindWord(kind)}. Ο κανόνας σπάει εδώ.`,
      {
        current: i,
        other: parentOf(i),
        checked: ok ? [...r.s.checked, i] : r.s.checked,
        bad: ok ? undefined : i,
      },
    );
    if (!ok) {
      r.push("rl-done", "Δεν είναι heap.", { current: undefined, other: undefined, answer: false });
      return r.end();
    }
  }
  r.push(
    "rl-done",
    `Και οι ${items.length - 1} ακμές τηρούν τον κανόνα. Το ${kindWord(kind)} όλων, ${at(r, 0)}, είναι στη ρίζα.`,
    { current: undefined, other: undefined, answer: true },
  );
  return r.end();
}

/** Look for x, skipping every subtree that starts past it. Lines: fd-visit, fd-skip, fd-found, fd-none. */
export function traceFind(items: readonly Item[], kind: Kind, x: number): HeapRun {
  const r = recorder(items, kind);
  const all = (i: number): number[] =>
    i < items.length ? [i, ...all(leftOf(i)), ...all(rightOf(i))] : [];
  let found = false;
  const walk = (i: number) => {
    if (found || i >= items.length) return;
    const v = at(r, i);
    r.compare();
    const path = [...r.s.path, i];
    if (v === x) {
      found = true;
      r.push("fd-found", `Η θέση ${i} έχει ${v}. Βρέθηκε.`, {
        current: i,
        path,
        answer: true,
        say: "βρέθηκε",
      });
      return;
    }
    if (before(kind, x, v)) {
      const gone = all(i);
      r.push(
        "fd-skip",
        `${v} ${sign(kind)} ${x} δεν ισχύει: όλο το υποδέντρο του ${v} είναι ${kind === "min" ? "μεγαλύτερο" : "μικρότερο"} από ${x}. Δεν κατεβαίνουμε.`,
        { current: i, path, skipped: [...r.s.skipped, ...gone] },
      );
      return;
    }
    r.push(
      "fd-visit",
      `${v} ${sign(kind)} ${x}: το ${x} μπορεί να είναι από κάτω, σε οποιοδήποτε από τα δύο παιδιά.`,
      { current: i, path },
    );
    walk(leftOf(i));
    walk(rightOf(i));
  };
  walk(0);
  if (!found)
    r.push(
      "fd-none",
      `Το ${x} δεν υπάρχει. Κοιτάξαμε ${r.s.path.length} από ${items.length} θέσεις.`,
      {
        current: undefined,
        answer: false,
      },
    );
  return r.end();
}

/** Every place with its children and parent. Line: ar-slot. Counter: compares (unused). */
export function traceSlots(items: readonly Item[], kind: Kind): HeapRun {
  const r = recorder(items, kind, { numbers: true });
  items.forEach((item, i) => {
    const kids = [leftOf(i), rightOf(i)].filter((c) => c < items.length);
    r.push(
      "ar-slot",
      `a[${i}] = ${item.value}. ${kids.length ? `Παιδιά στις θέσεις ${kids.join(" και ")}` : "Χωρίς παιδιά"}${i > 0 ? `, γονιός στη θέση ${parentOf(i)}` : ", είναι η ρίζα"}.`,
      { current: i, path: [...r.s.path, i] },
    );
  });
  return r.end();
}

/** Climb from place i while the item must stand above its parent. Lines: up-cmp, up-swap, up-stop. */
export function siftUp(r: Rec, i: number): number {
  while (i > 0) {
    const p = parentOf(i);
    const [x, y] = [at(r, i), at(r, p)];
    r.compare();
    if (!before(r.s.kind, x, y)) {
      r.push(
        "up-stop",
        `${x} ${sign(r.s.kind)} ${y} δεν ισχύει: ο γονιός μπορεί να μείνει από πάνω. Σταματάμε.`,
        { current: i, other: p, path: [...r.s.path, i], say: "σταματά" },
      );
      return i;
    }
    r.push(
      "up-cmp",
      `${x} ${sign(r.s.kind)} ${y}: το ${x} πρέπει να είναι πάνω από τον γονιό του.`,
      {
        current: i,
        other: p,
        path: [...r.s.path, i],
        say: `${x} ${sign(r.s.kind)} ${y}`,
      },
    );
    r.swapped();
    r.push(
      "up-swap",
      `Αλλάζουν θέση: το ${x} ανεβαίνει στη θέση ${p}, το ${y} κατεβαίνει στη ${i}.`,
      {
        items: swapped(r.s.items, i, p),
        current: p,
        other: i,
      },
    );
    i = p;
  }
  r.push("up-stop", `Το ${at(r, 0)} έφτασε στη ρίζα. Πιο πάνω δεν υπάρχει τίποτα.`, {
    current: 0,
    other: undefined,
    say: "ρίζα",
  });
  return 0;
}

/**
 * Go down from place i, swapping with the child that must stand higher (or,
 * with `wrong`, with the other one). With `size`, places from `size` on are
 * not part of the heap. Lines: dn-leaf, dn-pick, dn-swap, dn-stop.
 */
export function siftDown(r: Rec, i: number, wrong = false, size?: number): number {
  const n = () => size ?? r.s.items.length;
  for (;;) {
    if (leftOf(i) >= n()) {
      const fenced = leftOf(i) < r.s.items.length;
      r.push(
        "dn-leaf",
        fenced
          ? `Τα παιδιά του ${at(r, i)} είναι πίσω από τον φράχτη: μέσα στον heap δεν έχει παιδιά. Σταματάμε.`
          : `Το ${at(r, i)} δεν έχει παιδιά. Σταματάμε.`,
        {
          current: i,
          other: undefined,
          say: "φύλλο",
        },
      );
      return i;
    }
    let c = leftOf(i);
    const two = c + 1 < n();
    if (two) {
      r.compare();
      const better = before(r.s.kind, at(r, c + 1), at(r, c));
      if (better !== wrong) c++;
    }
    const [x, y] = [at(r, i), at(r, c)];
    const pick = two
      ? wrong
        ? `Παίρνουμε το ${kindWord(r.s.kind === "min" ? "max" : "min")} παιδί, ${y}.`
        : `Από τα δύο παιδιά, ${at(r, leftOf(i))} και ${at(r, leftOf(i) + 1)}, το ${kindWord(r.s.kind)} είναι το ${y}.`
      : `Έχει ένα μόνο παιδί, το ${y}.`;
    r.compare();
    if (!before(r.s.kind, y, x)) {
      r.push(
        "dn-stop",
        `${pick} ${y} ${sign(r.s.kind)} ${x} δεν ισχύει: το ${x} μένει εδώ. Σταματάμε.`,
        {
          current: i,
          other: c,
          path: [...r.s.path, i],
          say: "σταματά",
        },
      );
      return i;
    }
    r.push("dn-pick", `${pick} Είναι ${kindWord(r.s.kind)} από το ${x}, άρα πρέπει να ανέβει.`, {
      current: i,
      other: c,
      path: [...r.s.path, i],
      say: `${y} ${sign(r.s.kind)} ${x}`,
    });
    r.swapped();
    r.push("dn-swap", `Αλλάζουν θέση: το ${y} ανεβαίνει, το ${x} κατεβαίνει στη θέση ${c}.`, {
      items: swapped(r.s.items, i, c),
      current: c,
      other: i,
    });
    if (wrong) {
      // the child left behind is now under one that must not be over it
      const sib = c % 2 === 1 ? c + 1 : c - 1;
      if (sib < n() && before(r.s.kind, at(r, sib), at(r, i))) {
        r.push(
          "dn-swap",
          `Τώρα στη θέση ${i} είναι το ${at(r, i)}, και από κάτω του το ${at(r, sib)}, που είναι ${kindWord(r.s.kind)}. Ο κανόνας έσπασε, όσο κι αν κατέβει το ${x}.`,
          { current: undefined, other: undefined, bad: sib, answer: false },
        );
        return c;
      }
    }
    i = c;
  }
}

/** Put x in the next free place, then climb. Lines: in-place, up-*. Counters: compares, swaps. */
export function traceInsert(
  items: readonly Item[],
  kind: Kind,
  x: number,
  more: Partial<HeapState> = {},
): HeapRun {
  const item = { id: freshId(items), value: x };
  const r = recorder(items, kind, { places: items.length + 1, ...more });
  const swaps = pushOne(r, item);
  r.push(
    "up-stop",
    `Έτοιμο: ${r.s.items.length} στοιχεία, και στη ρίζα το ${at(r, 0)}. ${swaps} ${swaps === 1 ? "ανταλλαγή" : "ανταλλαγές"}, μία ανά επίπεδο που ανέβηκε.`,
    { current: undefined, other: undefined },
  );
  return r.end();
}
/** returns the swaps it took */
export function pushOne(r: Rec, item: Item): number {
  const i = r.s.items.length;
  const p = parentOf(i);
  r.push(
    "in-place",
    i === 0
      ? `Το ${item.value} μπαίνει στη θέση 0: είναι η ρίζα.`
      : `Το ${item.value} μπαίνει στην επόμενη ελεύθερη θέση, ${i}, κάτω από το ${at(r, p)}. Το σχήμα μένει πλήρες.`,
    {
      items: [...r.s.items, item],
      added: item.id,
      current: i,
      other: undefined,
      path: [i],
      places: Math.max(r.s.places, i + 1),
    },
  );
  return depthOf(i) - depthOf(siftUp(r, i));
}

/** Several pushes in a row into an empty heap. Lines: in-place, up-*. */
export function traceInserts(values: readonly number[], kind: Kind): HeapRun {
  const r = recorder([], kind, { places: values.length });
  for (const item of itemsOf(values, "s")) pushOne(r, item);
  r.push(
    "up-stop",
    `Μπήκαν ${values.length} τιμές. Το δέντρο είναι πλήρες, με ${levelsFor(values.length)} επίπεδα.`,
    { current: undefined, other: undefined },
  );
  return r.end();
}

/** Take the root, move the last item up, go down. Lines: ex-take, ex-last, dn-*, ex-done. */
export function traceExtract(items: readonly Item[], kind: Kind, wrong = false): HeapRun {
  const r = recorder(items, kind);
  const top = at(r, 0);
  r.push(
    "ex-take",
    `Το ${kindWord(kind)} είναι πάντα στη ρίζα: κρατάμε το ${top} για να το επιστρέψουμε.`,
    {
      current: 0,
      items: r.s.items.slice(1).length ? [HOLE, ...r.s.items.slice(1)] : [],
      hole: 0,
      out: [top],
    },
  );
  const rest = items.slice(1);
  if (!rest.length) {
    r.push("ex-done", `Ο heap άδειασε. Επιστρέφουμε ${top}.`, {
      current: undefined,
      hole: undefined,
      answer: top,
    });
    return r.end();
  }
  const last = rest[rest.length - 1];
  r.push(
    "ex-last",
    `Η τρύπα στη ρίζα γεμίζει με το τελευταίο στοιχείο, ${last.value}: έτσι το σχήμα μένει πλήρες. Ο κανόνας όμως μπορεί να σπάσει.`,
    {
      items: [last, ...rest.slice(0, -1)],
      hole: undefined,
      current: 0,
      say: "από το τέλος",
    },
  );
  siftDown(r, 0, wrong);
  if (!wrong || r.s.answer !== false)
    r.push(
      "ex-done",
      `Επιστρέφουμε ${top}. Στη ρίζα είναι τώρα το επόμενο ${kindWord(kind)}, ${at(r, 0)}.`,
      {
        current: undefined,
        other: undefined,
        answer: top,
      },
    );
  return r.end();
}

/** Find x, put the last item in its place, then up or down. Lines: rm-scan, rm-last, rm-fix, up-*, dn-*. */
export function traceRemove(items: readonly Item[], kind: Kind, x: number): HeapRun {
  const r = recorder(items, kind);
  let i = 0;
  for (; i < items.length; i++) {
    r.compare();
    const hit = items[i].value === x;
    r.push(
      "rm-scan",
      hit
        ? `a[${i}] = ${x}. Βρέθηκε, μετά από ${i + 1} συγκρίσεις.`
        : `a[${i}] = ${items[i].value}, όχι ${x}. Ο κανόνας δεν λέει πού αλλού να ψάξουμε: συνεχίζουμε στη σειρά.`,
      { current: i, path: [...r.s.path, i] },
    );
    if (hit) break;
  }
  if (i === items.length) {
    r.push("rm-fix", `Το ${x} δεν υπάρχει. Ο heap δεν αλλάζει.`, {
      current: undefined,
      answer: false,
    });
    return r.end();
  }
  const last = items[items.length - 1];
  const rest = items.slice(0, -1);
  if (i === items.length - 1) {
    r.push("rm-last", `Ήταν το τελευταίο στοιχείο: απλώς φεύγει.`, {
      items: rest,
      current: undefined,
    });
    return r.end();
  }
  r.push(
    "rm-last",
    `Το ${x} φεύγει και στη θέση ${i} μπαίνει το τελευταίο, ${last.value}. Αυτό μπορεί να σπάσει τον κανόνα, είτε προς τα πάνω είτε προς τα κάτω.`,
    {
      items: rest.map((it, k) => (k === i ? last : it)),
      current: i,
      path: [i],
      out: [x],
      say: "από το τέλος",
    },
  );
  r.push("rm-fix", `Δοκιμάζουμε πρώτα προς τα πάνω.`, { current: i });
  const j = siftUp(r, i);
  if (j !== i)
    r.push("rm-fix", `Ανέβηκε, άρα από κάτω του είναι όλα σωστά: δεν χρειάζεται να κατέβει.`, {
      current: undefined,
      other: undefined,
      answer: true,
    });
  else {
    siftDown(r, i);
    r.push("rm-fix", `Ο κανόνας ισχύει ξανά.`, {
      current: undefined,
      other: undefined,
      answer: true,
    });
  }
  return r.end();
}
