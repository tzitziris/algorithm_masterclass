/**
 * Building a heap from an array in place: sift down every parent, from the
 * last one back to the root (Floyd). Also the edges that break the rule, the
 * leaves that need nothing, the wrong order (from the root down), the height
 * of every node as a budget, and the work per item against one push per item.
 */
import {
  at,
  before,
  depthOf,
  isHeap,
  kindWord,
  leftOf,
  levelsFor,
  parentOf,
  plainHeap,
  recorder,
  siftDown,
  type HeapRun,
  type Item,
  type Kind,
} from "@/lib/algorithms/binary-heaps/heap";

/** the last place that has a child */
export const lastParent = (n: number) => (n >> 1) - 1;
/** how far down the node at place i can sink: the height of its subtree */
export function heightAt(n: number, i: number): number {
  let h = 0;
  for (let c = leftOf(i); c < n; c = leftOf(c)) h++;
  return h;
}
/** the most swaps a build can make: the sum of the heights, n minus the ones in n's binary form */
export const budget = (n: number) => n - n.toString(2).replace(/0/g, "").length;
/** the most swaps of n pushes: the sum of the depths */
export function insertBudget(n: number): number {
  const d = Math.floor(Math.log2(n));
  return n <= 0 ? 0 : (n + 1) * d - 2 ** (d + 1) + 2;
}
/** places whose edge to the parent breaks the rule */
export const brokenEdges = (values: readonly number[], kind: Kind) =>
  values.flatMap((v, i) => (i > 0 && before(kind, v, values[parentOf(i)]) ? [i] : []));

/** Every edge, and all the ones that break the rule. Lines: rl-check, rl-done. */
export function traceAudit(items: readonly Item[], kind: Kind): HeapRun {
  const r = recorder(items, kind, { broken: [] });
  for (let i = 1; i < items.length; i++) {
    const [p, c] = [at(r, parentOf(i)), at(r, i)];
    r.compare();
    const bad = before(kind, c, p);
    r.push(
      "rl-check",
      bad
        ? `Γονιός ${p}, παιδί ${c}: το παιδί είναι ${kindWord(kind)}. Σπάει.`
        : `Γονιός ${p}, παιδί ${c}: εντάξει.`,
      {
        current: i,
        other: parentOf(i),
        broken: bad ? [...(r.s.broken ?? []), i] : r.s.broken,
        checked: bad ? r.s.checked : [...r.s.checked, i],
      },
    );
  }
  const n = r.s.broken?.length ?? 0;
  r.push(
    "rl-done",
    n
      ? `${n} από τις ${items.length - 1} ακμές σπάνε τον κανόνα. Το σχήμα είναι σωστό, η σειρά όχι.`
      : `Καμία ακμή δεν σπάει τον κανόνα: είναι ήδη heap.`,
    { current: undefined, other: undefined, answer: n === 0 },
  );
  return r.end();
}

/** The leaves, one by one: each is a heap of one item. Line: bd-start. */
export function traceLeaves(items: readonly Item[], kind: Kind): HeapRun {
  const r = recorder(items, kind);
  const first = lastParent(items.length) + 1;
  for (let i = first; i < items.length; i++)
    r.push(
      "bd-start",
      `Θέση ${i}, ${at(r, i)}: δεν έχει παιδιά, άρα δεν μπορεί να σπάσει τον κανόνα. Είναι ήδη ένας heap ενός στοιχείου.`,
      { current: i, done: i, checked: [...r.s.checked, i] },
    );
  r.push(
    "bd-start",
    `${items.length - first} από τα ${items.length} στοιχεία είναι φύλλα, τις θέσεις ${first} ως ${items.length - 1}. Η δουλειά ξεκινά από τη θέση ${first - 1}.`,
    { current: undefined, done: first },
  );
  return r.end();
}

/**
 * Sift down the parents from place `from` back to place `to`. With `topDown`,
 * go the wrong way, from the root to the last parent.
 * Lines: bd-loop, dn-*, bd-done (or tw-loop, dn-*, tw-done).
 */
