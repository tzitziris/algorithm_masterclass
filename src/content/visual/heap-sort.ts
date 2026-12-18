/**
 * Visual story of "Heap Sort": build a max-heap in the array, swap the root
 * to the end and fence it off, repair the heap, again, until the heap is
 * gone; a longer array, the trap of a forgotten fence, equal values that
 * change order, a sorted input that saves nothing, stopping after k rounds,
 * and comparisons per item against merge sort.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  itemsOf,
  valuesOf,
  type HeapRun,
  type HeapState,
} from "@/lib/algorithms/binary-heaps/heap";
import {
  heapSort,
  insertionCompares,
  mergeSortCompares,
  sortCosts,
  traceHeapSort,
} from "@/lib/algorithms/heap-sort/heapsort";
import type { Trace } from "@/lib/trace/types";

export type SortKind =
  | "build"
  | "swap"
  | "fix"
  | "again"
  | "rest"
  | "long"
  | "fence"
  | "stable"
  | "sorted"
  | "topk"
  | "cost";

export const START = [5, 2, 9, 4, 8, 1, 7];
export const LONG = [6, 13, 2, 9, 15, 4, 11, 1, 8, 14, 3, 12, 7, 10, 5];
export const RISING = Array.from({ length: 15 }, (_, i) => i + 1);
/** equal values told apart by a letter */
export const TIED = [5, 2, 5, 4];
export const TIED_TAGS: Record<string, string> = { q0: "α", q2: "β" };
export const K = 3;

const whole = traceHeapSort(itemsOf(START));
const starts = whole.trace.flatMap((t, i) => (t.line === "hs-swap" ? [i] : []));
const fixes = whole.trace.flatMap((t, i) => (t.line === "hs-fix" ? [i] : []));
/** the part of the whole run from place a up to (not with) place b */
const cut = (a: number, b: number): HeapRun => {
  const trace = whole.trace.slice(a, b);
  return { trace, after: trace[trace.length - 1].state };
};
const built = whole.trace[starts[0] - 1].state.items;
const tied = TIED.map((value, i) => ({ id: `q${i}`, value }));

export const RUNS = {
  build: cut(0, starts[0]),
  swap: cut(starts[0], fixes[0] + 1),
  fix: cut(fixes[0] + 1, starts[1]),
  again: cut(starts[1], starts[2]),
  rest: cut(starts[2], whole.trace.length),
  long: traceHeapSort(itemsOf(LONG, "l")),
  fence: traceHeapSort(built, { built: true, noFence: true }),
  stable: traceHeapSort(tied),
  sorted: traceHeapSort(itemsOf(RISING, "r")),
  topk: traceHeapSort(itemsOf(LONG, "l"), { rounds: K }),
} satisfies Record<string, HeapRun>;
type RunName = keyof typeof RUNS;

/** comparisons per item for 100 to 3.000 items */
export const COSTS = sortCosts(30, 100);
export const BIG = COSTS[COSTS.length - 1];
export const count = (run: HeapRun, name: "compares" | "swaps") =>
  run.trace.at(-1)?.counters?.[name] ?? 0;
/** thousands with a Greek point */
export const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ".");
/** decimals with a Greek comma */
export const decimal = (x: number) => String(x).replace(".", ",");
const list = (values: readonly number[]) => values.join(", ");

export const BUILT = valuesOf(built);
export const SORTED = valuesOf(whole.after.items);
/** the plain counts agree with the traced ones (a unit test checks it) */
export const PLAIN = {
  long: heapSort(LONG),
  sorted: heapSort(RISING),
  topk: heapSort(LONG, "max", K),
  insertion: insertionCompares(RISING),
  merge: mergeSortCompares(LONG).compares,
};

export interface SortCtx {
  kind: SortKind;
  micro: Trace<HeapState>;
  idle: HeapState;
  counters: Record<string, number>;
  line: string;
  note?: string;
  leaky: boolean;
  tags?: Record<string, string>;
}
export interface SortStep {
  id: string;
  title: string;
  kind: SortKind;
  run: RunName;
  /** no run: show this line */
  line?: string;
  view(ctx: SortCtx): StepView;
}

