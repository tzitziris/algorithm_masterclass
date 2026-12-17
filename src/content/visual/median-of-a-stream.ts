/**
 * Visual story of "Median of a Stream": the problem, a heap on each side,
 * which side a value belongs to, even again, lopsided, passing one across, a
 * longer stream, the two traps (a min-heap for the lower half, no
 * rebalancing), a percentile, and what a sorted array would cost.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  fixLevels,
  fmt,
  medianCosts,
  sizes,
  traceMedian,
  traceNoBalance,
  tracePercentile,
  traceWrongLow,
  type MedianRun,
  type MedianState,
} from "@/lib/algorithms/median-of-a-stream/median";
import type { Trace } from "@/lib/trace/types";

export type MedianKind =
  | "first"
  | "two"
  | "side"
  | "even"
  | "lopsided"
  | "across"
  | "long"
  | "wrong"
  | "nobalance"
  | "percentile"
  | "cost";

export const STREAM = [5, 2, 8, 1, 9, 7];
export const LONG = [12, 3, 17, 8, 25, 1, 14, 9, 30, 6, 11, 22];
export const RISING = [3, 5, 6, 8, 9, 11];
/** response times in ms */
export const TIMES = [120, 45, 300, 80, 95, 60, 210, 70];
export const PCT = 75;

/** the run of the whole stream, cut at every value */
const whole = traceMedian(STREAM);
const cut = (from: number, to: number): MedianRun => {
  const starts = whole.trace.flatMap((t, i) => (t.line === "md-cmp" ? [i] : []));
  const a = starts[from];
  const b = to < starts.length ? starts[to] : whole.trace.length;
  const trace = whole.trace.slice(a, b);
  return { trace, after: trace[trace.length - 1].state };
};
/** the first five values share one size of tree */
const early = fixLevels(cut(0, 5)).trace[0].state.levels;
const sized = (run: MedianRun, levels?: number): MedianRun => {
  const set = (s: MedianState) => ({ ...s, levels });
  return levels === undefined
    ? fixLevels(run)
    : { trace: run.trace.map((t) => ({ ...t, state: set(t.state) })), after: set(run.after) };
};
const lower = whole.after.low.items.map((x) => x.value).sort((a, b) => b - a);
const upper = whole.after.high.items.map((x) => x.value).sort((a, b) => a - b);

export const RUNS = {
  first: sized(cut(0, 1), early),
  two: sized(cut(1, 2), early),
  side: sized(cut(2, 3), early),
  even: sized(cut(3, 4), early),
  lopsided: sized(cut(4, 5), early),
  // the run needs a level more for a moment; the step itself does not
  across: { ...sized(cut(5, 6)), after: { ...cut(5, 6).after, levels: early } },
  long: sized(traceMedian(LONG)),
  wrong: sized(traceWrongLow(lower, upper)),
  nobalance: sized(traceNoBalance(RISING)),
  percentile: sized(tracePercentile(TIMES, PCT)),
} satisfies Record<string, MedianRun>;
type RunName = keyof typeof RUNS;

/** work per value with a sorted array and with two heaps, for 100 to 3.000 values */
export const COSTS = medianCosts(30, 100);
export const BIG = COSTS[COSTS.length - 1];
export const count = (run: MedianRun, name: "compares" | "swaps" | "moves") =>
  run.trace.at(-1)?.counters?.[name] ?? 0;
/** thousands with a Greek point */
export const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ".");
export const decimal = (x: number) => String(x).replace(".", ",");
const tops = (s: MedianState) => [s.low.items[0]?.value, s.high.items[0]?.value];

export interface MedianCtx {
  kind: MedianKind;
  micro: Trace<MedianState>;
  idle: MedianState;
  counters: Record<string, number>;
  line: string;
  note?: string;
}
export interface MedianStep {
  id: string;
  title: string;
  kind: MedianKind;
  run: RunName;
  line?: string;
  view(ctx: MedianCtx): StepView;
}

