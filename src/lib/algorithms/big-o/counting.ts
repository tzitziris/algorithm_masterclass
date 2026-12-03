/**
 * Four tiny algorithms, one per growth class, used throughout the Big-O lesson.
 * Each has a plain implementation (the "truth") and a trace generator that
 * records every counted operation. Tests assert both agree.
 *
 * What we count ("one step"):
 *  - first:            1 array read
 *  - binarySearch:     1 comparison of the target with a[mid] per loop iteration
 *  - sum:              1 addition per element
 *  - hasDuplicatePair: 1 comparison a[i] == a[j] per pair examined
 */
import { snap, type ArrayState } from "../array-state";
import { TraceRecorder, type Trace } from "@/lib/trace/types";

/* ------------------------------------------------------------------ O(1) */

export function first(a: readonly number[]): number | null {
  return a.length === 0 ? null : a[0];
}

export function traceFirst(a: readonly number[]): Trace<ArrayState> {
  const r = new TraceRecorder<ArrayState>(["reads"]);
  r.push({
    state: snap(a),
    line: "start",
    message: `Κλήση \`first\` με n = ${a.length}.`,
    vars: { n: a.length },
  });
  if (a.length === 0) {
    r.push({
      state: snap(a, {}, [], { result: "null (κενός πίνακας)" }),
      line: "empty",
      message: "Ο πίνακας είναι κενός: δεν υπάρχει πρώτο στοιχείο, επιστρέφουμε **null**.",
      why: "Edge case: χωρίς αυτόν τον έλεγχο η `a[0]` θα πετούσε `ArrayIndexOutOfBoundsException`.",
      vars: { n: 0 },
    });
    return r.steps;
  }
  r.count("reads");
  r.push({
    state: snap(a, { 0: "active" }, [{ name: "0", index: 0 }], { result: `επιστρέφει ${a[0]}` }),
    line: "read",
    message: `Μία ανάγνωση: \`a[0]\` = **${a[0]}**. Τέλος.`,
    why: "Η θέση μνήμης του `a[0]` υπολογίζεται απευθείας, όσο μεγάλος κι αν είναι ο πίνακας: 1 βήμα για κάθε n.",
    vars: { n: a.length, result: a[0] },
  });
  return r.steps;
}

/* ------------------------------------------------------------- O(log n) */

