/**
 * Visual story of "Monotonic Stack": the next greater element of every value
 * in 6, 4, 2, 5, 3, 9, 7. First by scanning, then in one pass with a stack
 * (steps 3–7 are slices of that single run), then days until a warmer day.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  countComparisons,
  nearest,
  traceNextGreater,
  traceScan,
  type MSRun,
  type MSState,
} from "@/lib/algorithms/monotonic-stack/monotonic";
import type { Trace } from "@/lib/trace/types";

export type MSKind =
  "intro" | "scan" | "wait" | "order" | "pop" | "clear" | "left" | "cost" | "days" | "recap";

export const VALUES = [6, 4, 2, 5, 3, 9, 7];
export const TEMPS = [24, 21, 19, 23, 22, 27];
/** the temperature columns start here, so that the differences show */
export const TEMP_BASE = 15;
export const RUNS = {
  main: traceNextGreater(VALUES),
  scan: traceScan(VALUES),
  days: traceNextGreater(TEMPS, "days"),
};

/** Trace index of the first step (line) of element i. */
const at = (run: MSRun, i: number, line: string) =>
  run.trace.findIndex((t) => t.state.i === i && t.line === line);
const pushOf = (i: number) => at(RUNS.main, i, "ng-push");
const LAST = RUNS.main.trace.length - 1;

/** comparisons on a falling sequence, the worst case of the scan */
export const COSTS = [7, 100, 1000].map((n) => ({
  n,
  ...countComparisons(Array.from({ length: n }, (_, k) => n - k)),
}));
export const MAIN_COUNTS = RUNS.main.trace[LAST].counters!;
export const SCAN_CMP = RUNS.scan.trace.at(-1)!.counters!.cmp;

/** the four variants on the same values, for the recap */
export const VARIANTS = (
  [
    ["επόμενο μεγαλύτερο", "next", "greater", "φθίνουσα"],
    ["επόμενο μικρότερο", "next", "smaller", "αύξουσα"],
    ["προηγούμενο μεγαλύτερο", "prev", "greater", "φθίνουσα"],
    ["προηγούμενο μικρότερο", "prev", "smaller", "αύξουσα"],
  ] as const
).map(([name, dir, cmp, order]) => ({
  name,
  order,
  values: nearest(VALUES, dir, cmp).map((j) => (j === null ? "—" : String(VALUES[j]))),
}));

export interface MSCtx {
  kind: MSKind;
  run: MSRun;
  base: number;
  days: boolean;
  idle: MSState;
  micro: Trace<MSState>;
  counters: Record<string, number>;
  line: string;
  note?: string;
}

export interface MSStep {
  id: string;
  title: string;
  kind: MSKind;
  run: keyof typeof RUNS;
  from?: number;
  to?: number;
  view(ctx: MSCtx): StepView;
}