export const MEDIAN_STEPS: MedianStep[] = [
  {
    id: "first",
    title: "Η μέση μιας ροής",
    kind: "first",
    run: "first",
    view: (c) => ({
      title: "Η μέση μιας ροής",
      badge: "Πρόβλημα",
      body: [
        `Αριθμοί φτάνουν ένας ένας: ${STREAM.join(", ")}… Μετά από κάθε έναν θέλουμε τη **διάμεσο**: την τιμή στη μέση, αν τους βάζαμε σε σειρά. Με άρτιο πλήθος, είναι ο μέσος όρος των δύο μεσαίων.`,
        "Η ταξινόμηση μετά από κάθε άφιξη είναι πολύ αργή. Η διάμεσος όμως εξαρτάται μόνο από τις τιμές γύρω από τη μέση. Χωρίζουμε λοιπόν τις τιμές σε δύο μισά, και κοιτάμε εκεί που συναντιούνται.",
      ],
      what: `Πάτα **Εκτέλεση**: έρχεται το ${STREAM[0]}, πάει στο κάτω μισό, και είναι μόνο του. Διάμεσος: **${fmt(c.idle.median)}**.`,
      why: "Το κάτω μισό είναι **max-heap**: στην κορυφή του είναι το μεγαλύτερο από τα μικρά. Το πάνω μισό είναι **min-heap**: στην κορυφή του είναι το μικρότερο από τα μεγάλα. Αυτές οι δύο κορυφές είναι οι πιο κοντινές στη μέση.",
      observe:
        "Μπροστά είναι η ροή, και από κάτω οι ίδιες τιμές σε σειρά. Ό,τι είναι πράσινο στη σειρά είναι πάντα και πράσινο στο διάγραμμα.",
    }),
  },
  {
    id: "two",
    title: "Ένας heap σε κάθε μεριά",
    kind: "two",
    run: "two",
    view: (c) => ({
      title: "Ένας heap σε κάθε μεριά",
      badge: "Στήσιμο",
      body: [
        `Έρχεται το ${STREAM[1]}. Είναι ≤ ${STREAM[0]}, την κορυφή του κάτω μισού, άρα πάει κάτω. Τώρα όμως το κάτω μισό έχει δύο και το πάνω κανένα: δεν είναι πια μισά.`,
        `Η κορυφή του κάτω μισού, το ${STREAM[0]}, περνά απέναντι. Ένα σε κάθε μεριά, ${tops(c.idle).join(" αριστερά και ")} δεξιά, και η διάμεσος είναι στη μέση τους: **${fmt(c.idle.median)}**.`,
      ],
      what: `Πάτα **Εκτέλεση**: το ${STREAM[0]} αλλάζει μεριά (μωβ).`,
      why: "Περνά η κορυφή, γιατί είναι το μεγαλύτερο του κάτω μισού. Στο πάνω μισό γίνεται το μικρότερο, και η σειρά ανάμεσα στα μισά δεν χαλάει.",
      observe:
        "Δύο κανόνες ισχύουν πάντα: κάθε τιμή αριστερά είναι ≤ κάθε τιμής δεξιά, και τα μεγέθη διαφέρουν το πολύ κατά ένα.",
    }),
  },
  {
    id: "side",
    title: "Σε ποια μεριά ανήκει;",
    kind: "side",
    run: "side",
    view: (c) => ({
      title: "Σε ποια μεριά ανήκει;",
      badge: "Προσθήκη",
      body: [
        `Έρχεται το ${STREAM[2]}. Συγκρίνεται με την κορυφή του κάτω μισού: ${STREAM[2]} > ${tops(c.idle)[0]}, άρα ανήκει στο πάνω μισό, και μπαίνει κάτω από το ${tops(c.idle)[1]}.`,
        `Τώρα το πάνω μισό έχει ένα παραπάνω. Με περιττό πλήθος, η διάμεσος είναι η κορυφή του μεγαλύτερου μισού: **${fmt(c.idle.median)}**.`,
      ],
      what: "Πάτα **Εκτέλεση**: μία σύγκριση αποφασίζει τη μεριά, και μετά γίνεται ένα κανονικό push.",
      why: "Αρκεί μία σύγκριση με μία κορυφή. Αν το x είναι ≤ της κορυφής αριστερά, δεν μπορεί να είναι πάνω από τη μέση. Αλλιώς είναι μεγαλύτερο από όλο το κάτω μισό.",
      observe:
        "Η διάμεσος διαβάζεται από τις κορυφές σε O(1). Δεν χρειάζεται να κοιτάξουμε τίποτε άλλο.",
    }),
  },
  {
    id: "even",
    title: "Πάλι ίσα",
    kind: "even",
    run: "even",
    view: (c) => ({
      title: "Πάλι ίσα",
      badge: "Προσθήκη",
      body: [
        `Έρχεται το ${STREAM[3]}: ${STREAM[3]} ≤ ${tops(c.idle)[0]}, πάει στο κάτω μισό, κάτω από το ${tops(c.idle)[0]}.`,
        `Δύο σε κάθε μεριά. Η διάμεσος είναι ξανά ο μέσος όρος των κορυφών: (${tops(c.idle).join(" + ")}) / 2 = **${fmt(c.idle.median)}**.`,
      ],
      what: "Πάτα **Εκτέλεση** και κοίτα τη σειρά μπροστά: οι δύο πράσινες είναι ακριβώς οι δύο κορυφές.",
      why: "Μέσα σε κάθε μισό η σειρά δεν μας ενδιαφέρει. Ο heap κρατά μόνο ό,τι χρειάζεται: ποια τιμή είναι πιο κοντά στη μέση.",
      observe: `Στο κάτω μισό το ${STREAM[3]} είναι κάτω από το ${tops(c.idle)[0]}, γιατί είναι max-heap: πάνω ο μεγαλύτερος.`,
    }),
  },
  {
    id: "lopsided",
    title: "Στραβώνει",
    kind: "lopsided",
    run: "lopsided",
    view: (c) => {
      const [a, b] = sizes(c.idle);
      return {
        title: "Στραβώνει",
        badge: "Προσθήκη",
        body: [
          `Έρχεται το ${STREAM[4]}: ${STREAM[4]} > ${tops(c.idle)[0]}, πάει στο πάνω μισό. ${b} δεξιά, ${a} αριστερά: διαφέρουν κατά ένα, και η διάμεσος είναι η κορυφή δεξιά, **${fmt(c.idle.median)}**.`,
          `Το ${STREAM[5]} που έρχεται μετά είναι κι αυτό μεγάλο. Θα βρεθούν ${b + 1} δεξιά και ${a} αριστερά: τα μισά δεν θα είναι πια μισά.`,
        ],
        what: "Πάτα **Εκτέλεση**: το δεξί μισό μεγαλώνει, και το αριστερό μένει ίδιο.",
        why: "Τα μεγέθη επιτρέπεται να διαφέρουν κατά ένα, όταν το πλήθος είναι περιττό. Η κορυφή του μεγαλύτερου μισού είναι τότε η μεσαία τιμή.",
        observe:
          "Μια ροή που ανεβαίνει στέλνει σχεδόν όλα δεξιά. Χωρίς διόρθωση, τα μισά θα ξέφευγαν πολύ γρήγορα.",
      };
    },
  },
  {
    id: "across",
    title: "Ένας περνά απέναντι",
    kind: "across",
    run: "across",
    view: (c) => ({
      title: "Ένας περνά απέναντι",
      badge: "Εξισορρόπηση",
      body: [
        `Έρχεται το ${STREAM[5]}: πάει δεξιά και ανεβαίνει πάνω από το 8. Τώρα 4 δεξιά και 2 αριστερά: διαφέρουν κατά δύο.`,
        `Η κορυφή δεξιά, το ${tops(c.idle)[0]}, περνά αριστερά. Ήταν το μικρότερο του πάνω μισού, άρα γίνεται το μεγαλύτερο του κάτω. Τρία και τρία, κορυφές ${tops(c.idle).join(" και ")}, διάμεσος **${fmt(c.idle.median)}**.`,
      ],
      what: "Πάτα **Εκτέλεση**: το 5 φεύγει από δεξιά και ανεβαίνει στην κορυφή αριστερά. Η τρύπα που αφήνει γεμίζει από κάτω.",
      why: "Μία μεταφορά είναι ένα pop και ένα push, O(log n). Κάθε τιμή κοστίζει λοιπόν O(log n), και η διάμεσος διαβάζεται σε O(1).",
      observe: `Για τις ${STREAM.length} τιμές χρειάστηκαν ${count(whole, "moves")} μεταφορές. Οι διάμεσοι ήταν ${whole.after.medians.map(fmt).join(" · ")}.`,
    }),
  },
  {
    id: "long",
    title: "Μια μεγαλύτερη ροή",
    kind: "long",
    run: "long",
    view: (c) => {
      const [a, b] = sizes(c.idle);
      return {
        title: "Μια μεγαλύτερη ροή",
        badge: "Αλγόριθμος",
        body: [
          `${LONG.length} τιμές: ${LONG.join(", ")}. Μετά από κάθε μία, η διάμεσος: ${c.idle.medians.map(fmt).join(" · ")}.`,
          `Χρειάστηκαν ${c.counters.moves} μεταφορές απέναντι. Στο τέλος ${a} αριστερά και ${b} δεξιά, με κορυφές ${tops(c.idle).join(" και ")}.`,
        ],
        what: "Πάτα **Εκτέλεση**: κάθε τιμή βρίσκει τη μεριά της με μία σύγκριση.",
        why: "Κανένα μισό δεν ξεπερνά τις n / 2 + 1 τιμές, άρα κάθε heap έχει ύψος περίπου log₂(n / 2).",
        observe: `Συνολικά ${c.counters.compares} συγκρίσεις και ${c.counters.swaps} ανταλλαγές για ${LONG.length} τιμές.`,
      };
    },
  },
  {
    id: "wrong",
    title: "Ο λάθος heap",
    kind: "wrong",
    run: "wrong",
    view: (c) => ({
      title: "Ο λάθος heap",
      badge: "Παγίδα",
      body: [
        "Το κάτω μισό πρέπει να είναι **max-heap**. Με την προεπιλογή της Java, `new PriorityQueue<>()`, γίνεται min-heap.",
        `Βάζουμε ${lower.join(", ")}: στην κορυφή ανεβαίνει το ${tops(c.idle)[0]}, το πιο **μακρινό** από τη μέση. Η «διάμεσος» βγαίνει ${fmt(c.idle.median)}, ενώ η σωστή είναι ${fmt(c.idle.truth)}.`,
      ],
      what: "Πάτα **Εκτέλεση**: το μικρότερο ανεβαίνει στην κορυφή αριστερά.",
      why: "Ο heap δίνει γρήγορα μόνο την κορυφή του. Από το κάτω μισό θέλουμε το μεγαλύτερο, άρα max-heap: `new PriorityQueue<>(Comparator.reverseOrder())`.",
      observe:
        "Στην Python το heapq κάνει μόνο min-heap: το κάτω μισό κρατά τις τιμές με αρνητικό πρόσημο.",
    }),
  },
  {
    id: "nobalance",
    title: "Χωρίς εξισορρόπηση",
    kind: "nobalance",
    run: "nobalance",
    view: (c) => {
      const [a, b] = sizes(c.idle);
      return {
        title: "Χωρίς εξισορρόπηση",
        badge: "Παγίδα",
        body: [
          `Μια ροή που ανεβαίνει: ${RISING.join(", ")}. Χωρίς τον έλεγχο των μεγεθών, το ${RISING[0]} πάει αριστερά και όλα τα υπόλοιπα δεξιά.`,
          `${a} αριστερά, ${b} δεξιά. Οι κορυφές, ${tops(c.idle).join(" και ")}, δεν είναι η μέση: η «διάμεσος» βγαίνει ${fmt(c.idle.median)}, ενώ η σωστή είναι ${fmt(c.idle.truth)}.`,
        ],
        what: "Πάτα **Εκτέλεση**: το δεξί δέντρο ψηλώνει, το αριστερό μένει με ένα.",
        why: "Η σύγκριση με την κορυφή κρατά τη σειρά ανάμεσα στα μισά. Τα μεγέθη τα κρατά μόνο η εξισορρόπηση. Χρειάζονται και τα δύο.",
        observe: "Στη σειρά μπροστά, πράσινες είναι οι πραγματικές μεσαίες τιμές.",
      };
    },
  },
  {
    id: "percentile",
    title: `Το ${PCT}ό εκατοστημόριο`,
    kind: "percentile",
    run: "percentile",
    view: (c) => {
      const [a, b] = sizes(c.idle);
      return {
        title: `Το ${PCT}ό εκατοστημόριο`,
        badge: "Παραλλαγή",
        body: [
          `Χρόνοι απόκρισης σε ms: ${TIMES.join(", ")}. Θέλουμε το **${PCT}ό εκατοστημόριο**: την τιμή που, μαζί με όσες είναι πιο κάτω, πιάνει το ${PCT}% των τιμών.`,
          `Η ίδια ιδέα με άνισα μέρη: το κάτω μέρος κρατά ⌈${PCT}% · n⌉ τιμές. Με ${TIMES.length} τιμές, ${a} αριστερά και ${b} δεξιά, και η απάντηση είναι η κορυφή αριστερά: **${fmt(c.idle.median)}**.`,
        ],
        what: "Πάτα **Εκτέλεση**: μετά από κάθε τιμή, το κάτω μέρος δίνει ή παίρνει μία κορυφή ώσπου να έχει όσες πρέπει.",
        why: "Η διάμεσος είναι το 50ό εκατοστημόριο. Με τον ίδιο τρόπο παρακολουθούνται το p95 και το p99 των χρόνων απόκρισης.",
        observe: `Μετά από κάθε τιμή: ${c.idle.medians.join(" · ")}. Μία τιμή στα 300 ms αρκεί για να ανεβάσει το εκατοστημόριο όσο οι τιμές είναι λίγες.`,
      };
    },
  },
  {
    id: "cost",
    title: "Γιατί όχι ταξινομημένος πίνακας;",
    kind: "cost",
    run: "long",
    line: "md-move",
    view: () => ({
      title: "Γιατί όχι ταξινομημένος πίνακας;",
      badge: "Σύνοψη",
      body: [
        `Από 100 ως ${thousands(BIG.n)} τυχαίες τιμές. Βήματα ανά τιμή: ταξινομημένος πίνακας **${decimal(BIG.sorted)}**, δύο heaps **${decimal(BIG.heaps)}**.`,
        "Σε έναν ταξινομημένο πίνακα η διάμεσος είναι στη μέση, αλλά κάθε προσθήκη μετακινεί κατά μέσο όρο τις μισές τιμές: O(n). Οι δύο heaps κάνουν O(log n) ανά τιμή.",
      ],
      what: "Μία στήλη για κάθε εκατό τιμές: η στήλη 30 είναι οι 3.000. Πίσω ο ταξινομημένος πίνακας, μπροστά οι δύο heaps, σχεδόν στο πάτωμα.",
      why: "Για n τιμές συνολικά, ο πίνακας κάνει O(n²) δουλειά και οι heaps O(n log n).",
      observe:
        "Τα βήματα είναι συγκρίσεις και μετακινήσεις από πραγματική εκτέλεση, στις ίδιες τιμές και για τους δύο τρόπους.",
    }),
  },
];

const EMPTY: MedianState = {
  ...RUNS.first.trace[0].state,
  low: { ...RUNS.first.trace[0].state.low, items: [] },
  high: { ...RUNS.first.trace[0].state.high, items: [] },
  at: undefined,
  medians: [],
  say: undefined,
};

export function medianCtx(k: number): MedianCtx {
  const { kind, run, line } = MEDIAN_STEPS[k];
  const { trace, after } = RUNS[run];
  const end = trace[trace.length - 1];
  return {
    kind,
    micro: line ? [] : trace,
    idle: line ? EMPTY : after,
    counters: end.counters ?? {},
    line: line ?? end.line!,
    note: line ? undefined : end.message,
  };
}
export const prefixOf = (line: string) => line.split("-")[0];

export function medianSearchText(): { title: string; text: string }[] {
  return MEDIAN_STEPS.map((s, k) => {
    const v = s.view(medianCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}
