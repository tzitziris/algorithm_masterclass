/**
 * Top-k: the k biggest values of a stream, kept in a min-heap of size k whose
 * root is the weakest of them. A newcomer is compared with the root only: it
 * replaces it, or it is dropped. Also the answer in order, the wrong heap (a
 * max-heap of size k), the k smallest, the k most frequent words, and the way
 * with all the data at hand (build a heap of everything, pop k).
 */
import {
  at,
  before,
  HOLE,
  itemsOf,
  plainHeap,
  pushOne,
  recorder,
  siftDown,
  valuesOf,
  type HeapRun,
  type HeapState,
  type Item,
  type Kind,
  type Rec,
} from "@/lib/algorithms/binary-heaps/heap";
import { floyd, traceBuild } from "@/lib/algorithms/building-a-heap/build";

/** report every line of the heap helpers as the line of the call that runs them */
function relabel(r: Rec, map: () => Record<string, string>) {
  const push = r.push;
  r.push = (line, message, next) => push(map()[line] ?? line, message, next);
  return r;
}

/**
 * The k biggest (min-heap) or the k smallest (max-heap) of `stream`.
 * Lines: tk-loop, tk-fill, tk-cmp, tk-replace, tk-drop, tk-done.
 */
export function traceTopK(stream: readonly number[], k: number, kind: Kind = "min"): HeapRun {
  let phase = "tk-fill";
  const r = relabel(
    recorder([], kind, { places: k, stream: [...stream], fate: [], at: 0 }),
    () => ({
      "in-place": "tk-fill",
      "up-cmp": phase,
      "up-swap": phase,
      "up-stop": phase,
      "dn-leaf": phase,
      "dn-pick": phase,
      "dn-swap": phase,
      "dn-stop": phase,
    }),
  );
  const word = kind === "min" ? "μεγαλύτερα" : "μικρότερα";
  stream.forEach((x, n) => {
    const fate = [...(r.s.fate ?? [])];
    if (r.s.items.length < k) {
      phase = "tk-fill";
      fate[n] = "in";
      r.push(
        "tk-loop",
        `Έρχεται το ${x}. Ο heap έχει ${r.s.items.length} από ${k}: μπαίνει χωρίς σύγκριση.`,
        {
          at: n,
          fate,
          current: undefined,
          other: undefined,
          path: [],
        },
      );
      pushOne(r, { id: `s${n}`, value: x });
      if (r.s.items.length === k)
        r.push(
          "tk-fill",
          `Ο heap γέμισε με ${k}. Στην κορυφή είναι ο πιο αδύναμος από αυτούς, το ${at(r, 0)}.`,
          { current: 0, other: undefined, path: [], say: "ο πιο αδύναμος" },
        );
      return;
    }
    const top = at(r, 0);
    r.compare();
    r.push(
      "tk-loop",
      `Έρχεται το ${x}. Συγκρίνεται μόνο με την κορυφή, το ${top}: τον πιο αδύναμο από τα ${k}.`,
      {
        at: n,
        current: 0,
        other: undefined,
        path: [],
        say: `${x} ${before(kind, top, x) ? (kind === "min" ? ">" : "<") : kind === "min" ? "≤" : "≥"} ${top}`,
      },
    );
    if (before(kind, top, x)) {
      const old = r.s.items[0];
      fate[n] = "in";
      fate[Number(old.id.slice(1))] = "gone";
      phase = "tk-replace";
      r.push(
        "tk-cmp",
        `${x} ${kind === "min" ? ">" : "<"} ${top}: το ${x} μπαίνει στα ${k} ${word}, και το ${top} βγαίνει.`,
        {
          current: 0,
          say: "μέσα",
        },
      );
      r.push(
        "tk-replace",
        `Το ${x} παίρνει τη θέση του ${top} στην κορυφή και κατεβαίνει όσο χρειάζεται.`,
        {
          items: [{ id: `s${n}`, value: x }, ...r.s.items.slice(1)],
          fate,
          current: 0,
          path: [0],
        },
      );
      siftDown(r, 0);
      r.push("tk-replace", `Στην κορυφή είναι τώρα το ${at(r, 0)}: ο νέος πιο αδύναμος.`, {
        current: undefined,
        other: undefined,
      });
    } else {
      fate[n] = "out";
      r.push(
        "tk-drop",
        `${x} ${kind === "min" ? "≤" : "≥"} ${top}: δεν ξεπερνά ούτε τον πιο αδύναμο, άρα κανέναν. Πετιέται μετά από μία σύγκριση.`,
        { fate, current: undefined, say: undefined },
      );
    }
  });
  const kept = valuesOf(r.s.items);
  r.push(
    "tk-done",
    `Η ροή είχε ${stream.length} τιμές. Ο heap κράτησε τα ${k} ${word}: ${[...kept].sort((a, b) => (kind === "min" ? b - a : a - b)).join(", ")}. Η κορυφή, ${kept[0]}, είναι η ${k}η ${kind === "min" ? "μεγαλύτερη" : "μικρότερη"}.`,
    { current: undefined, other: undefined, at: stream.length },
  );
  return r.end();
}