export const MS_STEPS: MSStep[] = [
  {
    id: "problem",
    title: "Ο επόμενος μεγαλύτερος",
    kind: "intro",
    run: "main",
    view: () => ({
      title: "Ο επόμενος μεγαλύτερος",
      badge: "Πρόβλημα",
      body: [
        `Για κάθε αριθμό στο ${VALUES.join(", ")}, βρες τον **πρώτο μεγαλύτερο που έρχεται μετά**. Για το 4 είναι το 5. Για το 6 είναι το 9. Για το 9 δεν υπάρχει.`,
        "Σκέψου τις στήλες σαν κτίρια: στέκεσαι στην ταράτσα και κοιτάς ευθεία δεξιά. Το πρώτο κτίριο που σου κόβει τη θέα είναι η απάντηση.",
      ],
      what: "Μπροστά, μια στήλη για κάθε τιμή, με ύψος ανάλογο της τιμής, και η γραμμή των απαντήσεων, ακόμη κενή. Πίσω, μια στοίβα που θα χρειαστούμε σε λίγο.",
      why: "Πολλά προβλήματα κρύβουν αυτή την ερώτηση: πότε θα ξαναζεστάνει, πόσες μέρες κρατά ένα υψηλό μιας τιμής, πόσο απλώνεται ένα ορθογώνιο σε ιστόγραμμα.",
      observe: "Ο επόμενος μεγαλύτερος δεν είναι ο μέγιστος. Για το 2 είναι το 5, όχι το 9.",
    }),
  },
  {
    id: "scan",
    title: "Ο απλός τρόπος",
    kind: "scan",
    run: "scan",
    view: () => ({
      title: "Ο απλός τρόπος",
      badge: "O(n²)",
      body: [
        "Για κάθε στοιχείο, κοίτα προς τα δεξιά μέχρι να βρεις μεγαλύτερο. Σωστό, αλλά ξανακοιτάς τα ίδια στοιχεία πολλές φορές.",
        `Εδώ έγιναν ${SCAN_CMP} συγκρίσεις. Σε φθίνουσα σειρά 1.000 στοιχείων θα ήταν ${COSTS[2].scan.toLocaleString("el-GR")}.`,
      ],
      what: "Πάτα **Εκτέλεση**: η κίτρινη στήλη ψάχνει, η πορτοκαλί είναι αυτή με την οποία συγκρίνεται.",
      why: "Το 6 σύγκρινε τον εαυτό του με τα 4, 2, 5, 3. Μετά το 4 ξανακοίταξε το 2. Ό,τι έμαθε το ένα, δεν το χρησιμοποίησε το άλλο.",
      observe:
        "Όσο το 6 ψάχνει, θα μπορούσαν να ψάχνουν μαζί του και όλα τα επόμενα. Αυτό θα κάνει η στοίβα.",
    }),
  },
  {
    id: "wait",
    title: "Περίμενε στη στοίβα",
    kind: "wait",
    run: "main",
    from: 0,
    to: pushOf(0),
    view: () => ({
      title: "Περίμενε στη στοίβα",
      badge: "Ιδέα",
      body: [
        "Αντί κάθε στοιχείο να ψάχνει την απάντησή του, **περιμένει** να έρθει. Στη στοίβα κρατάμε όσους δεν έχουν ακόμη απάντηση.",
        "Το 6 είναι πρώτο. Δεν έχει δει τίποτα μεγαλύτερο, άρα περιμένει.",
      ],
      what: "Πάτα **Εκτέλεση**: η στήλη 6 γίνεται μπλε (περιμένει) και ένα μπλοκ με την τιμή και τη θέση της μπαίνει στη στοίβα. Το πλάτος του είναι ανάλογο της τιμής.",
      why: "Αλλάζει η ερώτηση. Όχι «ποια είναι η απάντηση για το 6;», αλλά «για ποιους είναι απάντηση αυτός που μόλις ήρθε;».",
      observe:
        "Στη στοίβα μπαίνει η **θέση**, όχι η τιμή. Από τη θέση βρίσκεις την τιμή, και ξέρεις και πού να γράψεις την απάντηση.",
    }),
  },
  {
    id: "order",
    title: "Πάντα σε σειρά",
    kind: "order",
    run: "main",
    from: pushOf(0),
    to: pushOf(2),
    view: () => ({
      title: "Πάντα σε σειρά",
      badge: "Αναλλοίωτη",
      body: [
        "Το 4 είναι μικρότερο από το 6: δεν απαντά σε κανέναν, κάθεται από πάνω. Το ίδιο και το 2.",
        "Κοίτα το σχήμα: κάθε μπλοκ είναι στενότερο από αυτό που έχει από κάτω. Αυτό σημαίνει **μονότονη**: οι τιμές πέφτουν από τον πάτο προς την κορυφή.",
      ],
      what: "Πάτα **Εκτέλεση**: σε κάθε άφιξη γίνεται μία σύγκριση, με την κορυφή. Η πυραμίδα ψηλώνει.",
      why: "Αν η κορυφή δεν είναι μικρότερη από το νέο στοιχείο, ούτε οι από κάτω είναι: είναι ακόμη μεγαλύτεροι. Μία σύγκριση αρκεί για να τους αποκλείσει όλους.",
      observe:
        "Ο μικρότερος από όσους περιμένουν είναι πάντα στην κορυφή. Θα είναι και ο πρώτος που θα πάρει απάντηση.",
    }),
  },
  {
    id: "pop",
    title: "Φτάνει ένας μεγαλύτερος",
    kind: "pop",
    run: "main",
    from: pushOf(2),
    to: pushOf(3),
    view: () => ({
      title: "Φτάνει ένας μεγαλύτερος",
      badge: "pop",
      body: [
        "Το 5 είναι μεγαλύτερο από την κορυφή, το 2. Άρα το 5 είναι αυτό που περίμενε το 2: pop, με την απάντησή του. Το ίδιο και για το 4.",
        "Μετά η κορυφή είναι το 6. Δεν είναι μικρότερο από το 5, άρα σταματάμε, και το 5 κάθεται από πάνω του.",
      ],
      what: "Πάτα **Εκτέλεση**: από κάθε στήλη που απαντήθηκε φεύγει ένα βέλος, στο ύψος της, μέχρι το 5. Είναι η ευθεία της θέας.",
      why: "Αν υπήρχε κάτι μεγαλύτερο από το 4 ανάμεσα στο 4 και στο 5, θα το είχε ήδη βγάλει από τη στοίβα. Αφού το 4 είναι ακόμη εκεί, το 5 είναι το **πρώτο** μεγαλύτερο.",
      observe: "Μία άφιξη έδωσε δύο απαντήσεις, και η στοίβα έμεινε μονότονη: 6, 5.",
    }),
  },
  {
    id: "clear",
    title: "Ένας για όλους",
    kind: "clear",
    run: "main",
    from: pushOf(3),
    to: pushOf(5),
    view: () => ({
      title: "Ένας για όλους",
      badge: "pop",
      body: [
        "Το 3 είναι μικρότερο από το 5, άρα περιμένει. Μετά έρχεται το **9**, μεγαλύτερο από όλους: βγάζει το 3, το 5 και το 6.",
        "Το 6 περίμενε από την αρχή, πέντε αφίξεις. Δεν κόστισε τίποτα όσο περίμενε.",
      ],
      what: "Πάτα **Εκτέλεση**: τρία βέλη καταλήγουν στο 9, το καθένα στο ύψος της δικής του στήλης. Το βέλος του 6 περνά πάνω από όλα τα ενδιάμεσα.",
      why: "Οι απαντήσεις δίνονται με τη σειρά της στοίβας: 3, 5, 6. Από τον μικρότερο προς τον μεγαλύτερο, από τον πιο πρόσφατο προς τον παλιότερο.",
      observe: "Κανένα βέλος δεν περνά μέσα από στήλη: ό,τι υπάρχει ανάμεσα είναι χαμηλότερο.",
    }),
  },
  {
    id: "left",
    title: "Όποιος μείνει",
    kind: "left",
    run: "main",
    from: pushOf(5),
    to: LAST,
    view: () => ({
      title: "Όποιος μείνει",
      badge: "Τέλος",
      body: [
        "Το 7 είναι μικρότερο από το 9, άρα περιμένει. Και εκεί τελειώνουν τα στοιχεία.",
        "Όποιος είναι ακόμη στη στοίβα δεν συνάντησε ποτέ μεγαλύτερο: για το 9 και το 7 η απάντηση είναι «κανένας» (−1 στον κώδικα).",
      ],
      what: "Οι δύο μωβ στήλες δεν έχουν βέλος: από εκεί η θέα δεξιά είναι ανοιχτή.",
      why: "Δεν χρειάζεται ειδικός έλεγχος στο τέλος. Ο πίνακας των απαντήσεων είναι γεμάτος με −1 από την αρχή, και όσοι μείνουν απλώς δεν τον αλλάζουν.",
      observe:
        "Το μέγιστο στοιχείο μένει πάντα στη στοίβα, και μετά από αυτό μένουν όσοι είναι μέγιστοι μέχρι το τέλος.",
    }),
  },
  {
    id: "cost",
    title: "Γιατί είναι O(n)",
    kind: "cost",
    run: "main",
    view: () => ({
      title: "Γιατί είναι O(n)",
      badge: "Ανάλυση",
      body: [
        "Υπάρχει ένα while μέσα σε ένα for, και θυμίζει O(n²). Όμως κάθε στοιχείο μπαίνει στη στοίβα **μία** φορά και βγαίνει **το πολύ μία**.",
        `Εδώ: ${MAIN_COUNTS.push} push, ${MAIN_COUNTS.pop} pop, ${MAIN_COUNTS.cmp} συγκρίσεις για ${VALUES.length} στοιχεία.`,
      ],
      what: "Στο πάνελ, οι συγκρίσεις των δύο τρόπων σε φθίνουσα σειρά, τη χειρότερη περίπτωση για την απλή σάρωση. Οι αριθμοί είναι από πραγματική εκτέλεση.",
      why: "Κάθε σύγκριση ή βγάζει κάποιον (το πολύ n φορές συνολικά) ή σταματά το while (το πολύ μία φορά ανά στοιχείο). Άρα λιγότερες από 2n.",
      observe:
        "Μία άφιξη μπορεί να κοστίσει πολλά pop, όπως το 9. Τα πλήρωσαν όμως οι προηγούμενες push: είναι η ίδια λογική με τον επιμερισμό στους Dynamic Arrays.",
      callout: {
        title: "Κόστος",
        text: "O(n) χρόνος, O(n) μνήμη στη χειρότερη περίπτωση (φθίνουσα σειρά: όλοι περιμένουν).",
      },
    }),
  },
  {
    id: "days",
    title: "Σε πόσες μέρες θα ζεστάνει;",
    kind: "days",
    run: "days",
    view: () => ({
      title: "Σε πόσες μέρες θα ζεστάνει;",
      badge: "Παράδειγμα",
      body: [
        `Θερμοκρασίες: ${TEMPS.join(", ")}. Για κάθε μέρα, πόσες μέρες πρέπει να περιμένεις για μια **πιο ζεστή**;`,
        "Ο αλγόριθμος είναι ίδιος. Αλλάζει μόνο τι γράφεις στο pop: όχι την τιμή, αλλά την απόσταση i − j. Γι' αυτό η στοίβα κρατά θέσεις.",
      ],
      what: `Πάτα **Εκτέλεση**. Στη γραμμή των απαντήσεων γράφεται ο αριθμός των ημερών. (Οι στήλες ξεκινούν από τους ${TEMP_BASE}°, για να φαίνονται οι διαφορές.)`,
      why: "Η πρώτη μέρα, με 24°, περίμενε πέντε μέρες μέχρι τους 27°. Το μήκος του βέλους είναι ακριβώς η απάντηση.",
      observe: "Η τελευταία μέρα παίρνει 0: μετά από αυτήν δεν υπάρχουν στοιχεία.",
    }),
  },
  {
    id: "recap",
    title: "Τέσσερις παραλλαγές",
    kind: "recap",
    run: "main",
    view: () => ({
      title: "Τέσσερις παραλλαγές",
      badge: "Σύνοψη",
      body: [
        "Άλλαξε τη φορά της σύγκρισης και η στοίβα γίνεται αύξουσα: βρίσκεις τον επόμενο **μικρότερο**.",
        "Για τον **προηγούμενο** δεν χρειάζεται δεύτερο πέρασμα: τη στιγμή του push, αυτός που είναι από κάτω σου στη στοίβα είναι ο προηγούμενος μεγαλύτερος (ή ίσος).",
      ],
      what: "Στο πάνελ, οι τέσσερις παραλλαγές πάνω στις ίδιες τιμές, με τη μονοτονία της στοίβας που τις λύνει.",
      why: "Όλες απαντούν στην ίδια ερώτηση: ποιος είναι ο πιο κοντινός που με ξεπερνά, προς τη μία ή την άλλη πλευρά;",
      observe:
        "Με ίσες τιμές, αποφάσισε αν θέλεις αυστηρά μεγαλύτερο (<) ή μεγαλύτερο ή ίσο (<=). Είναι η πιο συχνή πηγή λαθών.",
      callout: {
        title: "Στις συνεντεύξεις",
        text: "Άκου για «επόμενο/προηγούμενο μεγαλύτερο ή μικρότερο», «πόσο απλώνεται», «ποιος με κρύβει». Daily Temperatures, Stock Span, Largest Rectangle in Histogram, Trapping Rain Water.",
      },
    }),
  },
];