/** Classic iterative binary search on a sorted array. Returns an index of `target` or -1. */
export function binarySearch(a: readonly number[], target: number): number {
  let lo = 0;
  let hi = a.length - 1;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (a[mid] === target) return mid;
    if (a[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}

/** Number of loop iterations binary search makes in the worst case: ⌊log₂ n⌋ + 1 (0 for n = 0). */
export function binarySearchWorstSteps(n: number): number {
  return n <= 0 ? 0 : Math.floor(Math.log2(n)) + 1;
}

export function isSortedAsc(a: readonly number[]): boolean {
  for (let i = 1; i < a.length; i++) if (a[i - 1] > a[i]) return false;
  return true;
}

export function traceBinarySearch(a: readonly number[], target: number): Trace<ArrayState> {
  const r = new TraceRecorder<ArrayState>(["comparisons"]);
  let lo = 0;
  let hi = a.length - 1;
  r.push({
    state: snap(a, {}, ptrs(lo, hi), { range: [lo, hi] }),
    line: "init",
    message: `Ψάχνουμε το **${target}**. Όλος ο πίνακας είναι υποψήφιος: lo = 0, hi = ${hi}.`,
    why: "Η δυαδική αναζήτηση προϋποθέτει **ταξινομημένο** πίνακα.",
    vars: { target, lo, hi },
  });
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    r.count("comparisons");
    const pm = [...ptrs(lo, hi), { name: "mid", index: mid }];
    if (a[mid] === target) {
      r.push({
        state: snap(a, { [mid]: "done" }, pm, {
          range: [lo, hi],
          result: `βρέθηκε στη θέση ${mid}`,
        }),
        line: "found",
        message: `a[${mid}] = ${a[mid]} = target. **Βρέθηκε** στη θέση ${mid}.`,
        vars: { target, lo, hi, mid },
      });
      return r.steps;
    }
    const goRight = a[mid] < target;
    r.push({
      state: snap(a, { [mid]: "compare" }, pm, { range: [lo, hi] }),
      line: goRight ? "right" : "left",
      message: goRight
        ? `a[${mid}] = ${a[mid]} < ${target}: ο στόχος δεν μπορεί να είναι αριστερά. Κρατάμε το **δεξί** μισό.`
        : `a[${mid}] = ${a[mid]} > ${target}: ο στόχος δεν μπορεί να είναι δεξιά. Κρατάμε το **αριστερό** μισό.`,
      why: `Μία σύγκριση πετά περίπου τα μισά από τα ${hi - lo + 1} υποψήφια στοιχεία.`,
      vars: { target, lo, hi, mid },
    });
    if (goRight) lo = mid + 1;
    else hi = mid - 1;
  }
  r.push({
    state: snap(a, {}, [], { result: "δεν βρέθηκε (-1)" }),
    line: "missing",
    message: `lo > hi: δεν έμειναν υποψήφια. Το ${target} **δεν υπάρχει**, επιστρέφουμε -1.`,
    vars: { target, lo, hi },
  });
  return r.steps;
}

function ptrs(lo: number, hi: number) {
  const p: { name: string; index: number }[] = [];
  if (lo >= 0) p.push({ name: "lo", index: lo });
  if (hi >= 0) p.push({ name: "hi", index: hi });
  return p;
}

/* ------------------------------------------------------------------ O(n) */

export function sum(a: readonly number[]): number {
  let total = 0;
  for (const x of a) total += x;
  return total;
}

export function traceSum(a: readonly number[]): Trace<ArrayState> {
  const r = new TraceRecorder<ArrayState>(["ops"]);
  let total = 0;
  r.push({ state: snap(a), line: "init", message: "Ξεκινάμε με `total = 0`.", vars: { total } });
  const done: Record<number, "done"> = {};
  for (let i = 0; i < a.length; i++) {
    total += a[i];
    r.count("ops");
    r.push({
      state: snap(a, { ...done, [i]: "active" }, [{ name: "i", index: i }]),
      line: "add",
      message: `Προσθέτουμε a[${i}] = ${a[i]} → total = **${total}**.`,
      why:
        i === 0
          ? "Κάθε στοιχείο πρέπει να το δούμε ακριβώς μία φορά: δεν υπάρχει συντόμευση."
          : undefined,
      vars: { i, "a[i]": a[i], total },
    });
    done[i] = "done";
  }
  r.push({
    state: snap(a, { ...done }, [], { result: `άθροισμα = ${total}` }),
    line: "return",
    message: `Τέλος: ${a.length} προσθέσεις για n = ${a.length}. Επιστρέφουμε **${total}**.`,
    vars: { total },
  });
  return r.steps;
}

/* ----------------------------------------------------------------- O(n²) */

/** True if any two *different positions* hold equal values. */
export function hasDuplicatePair(a: readonly number[]): boolean {
  for (let i = 0; i < a.length; i++)
    for (let j = i + 1; j < a.length; j++) if (a[i] === a[j]) return true;
  return false;
}

/** Comparisons in the worst case (no duplicates): n(n-1)/2. */
export function pairComparisonsWorst(n: number): number {
  return n < 2 ? 0 : (n * (n - 1)) / 2;
}

export function traceHasDuplicatePair(a: readonly number[]): Trace<ArrayState> {
  const r = new TraceRecorder<ArrayState>(["comparisons"]);
  r.push({
    state: snap(a),
    line: "start",
    message: `Ελέγχουμε κάθε ζεύγος θέσεων (i, j) με i < j. Για n = ${a.length} είναι έως **${pairComparisonsWorst(a.length)}** ζεύγη.`,
    vars: { n: a.length },
  });
  for (let i = 0; i < a.length; i++) {
    for (let j = i + 1; j < a.length; j++) {
      r.count("comparisons");
      const eq = a[i] === a[j];
      r.push({
        state: snap(
          a,
          eq ? { [i]: "done", [j]: "done" } : { [i]: "active", [j]: "compare" },
          [
            { name: "i", index: i },
            { name: "j", index: j },
          ],
          eq ? { result: `διπλότυπο: θέσεις ${i} και ${j}` } : {},
        ),
        line: eq ? "found" : "compare",
        message: eq
          ? `a[${i}] = a[${j}] = ${a[i]}: **βρέθηκε διπλότυπο**, επιστρέφουμε true αμέσως.`
          : `a[${i}] = ${a[i]} ≠ a[${j}] = ${a[j]}. Επόμενο ζεύγος.`,
        why:
          eq && r.counters.comparisons < pairComparisonsWorst(a.length)
            ? "Αυτό είναι καλύτερη από τη χειρότερη περίπτωση: σταματήσαμε νωρίς."
            : undefined,
        vars: { i, j, "a[i]": a[i], "a[j]": a[j] },
      });
      if (eq) return r.steps;
    }
  }
  r.push({
    state: snap(a, {}, [], { result: "κανένα διπλότυπο (false)" }),
    line: "none",
    message: `Ελέγχθηκαν όλα τα ${pairComparisonsWorst(a.length)} ζεύγη χωρίς ισότητα: επιστρέφουμε **false**. Αυτή είναι η χειρότερη περίπτωση.`,
    vars: { n: a.length },
  });
  return r.steps;
}