/** Pop everything: the weakest first, so the answer is read backwards. Line: tk-sort. */
export function traceAnswer(base: HeapState): HeapRun {
  const r = relabel(recorder(base.items, base.kind, { ...base, path: [], result: [] }), () =>
    Object.fromEntries(["dn-leaf", "dn-pick", "dn-swap", "dn-stop"].map((l) => [l, "tk-sort"])),
  );
  const k = base.items.length;
  const out: number[] = [];
  while (r.s.items.length) {
    const top = at(r, 0);
    out.unshift(top);
    const rest = r.s.items.slice(1);
    r.push(
      "tk-sort",
      `Βγαίνει το ${top}, ο πιο αδύναμος που έμεινε. Μπαίνει στην **αρχή** της απάντησης.`,
      {
        items: rest.length ? [HOLE, ...rest] : [],
        hole: rest.length ? 0 : undefined,
        current: 0,
        result: [...out],
      },
    );
    if (rest.length) {
      r.push(
        "tk-sort",
        `Το τελευταίο, ${rest[rest.length - 1].value}, πηγαίνει στην κορυφή και κατεβαίνει.`,
        {
          items: [rest[rest.length - 1], ...rest.slice(0, -1)],
          hole: undefined,
          current: 0,
        },
      );
      siftDown(r, 0);
    }
  }
  r.push("tk-done", `Η απάντηση με σειρά: ${out.join(", ")}. ${k} pop, το καθένα O(log k).`, {
    current: undefined,
    other: undefined,
  });
  return r.end();
}

/**
 * The trap: a max-heap holds the k biggest, so its root is the best of them,
 * not the weakest. To let `x` in, all k must be searched. Lines: wr-peek, wr-scan, wr-swap.
 */
export function traceWrong(kept: readonly number[], x: number): HeapRun {
  let items: Item[] = [];
  for (const v of kept) {
    const t = recorder(items, "max");
    pushOne(t, { id: `w${v}`, value: v });
    items = t.s.items;
  }
  const r = recorder(items, "max", { places: kept.length });
  r.compare();
  r.push(
    "wr-peek",
    `Έρχεται το ${x}. Η κορυφή είναι το ${at(r, 0)}, το **καλύτερο** από τα ${kept.length}. Το ότι ${x} < ${at(r, 0)} δεν λέει αν πρέπει να μπει.`,
    {
      current: 0,
      say: "δεν βοηθά",
    },
  );
  let weakest = 0;
  for (let i = 1; i < items.length; i++) {
    r.compare();
    if (items[i].value < items[weakest].value) weakest = i;
    r.push(
      "wr-scan",
      `Ψάχνουμε τον πιο αδύναμο έναν έναν: θέση ${i}, ${items[i].value}. Ως τώρα ο πιο αδύναμος είναι το ${items[weakest].value}.`,
      {
        current: i,
        other: weakest,
        path: [...r.s.path, i],
      },
    );
  }
  r.push(
    "wr-swap",
    `Ο πιο αδύναμος, ${items[weakest].value}, βρέθηκε μόνο αφού κοιτάξαμε **όλα** τα ${items.length}: O(k) για κάθε τιμή της ροής, όχι O(log k).`,
    { current: weakest, other: undefined, path: [], say: "βρέθηκε" },
  );
  return r.end();
}

/** Count the words, then keep the k most frequent in a min-heap by count. Lines: fq-count, fq-add, fq-poll, fq-done. */
export function traceFrequent(words: readonly string[], k: number) {
  const counts = new Map<string, number>();
  const order: string[] = [];
  for (const w of words) {
    if (!counts.has(w)) order.push(w);
    counts.set(w, (counts.get(w) ?? 0) + 1);
  }
  let phase = "fq-add";
  const r = relabel(recorder([], "min", { places: k + 1 }), () => ({
    "in-place": "fq-add",
    "up-cmp": phase,
    "up-swap": phase,
    "up-stop": phase,
    "dn-leaf": phase,
    "dn-pick": phase,
    "dn-swap": phase,
    "dn-stop": phase,
  }));
  r.push(
    "fq-count",
    `Πρώτα μετράμε με έναν HashMap: ${order.map((w) => `${w} ${counts.get(w)}`).join(", ")}. ${words.length} λέξεις, ${order.length} διαφορετικές.`,
    {},
  );
  for (const w of order) {
    phase = "fq-add";
    r.push(
      "fq-add",
      `Η λέξη ${w}, με ${counts.get(w)} ${counts.get(w) === 1 ? "εμφάνιση" : "εμφανίσεις"}, μπαίνει στον heap.`,
      {
        current: undefined,
        other: undefined,
        path: [],
      },
    );
    pushOne(r, { id: `f${w}`, value: counts.get(w)! });
    if (r.s.items.length > k) {
      phase = "fq-poll";
      const top = r.s.items[0];
      const rest = r.s.items.slice(1);
      r.push(
        "fq-poll",
        `Ο heap έχει ${k + 1}: φεύγει η λιγότερο συχνή, ${top.id.slice(1)} (${top.value}).`,
        {
          items: [rest[rest.length - 1], ...rest.slice(0, -1)],
          current: 0,
          out: [...r.s.out, top.value],
          left: [...(r.s.left ?? []), top.id],
        },
      );
      siftDown(r, 0);
    }
  }
  r.push(
    "fq-done",
    `Οι ${k} συχνότερες: ${[...r.s.items]
      .sort((a, b) => b.value - a.value)
      .map((x) => `${x.id.slice(1)} (${x.value})`)
      .join(", ")}.`,
    { current: undefined, other: undefined },
  );
  return { ...r.end(), counts };
}