/** Execution context of step `k`. */
export function msCtx(k: number): MSCtx {
  const def = MS_STEPS[k];
  const run = RUNS[def.run];
  const shared = {
    kind: def.kind,
    run,
    base: def.run === "days" ? TEMP_BASE : 0,
    days: def.run === "days",
  };
  if (def.kind === "intro")
    return { ...shared, idle: run.before, micro: [], counters: {}, line: "ng-begin" };
  if (def.kind === "cost" || def.kind === "recap")
    return {
      ...shared,
      idle: run.after,
      micro: [],
      counters: def.kind === "cost" ? MAIN_COUNTS : {},
      line: def.kind === "cost" ? "ng-while" : "ng-begin",
    };
  const micro = run.trace.slice(def.from ?? 0, (def.to ?? run.trace.length - 1) + 1);
  const end = micro[micro.length - 1];
  return {
    ...shared,
    // the scan's last recorded frame still points at the last element
    idle: def.kind === "scan" ? run.after : end.state,
    micro,
    counters: end.counters ?? {},
    line: end.line!,
    note: end.message,
  };
}

/** prefix of a full code label (ng-pop → ng) */
export const prefixOf = (line: string) => line.split("-")[0];

export function monotonicStackSearchText(): { title: string; text: string }[] {
  return MS_STEPS.map((s, k) => {
    const v = s.view(msCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}