export const SORT_STEPS: SortStep[] = [
  {
    id: "build",
    title: "Πρώτα, ένας max-heap",
    kind: "build",
    run: "build",
    view: (c) => ({
      title: "Πρώτα, ένας max-heap",
      badge: "Ιδέα",
      body: [
        `Ένας max-heap ξέρει πάντα το **μεγαλύτερο**: είναι στη ρίζα. Για να ταξινομήσουμε, παίρνουμε το μεγαλύτερο, μετά το μεγαλύτερο από όσα έμειναν, και ούτω καθεξής.`,
        `Πρώτα όμως ο πίνακας ${list(START)} πρέπει να γίνει max-heap. Τον φτιάχνουμε επί τόπου, όπως στην κατασκευή heap: κάθε γονιός κατεβαίνει, από τον τελευταίο ως τη ρίζα.`,
      ],
      what: "Πάτα **Εκτέλεση**: οι τρεις γονείς ελέγχονται με τη σειρά, από τη θέση 2 ως τη ρίζα, και το 9 ανεβαίνει στην κορυφή.",
      why: "Η κατασκευή κοστίζει O(n). Το ακριβό κομμάτι της ταξινόμησης είναι αυτό που ακολουθεί.",
      observe: `Αποτέλεσμα: ${list(valuesOf(c.idle.items))}. Το έξυπνο μέρος του αλγορίθμου είναι **πού** θα κρατάμε τα στοιχεία που βγαίνουν.`,
    }),
  },
  {
    id: "swap",
    title: "Το μεγαλύτερο στο τέλος",
    kind: "swap",
    run: "swap",
    view: () => ({
      title: "Το μεγαλύτερο στο τέλος",
      badge: "Βήμα",
      body: [
        `Η ρίζα, ${BUILT[0]}, ανταλλάσσει θέση με το **τελευταίο** στοιχείο του heap, ${BUILT[START.length - 1]}. Το ${BUILT[0]} πάει στο τελευταίο κελί του πίνακα: εκεί ακριβώς ανήκει το μεγαλύτερο.`,
        "Ο **φράχτης** κλείνει πίσω του. Ό,τι είναι πίσω από τον φράχτη είναι τελειωμένο και δεν ανήκει πια στον heap.",
      ],
      what: "Πάτα **Εκτέλεση**: ο κύβος της ρίζας και ο τελευταίος αλλάζουν θέση, στο δέντρο και στον πίνακα.",
      why: "Το pop ενός heap αφήνει μια θέση ελεύθερη στο τέλος του πίνακα. Αυτή η θέση είναι η σωστή θέση για το στοιχείο που βγήκε.",
      observe:
        "Στο δέντρο το 9 μένει ξεθωριασμένο, χωρίς δείκτη από τον γονιό του: ο heap έχει τώρα ένα στοιχείο λιγότερο. Η ρίζα του όμως είναι λάθος.",
    }),
  },
  {
    id: "fix",
    title: "Επισκευή του heap",
    kind: "fix",
    run: "fix",
    view: (c) => ({
      title: "Επισκευή του heap",
      badge: "Βήμα",
      body: [
        `Η νέα ρίζα, ${BUILT[START.length - 1]}, κατεβαίνει (sift down), όπως σε κάθε pop: ανταλλάσσει θέση με το μεγαλύτερο παιδί, όσο εκείνο είναι μεγαλύτερο.`,
        "Το siftDown παίρνει ως όριο το **μέγεθος του heap**, όχι του πίνακα. Τα κελιά πίσω από τον φράχτη δεν τα κοιτάζει καν.",
      ],
      what: "Πάτα **Εκτέλεση**: μία ανταλλαγή, και ο κανόνας ισχύει ξανά.",
      why: "Τα δύο υποδέντρα της ρίζας ήταν ήδη heaps. Χαλασμένη ήταν μόνο η κορυφή, άρα αρκεί ένα sift down: O(log n).",
      observe: `Στην κορυφή είναι τώρα το ${c.idle.items[0].value}, το μεγαλύτερο από όσα έμειναν.`,
    }),
  },
  {
    id: "again",
    title: "Ξανά, ένα κελί πιο πίσω",
    kind: "again",
    run: "again",
    view: (c) => ({
      title: "Ξανά, ένα κελί πιο πίσω",
      badge: "Βήμα",
      body: [
        `Ο ίδιος γύρος: το ${RUNS.fix.after.items[0].value} πάει στο τελευταίο κελί του heap, δίπλα στο 9, και ο φράχτης μετακινείται μία θέση αριστερά.`,
        "Το 1 κατεβαίνει από τη ρίζα. Τα παιδιά του στη νέα θέση είναι πίσω από τον φράχτη, οπότε σταματά εκεί.",
      ],
      what: "Πάτα **Εκτέλεση**: το ταξινομημένο κομμάτι μεγαλώνει από το τέλος, και ο heap μικραίνει από την ίδια πλευρά.",
      why: "Ο heap πιάνει πάντα τα κελιά 0 ως end − 1 και τα ταξινομημένα τα κελιά end ως n − 1. Τα δύο μαζί γεμίζουν τον πίνακα, χωρίς κενό και χωρίς επικάλυψη.",
      observe: `Ως εδώ: ${c.counters.swaps} ανταλλαγές και ${c.counters.compares} συγκρίσεις, μαζί με την κατασκευή.`,
    }),
  },
  {
    id: "rest",
    title: "Ώσπου να αδειάσει ο heap",
    kind: "rest",
    run: "rest",
    view: (c) => ({
      title: "Ώσπου να αδειάσει ο heap",
      badge: "Αποτέλεσμα",
      body: [
        `Τέσσερις γύροι ακόμη, ο καθένας ίδιος: ανταλλαγή της ρίζας με το τέλος του heap, φράχτης, sift down. Όταν ο heap έχει ένα στοιχείο, αυτό είναι το μικρότερο και είναι ήδη στη θέση 0.`,
        `Αποτέλεσμα: **${list(SORTED)}**, με ${c.counters.compares} συγκρίσεις και ${c.counters.swaps} ανταλλαγές συνολικά.`,
      ],
      what: "Πάτα **Εκτέλεση**: σε κάθε γύρο ο φράχτης κάνει ένα βήμα αριστερά.",
      why: "n − 1 γύροι, και σε καθένα ένα sift down σε heap ύψους log n: O(n log n). Η κατασκευή O(n) δεν αλλάζει το σύνολο.",
      observe:
        "Δεν χρειάστηκε δεύτερος πίνακας: ο heap και τα ταξινομημένα μοιράστηκαν τον ίδιο, σε όλη τη διάρκεια. Επιπλέον μνήμη O(1).",
    }),
  },
  {
    id: "long",
    title: "Ολόκληρος ο αλγόριθμος",
    kind: "long",
    run: "long",
    view: (c) => ({
      title: "Ολόκληρος ο αλγόριθμος",
      badge: "Αλγόριθμος",
      body: [
        `Τώρα ${LONG.length} τιμές σε τυχαία σειρά. Πρώτα η κατασκευή του max-heap, μετά ${LONG.length - 1} γύροι.`,
        `Συνολικά **${c.counters.compares} συγκρίσεις** και ${c.counters.swaps} ανταλλαγές. Για σύγκριση, το n · log₂ n για n = ${LONG.length} είναι περίπου ${Math.round(LONG.length * Math.log2(LONG.length))}: θεωρητική τιμή, όχι μέτρηση, αλλά ίδιας τάξης.`,
      ],
      what: "Πάτα **Εκτέλεση** ή προχώρα με τα βέλη: ο φράχτης ξεκινά από το τέλος και φτάνει στη θέση 1.",
      why: "Όλος ο κώδικας είναι δύο βρόχοι: ένας που καλεί siftDown για να φτιάξει τον heap, και ένας που ανταλλάσσει και καλεί siftDown για να τον αδειάσει.",
      observe:
        "Κάθε στοιχείο που κατεβαίνει από τη ρίζα είναι ένα από τα μικρά του τέλους. Γι' αυτό τα sift down είναι σχεδόν πάντα μακριά.",
    }),
  },
  {
    id: "fence",
    title: "Παγίδα: ο ξεχασμένος φράχτης",
    kind: "fence",
    run: "fence",
    view: () => ({
      title: "Παγίδα: ο ξεχασμένος φράχτης",
      badge: "Παγίδα",
      body: [
        "Το πιο συνηθισμένο λάθος: το siftDown παίρνει ως όριο `a.length` αντί για `end`. Στον πρώτο γύρο δεν φαίνεται, γιατί η ρίζα σταματά νωρίς.",
        "Στον δεύτερο γύρο το 1 κατεβαίνει ως τα κελιά πίσω από τον φράχτη, βλέπει εκεί το 9, και το 9 ανεβαίνει πάλι στον heap.",
      ],
      what: "Πάτα **Εκτέλεση**: η κόκκινη σύγκριση δείχνει το λάθος, το κόκκινο κελί δείχνει τι χάλασε.",
      why: "Ο φράχτης δεν είναι κάτι που φαίνεται στη μνήμη: είναι μόνο η μεταβλητή end. Αν η συνάρτηση δεν τη λάβει, για εκείνη ο heap είναι ακόμα όλος ο πίνακας.",
      observe:
        "Ένα τέτοιο λάθος περνά συχνά από μικρά τεστ. Ένα τεστ με χιλιάδες τυχαίους πίνακες και σύγκριση με το Arrays.sort το βρίσκει αμέσως.",
    }),
  },
  {
    id: "stable",
    title: "Ίσες τιμές αλλάζουν σειρά",
    kind: "stable",
    run: "stable",
    view: () => ({
      title: "Ίσες τιμές αλλάζουν σειρά",
      badge: "Ιδιότητα",
      body: [
        "Δύο στοιχεία με την ίδια τιμή, 5α και 5β, με το 5α πρώτο. Ας πούμε ότι είναι δύο παραγγελίες με την ίδια προτεραιότητα.",
        "Μετά την ταξινόμηση το 5β είναι **πριν** από το 5α. Ο heap sort **δεν είναι σταθερός** (stable): δεν κρατά την αρχική σειρά των ίσων.",
      ],
      what: "Πάτα **Εκτέλεση** και ακολούθησε το 5α: πάει πρώτο στο τέλος, γιατί ήταν στη ρίζα.",
      why: "Η ανταλλαγή ρίζας και τέλους μεταφέρει ένα στοιχείο πάνω από όλα τα υπόλοιπα, χωρίς να κοιτάξει τι υπάρχει ανάμεσα.",
      observe:
        "Αν χρειάζεσαι σταθερότητα, π.χ. ταξινόμηση πρώτα με όνομα και μετά με ημερομηνία, χρησιμοποίησε merge sort, ή πρόσθεσε τη θέση ως δεύτερο κλειδί.",
    }),
  },
  {
    id: "sorted",
    title: "Ταξινομημένη είσοδος, καμία έκπτωση",
    kind: "sorted",
    run: "sorted",
    view: (c) => ({
      title: "Ταξινομημένη είσοδος, καμία έκπτωση",
      badge: "Σύγκριση",
      body: [
        `Οι τιμές 1 ως ${RISING.length} είναι ήδη σε αύξουσα σειρά. Ο heap sort όμως πρώτα τις κάνει max-heap, δηλαδή τις ανακατεύει, και μετά τις ταξινομεί ξανά.`,
        `Αποτέλεσμα: **${c.counters.compares} συγκρίσεις**, όσες περίπου και για τυχαία σειρά (${count(RUNS.long, "compares")}). Η ταξινόμηση με εισαγωγή (insertion sort) θα έκανε ${PLAIN.insertion}.`,
      ],
      what: "Πάτα **Εκτέλεση**: η κατασκευή φέρνει το 15 στη ρίζα, και μετά οι γύροι το ξαναστέλνουν στο τέλος.",
      why: "Ο heap sort δεν προσέχει αν η είσοδος είναι ήδη σχεδόν ταξινομημένη (δεν είναι adaptive). Κάνει O(n log n) σε κάθε είσοδο.",
      observe:
        "Αυτό είναι και πλεονέκτημα: καμία είσοδος δεν τον κάνει O(n²). Γι' αυτό η introsort, μέσα στο std::sort της C++, γυρίζει σε heap sort όταν το quicksort αργεί.",
    }),
  },
  {
    id: "topk",
    title: "Μόνο τα k μεγαλύτερα",
    kind: "topk",
    run: "topk",
    view: (c) => ({
      title: "Μόνο τα k μεγαλύτερα",
      badge: "Παραλλαγή",
      body: [
        `Αν χρειαζόμαστε μόνο τα ${K} μεγαλύτερα, σταματάμε μετά από ${K} γύρους. Τα ${K} μεγαλύτερα είναι ήδη στο τέλος, σε σειρά.`,
        `${c.counters.compares} συγκρίσεις αντί για ${count(RUNS.long, "compares")} για όλη την ταξινόμηση. Το κόστος είναι O(n + k log n).`,
      ],
      what: `Πάτα **Εκτέλεση**: μετά τον ${K}ο γύρο, ό,τι είναι μπροστά από τον φράχτη μένει heap, χωρίς σειρά.`,
      why: "Η κατασκευή κοστίζει O(n) μία φορά, και κάθε γύρος O(log n). Για μικρό k, αυτό είναι κοντά στο O(n).",
      observe:
        "Ο heap μεγέθους k του προηγούμενου μαθήματος θέλει O(k) μνήμη και δουλεύει σε ροή. Αυτός εδώ θέλει όλο τον πίνακα, αλλά καμία επιπλέον μνήμη.",
    }),
  },
  {
    id: "cost",
    title: "Το κόστος του επί τόπου",
    kind: "cost",
    run: "long",
    line: "hs-done",
    view: () => ({
      title: "Το κόστος του επί τόπου",
      badge: "Σύνοψη",
      body: [
        `Συγκρίσεις ανά στοιχείο για ${thousands(BIG.n)} στοιχεία: heap sort σε τυχαία σειρά **${decimal(BIG.heap)}**, heap sort σε ταξινομημένη σειρά **${decimal(BIG.sorted)}**, merge sort σε τυχαία σειρά **${decimal(BIG.merge)}**.`,
        `Και οι δύο είναι O(n log n): το log₂ n για n = ${thousands(BIG.n)} είναι ${decimal(BIG.log)}, μια θεωρητική τιμή, όχι μέτρηση. Ο heap sort κάνει περίπου διπλάσιες συγκρίσεις, αλλά καμία επιπλέον μνήμη.`,
      ],
      what: "Μία στήλη για κάθε εκατό στοιχεία: η στήλη 30 είναι τα 3.000. Πίσω ο heap sort σε ταξινομημένη είσοδο, στη μέση σε τυχαία, μπροστά το merge sort. Οι δύο πρώτες σειρές σχεδόν ταυτίζονται.",
      why: "Κάθε sift down από τη ρίζα κάνει δύο συγκρίσεις ανά επίπεδο (ποιο παιδί, και αν πρέπει να κατέβει), και το στοιχείο που κατεβαίνει είναι μικρό, άρα κατεβαίνει σχεδόν ως κάτω.",
      observe:
        "Στην πράξη ο heap sort είναι συχνά πιο αργός από το quicksort και το merge sort, γιατί πηδά μακριά μέσα στον πίνακα (i → 2i + 1) και η cache δεν βοηθά. Τον διαλέγουμε για την εγγύηση: O(n log n) πάντα, με O(1) μνήμη.",
    }),
  },
];

const LEAKY: SortKind[] = ["fence"];
/** Execution context of step `k`. */
export function sortCtx(k: number): SortCtx {
  const { kind, run, line } = SORT_STEPS[k];
  const { trace, after } = RUNS[run];
  const end = trace[trace.length - 1];
  return {
    kind,
    micro: line ? [] : trace,
    idle: after,
    counters: end.counters ?? {},
    line: line ?? end.line!,
    note: line ? undefined : end.message,
    leaky: LEAKY.includes(kind),
    tags: kind === "stable" ? TIED_TAGS : undefined,
  };
}
/** prefix of a full code label (dn-swap → dn) */
export const prefixOf = (line: string) => line.split("-")[0];

export function sortSearchText(): { title: string; text: string }[] {
  return SORT_STEPS.map((s, k) => {
    const v = s.view(sortCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}