/** All values at hand: build a max-heap of all of them, then pop k. Lines: al-build, al-pop, al-done. */
export function traceAll(values: readonly number[], k: number): HeapRun {
  const built = traceBuild(itemsOf(values, "a"), "max");
  const r = relabel(recorder(built.after.items, "max", { result: [] }), () =>
    Object.fromEntries(["dn-leaf", "dn-pick", "dn-swap", "dn-stop"].map((l) => [l, "al-pop"])),
  );
  // the build, as one step: it was the subject of the previous lesson
  r.push(
    "al-build",
    `Κατασκευή max-heap από όλες τις ${values.length} τιμές, σε O(n): ${valuesOf(built.after.items).join(", ")}.`,
    { current: 0 },
  );
  const result: number[] = [];
  for (let i = 0; i < k && r.s.items.length; i++) {
    const top = at(r, 0);
    result.push(top);
    const rest = r.s.items.slice(1);
    r.push("al-pop", `pop: το ${top} είναι το ${i + 1}ο μεγαλύτερο.`, {
      items: rest.length ? [HOLE, ...rest] : [],
      hole: rest.length ? 0 : undefined,
      current: 0,
      result: [...result],
    });
    if (rest.length) {
      r.push(
        "al-pop",
        `Το τελευταίο, ${rest[rest.length - 1].value}, ανεβαίνει στην κορυφή και κατεβαίνει.`,
        {
          items: [rest[rest.length - 1], ...rest.slice(0, -1)],
          hole: undefined,
        },
      );
      siftDown(r, 0);
    }
  }
  r.push(
    "al-done",
    `Τα ${k} μεγαλύτερα: ${result.join(", ")}. Μνήμη O(n), χρόνος O(n + k log n).`,
    {
      current: undefined,
      other: undefined,
    },
  );
  return r.end();
}

/* ---------- plain functions, for checks and the chart ---------- */

/** The k biggest of `values`, by the min-heap of size k, with the comparisons it made. */
export function topK(values: readonly number[], k: number) {
  const h = plainHeap("min");
  let [work, entered] = [0, 0];
  for (const x of values) {
    if (h.a.length < k) h.push(x);
    else {
      work++;
      if (x > h.a[0]) {
        entered++;
        h.pop();
        h.push(x);
      }
    }
  }
  return { kept: [...h.a].sort((a, b) => b - a), work: work + h.work, entered };
}
/** comparisons of a merge sort of n values */
export function sortWork(values: readonly number[]): number {
  let work = 0;
  const sort = (a: number[]): number[] => {
    if (a.length < 2) return a;
    const [l, r] = [sort(a.slice(0, a.length >> 1)), sort(a.slice(a.length >> 1))];
    const out: number[] = [];
    let [i, j] = [0, 0];
    while (i < l.length && j < r.length) {
      work++;
      out.push(l[i] >= r[j] ? l[i++] : r[j++]);
    }
    return [...out, ...l.slice(i), ...r.slice(j)];
  };
  sort([...values]);
  return work;
}
/** a max-heap of everything, then k pops */
export function allWork(values: readonly number[], k: number): number {
  const { a, work } = floyd(values, "max");
  const h = plainHeap("max");
  // continue on the built array: the pops of a heap of everything
  h.a.push(...a);
  const before = h.work;
  for (let i = 0; i < k; i++) h.pop();
  return work + h.work - before;
}
/**
 * Work per value of the stream, for n = step, 2·step, … random values and the
 * k biggest: sort everything, heap of everything and k pops, heap of size k.
 */
export function topCosts(points: number, step: number, k: number) {
  return Array.from({ length: points }, (_, j) => {
    const n = (j + 1) * step;
    let s = 20261215 + 17 * j;
    const values = Array.from({ length: n }, () => {
      s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
      return (s >> 8) % 1_000_000;
    });
    return {
      n,
      sort: +(sortWork(values) / n).toFixed(1),
      all: +(allWork(values, k) / n).toFixed(1),
      heap: +(topK(values, k).work / n).toFixed(1),
    };
  });
}