export function traceBuild(
  items: readonly Item[],
  kind: Kind,
  opts: {
    from?: number;
    to?: number;
    topDown?: boolean;
    /** counts of the phases before this one, so that the counters go on */
    start?: { compares: number; swaps: number };
  } = {},
): HeapRun {
  const n = items.length;
  const last = lastParent(n);
  const from = opts.from ?? last;
  const to = opts.to ?? 0;
  const r = recorder(items, kind, { done: opts.topDown ? undefined : from + 1 });
  for (let k = 0; k < (opts.start?.compares ?? 0); k++) r.compare();
  for (let k = 0; k < (opts.start?.swaps ?? 0); k++) r.swapped();
  const order = opts.topDown
    ? Array.from({ length: last + 1 }, (_, i) => i)
    : Array.from({ length: from - to + 1 }, (_, k) => from - k);
  for (const i of order) {
    const kids = [leftOf(i), leftOf(i) + 1].filter((c) => c < n).map((c) => at(r, c));
    r.push(
      opts.topDown ? "tw-loop" : "bd-loop",
      opts.topDown
        ? `Θέση ${i}, ${at(r, i)}: κατεβαίνει, αν και τα υποδέντρα από κάτω του δεν είναι ακόμη heaps.`
        : `Θέση ${i}, ${at(r, i)}, με παιδιά ${kids.join(" και ")}. Τα υποδέντρα των παιδιών είναι ήδη heaps: αρκεί να κατέβει.`,
      { current: i, other: undefined, path: [i] },
    );
    siftDown(r, i);
    if (!opts.topDown)
      r.push("bd-loop", `Το υποδέντρο της θέσης ${i} είναι τώρα heap.`, {
        current: undefined,
        other: undefined,
        done: i,
        path: [],
      });
  }
  const values = r.s.items.map((x) => x.value);
  const swaps = r.s.items.length && r.end().trace.at(-1)?.counters?.swaps;
  if (opts.topDown) {
    const broken = brokenEdges(values, kind);
    r.push(
      "tw-done",
      broken.length
        ? `Τέλος, αλλά δεν είναι heap: ${broken.map((i) => `${values[parentOf(i)]} → ${values[i]}`).join(", ")}. Κάτι μικρό ανέβηκε αφού ο γονιός του είχε ήδη τελειώσει.`
        : `Αυτή τη φορά βγήκε heap, από τύχη.`,
      { current: undefined, other: undefined, path: [], broken, answer: broken.length === 0 },
    );
  } else if (to === 0 && from === last)
    r.push(
      "bd-done",
      `Έτοιμο: ${isHeap(values, kind) ? "είναι heap" : "δεν είναι heap"}, με ${swaps} ${swaps === 1 ? "ανταλλαγή" : "ανταλλαγές"} για ${n} στοιχεία. Στην κορυφή το ${kindWord(kind)}, ${values[0]}.`,
      { current: undefined, other: undefined, done: 0, answer: true },
    );
  return r.end();
}

/** Every node with its height on the corner, level by level. Line: bd-loop. */
export function traceBudget(items: readonly Item[], kind: Kind): HeapRun {
  const n = items.length;
  const r = recorder(items, kind, { badges: {} });
  let sum = 0;
  for (let d = 0; d < levelsFor(n); d++) {
    const places = Array.from({ length: n }, (_, i) => i).filter((i) => depthOf(i) === d);
    const h = heightAt(n, places[0]);
    sum += places.reduce((a, i) => a + heightAt(n, i), 0);
    r.push(
      "bd-loop",
      `Βάθος ${d}: ${places.length} ${places.length === 1 ? "κόμβος" : "κόμβοι"}, ${h === 0 ? "φύλλα, δεν κατεβαίνουν καθόλου" : `${places.length === 1 ? "" : "ο καθένας "}κατεβαίνει το πολύ ${h} ${h === 1 ? "επίπεδο" : "επίπεδα"}`}. Ως τώρα: ${sum}.`,
      {
        badges: {
          ...r.s.badges,
          ...Object.fromEntries(places.map((i) => [i, String(heightAt(n, i))])),
        },
        path: places,
      },
    );
  }
  r.push(
    "bd-loop",
    `Το πολύ ${sum} ανταλλαγές για ${n} στοιχεία. Ο αριθμός είναι πάντα μικρότερος από n.`,
    { path: [] },
  );
  return r.end();
}

/**
 * Work (comparisons and moves) per item to build a heap of n = step, 2·step, …
 * items: one push at a time with values arriving falling (the worst order) or
 * in random order, and sifting down every parent of the falling array.
 */
export function buildCosts(points: number, step: number) {
  return Array.from({ length: points }, (_, k) => {
    const n = (k + 1) * step;
    let s = 20261215 + 11 * k;
    const rnd = () => {
      s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
      return (s >> 8) % 100000;
    };
    const falling = Array.from({ length: n }, (_, i) => n - i);
    const worst = plainHeap();
    for (const x of falling) worst.push(x);
    const random = plainHeap();
    for (let i = 0; i < n; i++) random.push(rnd());
    return {
      n,
      worst: +(worst.work / n).toFixed(1),
      random: +(random.work / n).toFixed(1),
      build: +(floyd(falling).work / n).toFixed(1),
    };
  });
}
/** Sift down every parent of a copy of `values`, counting the same work as `plainHeap`. */
export function floyd(values: readonly number[], kind: Kind = "min") {
  const a = [...values];
  let work = 0;
  for (let i = lastParent(a.length); i >= 0; i--) {
    let j = i;
    while (leftOf(j) < a.length) {
      let c = leftOf(j);
      if (c + 1 < a.length) {
        work++;
        if (before(kind, a[c + 1], a[c])) c++;
      }
      work++;
      if (!before(kind, a[c], a[j])) break;
      [a[j], a[c]] = [a[c], a[j]];
      work++;
      j = c;
    }
  }
  return { a, work };
}
