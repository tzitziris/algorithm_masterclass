/**
 * Visual story of "Top-K Problems": a min-heap of size k fills up, a newcomer
 * beats the weakest, one that does not is dropped at once, the answer in order,
 * a longer stream, the trap of a max-heap of size k, the k smallest, the k most
 * frequent words, all the data at hand, and what each way costs.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import { still, valuesOf, type HeapRun, type HeapState } from "@/lib/algorithms/binary-heaps/heap";
import {
  topCosts,
  traceAll,
  traceAnswer,
  traceFrequent,
  traceTopK,
  traceWrong,
} from "@/lib/algorithms/top-k/topk";
import type { Trace } from "@/lib/trace/types";

export type TopKKind =
  | "fill"
  | "newcomer"
  | "drop"
  | "last"
  | "answer"
  | "long"
  | "wrong"
  | "smallest"
  | "frequent"
  | "all"
  | "cost";

export const STREAM = [5, 9, 2, 7, 1, 8];
export const K = 3;
export const LONG = [12, 3, 17, 8, 25, 1, 14, 9, 30, 6, 11, 22, 4, 19, 2, 27];
export const LONG_K = 4;
export const WORDS = "Α Β Α Γ Β Α Δ Γ Α Ε Β Δ".split(" ");
export const WORDS_K = 2;
export const COST_K = 10;

/** the run of the whole stream, cut into the parts the steps show */
const whole = traceTopK(STREAM, K);
const cut = (from: number, to: number): HeapRun => {
  const starts = whole.trace.flatMap((t, i) => (t.line === "tk-loop" ? [i] : []));
  const a = starts[from];
  const b = to < starts.length ? starts[to] : whole.trace.length - 1;
  const trace = whole.trace.slice(a, b);
  return { trace, after: trace[trace.length - 1].state };
};
const frequent = traceFrequent(WORDS, WORDS_K);
export const COUNTS: [string, number][] = [...frequent.counts.entries()];

export const RUNS = {
  fill: cut(0, 3),
  newcomer: cut(3, 4),
  drop: cut(4, 5),
  last: {
    trace: whole.trace.slice(whole.trace.findLastIndex((t) => t.line === "tk-loop")),
    after: whole.after,
  },
  answer: traceAnswer(whole.after),
  long: traceTopK(LONG, LONG_K),
  wrong: traceWrong([9, 5, 2], 7),
  smallest: traceTopK(STREAM, K, "max"),
  frequent,
  all: traceAll(STREAM, K),
} satisfies Record<string, HeapRun>;
type RunName = keyof typeof RUNS;
/** the answer empties the heap: before pressing run, show it full */
const BEFORE: Partial<Record<RunName, HeapState>> = {
  answer: { ...whole.after, result: [], say: undefined, current: undefined },
};

/** k comparisons with sorting everything and a heap of everything, for 100 to 3.000 values */
export const COSTS = topCosts(30, 100, COST_K);
export const BIG = COSTS[COSTS.length - 1];
export const count = (run: HeapRun, name: "compares" | "swaps") =>
  run.trace.at(-1)?.counters?.[name] ?? 0;
/** thousands with a Greek point */
export const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ".");
export const decimal = (x: number) => String(x).replace(".", ",");
const dropped = (run: HeapRun) => run.trace.filter((t) => t.line === "tk-drop").length;
const replaced = (run: HeapRun) => run.trace.filter((t) => t.line === "tk-cmp").length;

export interface TopKCtx {
  kind: TopKKind;
  micro: Trace<HeapState>;
  idle: HeapState;
  counters: Record<string, number>;
  line: string;
  note?: string;
}
export interface TopKStep {
  id: string;
  title: string;
  kind: TopKKind;
  run: RunName;
  line?: string;
  view(ctx: TopKCtx): StepView;
}

const sortDown = (xs: number[]) => [...xs].sort((a, b) => b - a);

export const TOPK_STEPS: TopKStep[] = [
  {
    id: "fill",
    title: "Τα τρία μεγαλύτερα",
    kind: "fill",
    run: "fill",
    view: (c) => ({
      title: "Τα τρία μεγαλύτερα",
      badge: "Πρόβλημα",
      body: [
        `Αριθμοί φτάνουν ένας ένας: ${STREAM.join(", ")}… Θέλουμε κάθε στιγμή τους **${K} μεγαλύτερους** ως τώρα. Η ταξινόμηση κάνει πολύ περισσότερα από όσα χρειάζονται, και μια ροή μπορεί να μην τελειώνει ποτέ.`,
        `Κρατάμε μόνο ${K} αριθμούς, σε έναν **min-heap**. Οι πρώτοι ${K} μπαίνουν χωρίς σύγκριση, και στην κορυφή ανεβαίνει ο μικρότερος: **${c.idle.items[0].value}**.`,
      ],
      what: "Πάτα **Εκτέλεση**: μπροστά είναι η ροή. Πράσινο είναι ό,τι κρατάμε.",
      why: "Min-heap για τα μεγαλύτερα φαίνεται ανάποδο. Στην κορυφή όμως είναι ο **πιο αδύναμος** από τους τρεις, αυτός που κινδυνεύει να φύγει πρώτος.",
      observe:
        "Για να μπει κάποιος στους τρεις μεγαλύτερους, αρκεί να ξεπεράσει τον πιο αδύναμο. Αυτός είναι πάντα στην κορυφή.",
    }),
  },
  {
    id: "newcomer",
    title: "Ένας νέος ξεπερνά τον πιο αδύναμο",
    kind: "newcomer",
    run: "newcomer",
    view: (c) => ({
      title: "Ένας νέος ξεπερνά τον πιο αδύναμο",
      badge: "Αντικατάσταση",
      body: [
        "Έρχεται το 7. Συγκρίνεται **μόνο** με την κορυφή: 7 > 2. Άρα το 7 ανήκει στους τρεις μεγαλύτερους, και το 2 όχι πια.",
        `Το 7 παίρνει τη θέση του 2 στην κορυφή και κατεβαίνει. Νέος πιο αδύναμος: **${c.idle.items[0].value}**.`,
      ],
      what: "Πάτα **Εκτέλεση**: στη ροή το 2 αλλάζει χρώμα. Μπήκε, αλλά βγήκε αργότερα.",
      why: "Αντικατάσταση της κορυφής και ένα sift down: O(log k). Ο heap δεν ξεπερνά ποτέ τα k στοιχεία, όσο μεγάλη κι αν είναι η ροή.",
      observe:
        "Στην Python αυτό είναι ένα `heapreplace`. Με την `PriorityQueue` της Java, `poll` και μετά `add`.",
    }),
  },
  {
    id: "drop",
    title: "Δεν φτάνει",
    kind: "drop",
    run: "drop",
    view: () => ({
      title: "Δεν φτάνει",
      badge: "Σύγκριση",
      body: [
        "Έρχεται το 1. Είναι μικρότερο από την κορυφή, 5, άρα μικρότερο από **όλους** τους τρεις.",
        "Μία σύγκριση και πετιέται. Ο heap δεν αγγίζεται καθόλου.",
      ],
      what: "Πάτα **Εκτέλεση**: το 1 γίνεται γκρι στη ροή.",
      why: "Αυτή είναι η συνηθισμένη περίπτωση. Σε μια μεγάλη ροή, τα περισσότερα στοιχεία δεν ξεπερνούν τον πιο αδύναμο, και κοστίζουν μόνο μία σύγκριση.",
      observe: "Όσο μεγαλώνει η ροή, η κορυφή ανεβαίνει, και όλο λιγότερα στοιχεία την ξεπερνούν.",
    }),
  },
  {
    id: "last",
    title: "Η απάντηση ως τώρα",
    kind: "last",
    run: "last",
    view: (c) => ({
      title: "Η απάντηση ως τώρα",
      badge: "Αποτέλεσμα",
      body: [
        "Έρχεται το 8 και ξεπερνά το 5: το 5 φεύγει, το 8 μπαίνει.",
        `Ο heap κρατά ${sortDown(valuesOf(c.idle.items)).join(", ")}: τους τρεις μεγαλύτερους από όλους όσους φάνηκαν. Αν η ροή σταματήσει τώρα, η απάντηση είναι έτοιμη.`,
      ],
      what: "Πάτα **Εκτέλεση**: η ροή τελειώνει με τρία πράσινα.",
      why: `Η κορυφή, ${c.idle.items[0].value}, είναι ο **${K}ος μεγαλύτερος**. Η ερώτηση «ποιος είναι ο k-οστός μεγαλύτερος;» απαντιέται σε O(1) με peek.`,
      observe: `Έξι αριθμοί, τρεις στη μνήμη. Με ένα δισεκατομμύριο αριθμούς, πάλι τρεις.`,
    }),
  },
  {
    id: "answer",
    title: "Η απάντηση με σειρά",
    kind: "answer",
    run: "answer",
    view: () => ({
      title: "Η απάντηση με σειρά",
      badge: "Αποτέλεσμα",
      body: [
        "Ο heap δεν είναι ταξινομημένος. Αν θέλουμε τους τρεις με σειρά, τους βγάζουμε με pop.",
        `Βγαίνουν από τον πιο αδύναμο προς τον καλύτερο, άρα τους γράφουμε από το τέλος προς την αρχή: **${RUNS.answer.after.result?.join(", ")}**.`,
      ],
      what: "Πάτα **Εκτέλεση**: κάθε pop μπαίνει στην αρχή της απάντησης.",
      why: "k pop, το καθένα O(log k): O(k log k). Μικρό, γιατί το k είναι μικρό.",
      observe: "Ταξινομούνται μόνο τα k, όχι τα n. Όλο το κέρδος είναι εκεί.",
    }),
  },
  {
    id: "long",
    title: "Μια μεγαλύτερη ροή",
    kind: "long",
    run: "long",
    view: (c) => ({
      title: "Μια μεγαλύτερη ροή",
      badge: "Αλγόριθμος",
      body: [
        `${LONG.length} αριθμοί, και θέλουμε τους **${LONG_K}** μεγαλύτερους. Ο heap γεμίζει με τους πρώτους ${LONG_K}, και μετά κάθε νέος συγκρίνεται με την κορυφή.`,
        `Από τους ${LONG.length - LONG_K} που ήρθαν μετά, οι **${dropped(RUNS.long)}** πετάχτηκαν με μία σύγκριση και μόνο ${replaced(RUNS.long)} μπήκαν. Απάντηση: ${sortDown(valuesOf(c.idle.items)).join(", ")}.`,
      ],
      what: "Πάτα **Εκτέλεση**: η ροή γεμίζει γκρι πολύ πιο συχνά απ' ό,τι πράσινο.",
      why: "Αν οι αριθμοί έρχονται σε τυχαία σειρά, ο i-οστός μπαίνει στα k με πιθανότητα k / i. Οι αντικαταστάσεις είναι περίπου k · ln(n / k): ελάχιστες.",
      observe: `Συνολικά ${c.counters.compares} συγκρίσεις για ${LONG.length} αριθμούς. Η ταξινόμηση θα έκανε γύρω στις ${Math.round(LONG.length * Math.log2(LONG.length))}.`,
    }),
  },
  {
    id: "wrong",
    title: "Ο λάθος heap",
    kind: "wrong",
    run: "wrong",
    view: () => ({
      title: "Ο λάθος heap",
      badge: "Παγίδα",
      body: [
        "Για τα μεγαλύτερα, το ένστικτο λέει max-heap. Ας κρατήσουμε τα 9, 5, 2 σε max-heap, και ας έρθει το 7.",
        "Στην κορυφή είναι το 9, το **καλύτερο**. Το 7 < 9 δεν λέει αν το 7 μπαίνει. Για να βρούμε τον πιο αδύναμο, πρέπει να κοιτάξουμε και τους τρεις.",
      ],
      what: "Πάτα **Εκτέλεση**: η αναζήτηση περνά από κάθε κόμβο.",
      why: "Ο heap δίνει γρήγορα **μόνο** την κορυφή. Για την ερώτηση «ποιος φεύγει;» η κορυφή πρέπει να είναι ο πιο αδύναμος, άρα για τα μεγαλύτερα θέλουμε min-heap.",
      observe:
        "Με τον λάθος heap κάθε τιμή κοστίζει O(k) αντί για O(log k), και κάθε απόρριψη k συγκρίσεις αντί για μία.",
    }),
  },
  {
    id: "smallest",
    title: "Τα τρία μικρότερα",
    kind: "smallest",
    run: "smallest",
    view: (c) => ({
      title: "Τα τρία μικρότερα",
      badge: "Παραλλαγή",
      body: [
        "Για τους k **μικρότερους** όλα αντιστρέφονται: max-heap μεγέθους k, με στην κορυφή τον μεγαλύτερο από τους κρατημένους.",
        `Ένας νέος μπαίνει αν είναι **μικρότερος** από την κορυφή. Από την ίδια ροή μένουν ${[...valuesOf(c.idle.items)].sort((a, b) => a - b).join(", ")}.`,
      ],
      what: "Πάτα **Εκτέλεση**: το 8, που πριν έμπαινε, τώρα πετιέται με μία σύγκριση.",
      why: "Ο κανόνας είναι ένας: στην κορυφή βάζεις αυτόν που θα έφευγε πρώτος. Για τα μεγαλύτερα είναι ο μικρότερος, για τα μικρότερα ο μεγαλύτερος.",
      observe:
        "Στη Java: `new PriorityQueue<>(Comparator.reverseOrder())`. Στην Python, βάζεις τις τιμές με αρνητικό πρόσημο.",
    }),
  },
  {
    id: "frequent",
    title: "Οι συχνότερες λέξεις",
    kind: "frequent",
    run: "frequent",
    view: (c) => ({
      title: "Οι συχνότερες λέξεις",
      badge: "Εφαρμογή",
      body: [
        `Ποιες ${WORDS_K} λέξεις εμφανίζονται πιο συχνά στο ${WORDS.join(" ")}; Πρώτα μετράμε με έναν HashMap: ${COUNTS.map(([w, n]) => `${w} ${n}`).join(", ")}.`,
        `Μετά, min-heap μεγέθους ${WORDS_K} με κλειδί το **πλήθος**. Κάθε λέξη μπαίνει, και όταν ο heap ξεπεράσει τα ${WORDS_K}, φεύγει η λιγότερο συχνή. Μένουν οι ${[
          ...c.idle.items,
        ]
          .sort((a, b) => b.value - a.value)
          .map((x) => x.id.slice(1))
          .join(" και ")}.`,
      ],
      what: "Πάτα **Εκτέλεση**: η λέξη είναι στη γωνία κάθε κόμβου, το πλήθος πάνω του.",
      why: `Η μέτρηση κοστίζει O(n). Ο heap κοστίζει O(m log k), με m τις διαφορετικές λέξεις, εδώ ${COUNTS.length}.`,
      observe:
        "Αν το k είναι κοντά στο m, η ταξινόμηση των μετρήσεων είναι το ίδιο καλή. Το κέρδος φαίνεται όταν οι διαφορετικές λέξεις είναι εκατομμύρια και θέλεις τις δέκα πρώτες.",
    }),
  },
  {
    id: "all",
    title: "Όταν τα έχεις όλα",
    kind: "all",
    run: "all",
    view: (c) => ({
      title: "Όταν τα έχεις όλα",
      badge: "Εναλλακτική",
      body: [
        `Αν όλοι οι αριθμοί είναι ήδη σε έναν πίνακα, υπάρχει και άλλος δρόμος: **max-heap από όλους**, με την κατασκευή σε O(n) του προηγούμενου μαθήματος, και μετά ${K} pop.`,
        `Βγαίνουν ${c.idle.result?.join(", ")}, ήδη με σειρά.`,
      ],
      what: "Πάτα **Εκτέλεση**: η κατασκευή είναι ένα βήμα, και μετά κάθε pop βγάζει τον επόμενο μεγαλύτερο.",
      why: "Χρόνος O(n + k log n), αλλά μνήμη O(n): ο heap έχει όλα τα στοιχεία. Ο heap μεγέθους k θέλει O(n log k) χρόνο, αλλά μόνο O(k) μνήμη, και δουλεύει και σε ροή.",
      observe:
        "Για ένα k ανάμεσα σε όλα, χωρίς σειρά, υπάρχει και το quickselect, O(n) κατά μέσο όρο. Έχει δικό του μάθημα στην ταξινόμηση.",
    }),
  },
  {
    id: "cost",
    title: "Λίγη δουλειά ανά τιμή",
    kind: "cost",
    run: "long",
    line: "tk-cmp",
    view: () => ({
      title: "Λίγη δουλειά ανά τιμή",
      badge: "Σύνοψη",
      body: [
        `Οι ${COST_K} μεγαλύτεροι από ${thousands(BIG.n)} τυχαίους αριθμούς. Βήματα ανά αριθμό: ταξινόμηση **${decimal(BIG.sort)}**, heap από όλους και ${COST_K} pop **${decimal(BIG.all)}**, heap μεγέθους ${COST_K} **${decimal(BIG.heap)}**.`,
        "Heap μεγέθους k: O(n log k) χρόνος, O(k) μνήμη. Ταξινόμηση: O(n log n) χρόνος, O(n) μνήμη.",
      ],
      what: "Μία στήλη για κάθε εκατό αριθμούς: η στήλη 30 είναι οι 3.000. Πίσω η ταξινόμηση, στη μέση ο heap από όλους, μπροστά ο heap μεγέθους k.",
      why: "Η ταξινόμηση μεγαλώνει με το log n. Ο heap μεγέθους k πέφτει προς μία σύγκριση ανά αριθμό, γιατί σχεδόν όλοι πετιούνται αμέσως.",
      observe:
        "Τα βήματα είναι συγκρίσεις και μετακινήσεις από πραγματική εκτέλεση, στους ίδιους αριθμούς για τους τρεις τρόπους.",
    }),
  },
];

export function topkCtx(k: number): TopKCtx {
  const { kind, run, line } = TOPK_STEPS[k];
  const { trace, after } = RUNS[run];
  const end = trace[trace.length - 1];
  return {
    kind,
    micro: line ? [] : trace,
    idle: line ? still([], "min") : (BEFORE[run] ?? after),
    counters: end.counters ?? {},
    line: line ?? end.line!,
    note: line ? undefined : end.message,
  };
}
export const prefixOf = (line: string) => line.split("-")[0];

export function topkSearchText(): { title: string; text: string }[] {
  return TOPK_STEPS.map((s, k) => {
    const v = s.view(topkCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}
