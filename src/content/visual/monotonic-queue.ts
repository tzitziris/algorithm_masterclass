/**
 * Visual story of "Monotonic Queue": the maximum of every window of 3 in
 * 4, 2, 7, 3, 1, 2, 6. Steps 3–7 are slices of one run with a deque: candidates
 * wait, a larger newcomer clears them from the back, and at index 5 the maximum
 * itself leaves from the front because the window has moved past it.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  countWindowComparisons,
  traceWindow,
  traceWindowScan,
  type MQRun,
  type MQState,
} from "@/lib/algorithms/monotonic-queue/window";
import type { Trace } from "@/lib/trace/types";

export type MQKind =
  "intro" | "scan" | "wait" | "beat" | "slide" | "expire" | "end" | "cost" | "min" | "recap";

export const VALUES = [4, 2, 7, 3, 1, 2, 6];
export const K = 3;
export const RUNS = {
  main: traceWindow(VALUES, K),
  scan: traceWindowScan(VALUES, K),
  min: traceWindow(VALUES, K, "min"),
};

/** trace index of the last step that belongs to element i */
const endOf = (i: number) => RUNS.main.trace.findLastIndex((t) => t.state.i === i);
const LAST = RUNS.main.trace.length - 1;
export const MAIN_COUNTS = RUNS.main.trace[LAST].counters!;
export const SCAN_CMP = RUNS.scan.trace.at(-1)!.counters!.cmp;

/** fixed pseudo-random sequence of 1,000 values for the cost table */
const SAMPLE = (() => {
  let s = 27;
  return Array.from({ length: 1000 }, () => (s = (s * 16807) % 2147483647) % 1000);
})();
export const COSTS = [3, 10, 100, 500].map((k) => ({ k, ...countWindowComparisons(SAMPLE, k) }));

export interface MQCtx {
  kind: MQKind;
  run: MQRun;
  idle: MQState;
  micro: Trace<MQState>;
  counters: Record<string, number>;
  line: string;
  note?: string;
}

export interface MQStep {
  id: string;
  title: string;
  kind: MQKind;
  run: keyof typeof RUNS;
  from?: number;
  to?: number;
  view(ctx: MQCtx): StepView;
}

const maxima = RUNS.main.after.out.map((j) => VALUES[j]);

export const MQ_STEPS: MQStep[] = [
  {
    id: "problem",
    title: "Το μέγιστο κάθε παραθύρου",
    kind: "intro",
    run: "main",
    view: () => ({
      title: "Το μέγιστο κάθε παραθύρου",
      badge: "Πρόβλημα",
      body: [
        `Ένα παράθυρο ${K} στοιχείων κυλά πάνω στο ${VALUES.join(", ")}, ένα βήμα τη φορά. Σε κάθε θέση, ποιο είναι το **μέγιστο** μέσα του;`,
        "Στο Sliding Window κρατούσες άθροισμα: πρόσθετες το νέο, αφαιρούσες το παλιό. Με το μέγιστο αυτό δεν γίνεται. Αν φύγει το μέγιστο, ποιο ήταν το δεύτερο;",
      ],
      what: "Στη μέση οι τιμές ως στήλες. Μπροστά, μια θέση απάντησης για κάθε παράθυρο, κάτω από το τελευταίο του στοιχείο. Πίσω, το deque με τους υποψηφίους, ακόμη άδειο.",
      why: "Το άθροισμα «ξεχνά» ένα στοιχείο με μια αφαίρεση. Το μέγιστο δεν έχει αντίστροφη πράξη, άρα πρέπει να θυμάσαι κάτι παραπάνω.",
      observe: `Για ${VALUES.length} στοιχεία και παράθυρο ${K} υπάρχουν ${VALUES.length - K + 1} παράθυρα: n − k + 1.`,
    }),
  },
  {
    id: "scan",
    title: "Ο απλός τρόπος",
    kind: "scan",
    run: "scan",
    view: () => ({
      title: "Ο απλός τρόπος",
      badge: "O(n · k)",
      body: [
        "Σε κάθε παράθυρο, κοίτα όλα τα στοιχεία του από την αρχή. Με μικρό k είναι μια χαρά.",
        `Εδώ έγιναν ${SCAN_CMP} συγκρίσεις. Με 1.000 στοιχεία και k = 500 θα ήταν ${COSTS[3].scan.toLocaleString("el-GR")}.`,
      ],
      what: "Πάτα **Εκτέλεση**: το πλαίσιο κυλά, και μέσα του η σύγκριση ξαναρχίζει κάθε φορά.",
      why: "Δύο διαδοχικά παράθυρα έχουν k − 1 κοινά στοιχεία. Η σάρωση τα ξανακοιτά σαν να μην τα έχει ξαναδεί.",
      observe: "Το 7 συγκρίθηκε σε τρία διαφορετικά παράθυρα, ενώ ήταν το μέγιστο και στα τρία.",
    }),
  },
  {
    id: "wait",
    title: "Κράτα τους υποψηφίους",
    kind: "wait",
    run: "main",
    from: 0,
    to: endOf(1),
    view: () => ({
      title: "Κράτα τους υποψηφίους",
      badge: "Ιδέα",
      body: [
        "Έρχεται το 4: υποψήφιο. Έρχεται το 2: είναι μικρότερο, αλλά **νεότερο**. Θα μείνει στο παράθυρο περισσότερο από το 4, άρα μπορεί να γίνει μέγιστο όταν το 4 φύγει.",
        "Κρατάμε και τα δύο, με τη σειρά που ήρθαν.",
      ],
      what: "Πάτα **Εκτέλεση**: κάθε υποψήφιος εμφανίζεται στο deque, πίσω, στην ίδια στήλη με τη στήλη του.",
      why: "Υποψήφιος είναι όποιος μπορεί ακόμη να κερδίσει σε κάποιο τωρινό ή μελλοντικό παράθυρο. Όποιος δεν μπορεί, δεν χρειάζεται να τον θυμάσαι.",
      observe:
        "Στο deque μπαίνουν **θέσεις**. Χωρίς τη θέση δεν θα ξέραμε πότε ένας υποψήφιος βγαίνει από το παράθυρο.",
    }),
  },
  {
    id: "beat",
    title: "Μεγαλύτερος και νεότερος",
    kind: "beat",
    run: "main",
    from: endOf(1),
    to: endOf(2),
    view: () => ({
      title: "Μεγαλύτερος και νεότερος",
      badge: "Έξοδος από πίσω",
      body: [
        "Έρχεται το 7. Είναι μεγαλύτερο από το 2 και από το 4, και θα μείνει στο παράθυρο **περισσότερο** από αυτά. Κανένα από τα δύο δεν μπορεί να ξαναγίνει μέγιστο.",
        "Βγαίνουν και τα δύο από πίσω, και μένει μόνο το 7. Το παράθυρο γέμισε: πρώτη απάντηση, 7.",
      ],
      what: "Πάτα **Εκτέλεση**: το 7 συγκρίνεται με τον τελευταίο υποψήφιο, τον βγάζει, και συνεχίζει με τον προηγούμενο.",
      why: "Είναι ακριβώς η μονότονη στοίβα του προηγούμενου μαθήματος, στην πίσω άκρη του deque: το νέο στοιχείο βγάζει όσους κάνει άχρηστους.",
      observe:
        "Ό,τι μένει στο deque πηγαίνει πάντα από το μεγαλύτερο στο μικρότερο. Άρα το μέγιστο είναι **μπροστά**, χωρίς ψάξιμο.",
    }),
  },
  {
    id: "slide",
    title: "Το παράθυρο κυλά",
    kind: "slide",
    run: "main",
    from: endOf(2),
    to: endOf(4),
    view: () => ({
      title: "Το παράθυρο κυλά",
      badge: "Κύλιση",
      body: [
        "Έρχονται το 3 και μετά το 1. Δεν βγάζουν κανέναν, και μπαίνουν στη σειρά πίσω από το 7.",
        "Σε κάθε βήμα η απάντηση διαβάζεται από μπροστά: 7, και ξανά 7.",
      ],
      what: "Πάτα **Εκτέλεση**: το πλαίσιο μετακινείται ένα βήμα, και στο deque σχηματίζεται μια σκάλα που κατεβαίνει: 7, 3, 1.",
      why: "Το 3 και το 1 δεν είναι μέγιστα τώρα, είναι όμως έτοιμα να πάρουν τη θέση όταν φύγει το 7.",
      observe:
        "Το 4 και το 2 είναι ξεθωριασμένα. Βρίσκονταν μέσα στο παράθυρο για λίγο ακόμη, αλλά δεν τα ξανακοίταξε κανείς.",
    }),
  },
  {
    id: "expire",
    title: "Φεύγει το μέγιστο",
    kind: "expire",
    run: "main",
    from: endOf(4),
    to: endOf(5),
    view: () => ({
      title: "Φεύγει το μέγιστο",
      badge: "Έξοδος από μπροστά",
      body: [
        "Το παράθυρο πάει στις θέσεις 3 έως 5, και το 7 είναι στη θέση 2. Κανείς δεν το νίκησε: απλώς **έληξε**. Βγαίνει από μπροστά.",
        "Ο επόμενος υποψήφιος, το 3, είναι ήδη έτοιμος. Το νέο μέγιστο δεν χρειάζεται αναζήτηση.",
      ],
      what: "Πάτα **Εκτέλεση**: πρώτα φεύγει το 7 από μπροστά, μετά το νέο 2 βγάζει το 1 από πίσω, και η απάντηση πέφτει από 7 σε 3.",
      why: "Γι' αυτό χρειάζεται deque και όχι στοίβα: οι υποψήφιοι φεύγουν από δύο άκρες, για δύο διαφορετικούς λόγους. Μπροστά η ηλικία, πίσω η αξία.",
      observe:
        "Σε κάθε βήμα λήγει το πολύ ένας, γιατί το παράθυρο προχωρά κατά ένα. Αρκεί ένα if, όχι while.",
      callout: {
        title: "Το σημείο που ξεχνιέται",
        text: "Χωρίς τον έλεγχο λήξης, το 7 θα έμενε μέγιστο για πάντα, και όλες οι επόμενες απαντήσεις θα ήταν λάθος.",
      },
    }),
  },
  {
    id: "end",
    title: "Και μέχρι το τέλος",
    kind: "end",
    run: "main",
    from: endOf(5),
    to: LAST,
    view: () => ({
      title: "Και μέχρι το τέλος",
      badge: "Αποτέλεσμα",
      body: [
        "Το 6 είναι το τελευταίο. Το 3 λήγει από μπροστά, το 2 νικιέται από πίσω, και το 6 μένει μόνο του.",
        `Τα μέγιστα: **${maxima.join(", ")}**.`,
      ],
      what: "Πάτα **Εκτέλεση**: στο ίδιο βήμα φεύγουν δύο υποψήφιοι, ένας από κάθε άκρη.",
      why: "Και οι δύο έξοδοι αφήνουν το deque φθίνον και μέσα στο παράθυρο. Αυτή είναι η αναλλοίωτη που κάνει τον πρώτο να είναι πάντα το μέγιστο.",
      observe:
        "Στο τέλος το deque δεν είναι άδειο, και δεν πειράζει: οι απαντήσεις γράφτηκαν στην πορεία.",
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
        "Κάθε θέση μπαίνει στο deque μία φορά και βγαίνει το πολύ μία, από όποια άκρη κι αν βγει. Άρα O(n) συνολικά, **όσο μεγάλο κι αν είναι το k**.",
        `Εδώ: ${MAIN_COUNTS.push} εισαγωγές, ${MAIN_COUNTS.pop} εξαγωγές, ${MAIN_COUNTS.cmp} συγκρίσεις.`,
      ],
      what: "Στο πάνελ, πραγματικές συγκρίσεις για 1.000 τυχαίες τιμές. Η σάρωση ακριβαίνει με το k. Το deque σχεδόν δεν το καταλαβαίνει.",
      why: "Το παράθυρο αλλάζει μόνο το πότε λήγει κάποιος. Δεν αλλάζει το πόσες φορές μπορεί να μπει ή να βγει.",
      observe: `Στο μικρό μας παράδειγμα τα δύο είναι κοντά (${SCAN_CMP} και ${MAIN_COUNTS.cmp}). Το κέρδος φαίνεται όταν μεγαλώνει το k.`,
      callout: {
        title: "Κόστος",
        text: "O(n) χρόνος, O(k) μνήμη: στο deque χωρούν το πολύ όσοι χωρούν στο παράθυρο.",
      },
    }),
  },
  {
    id: "min",
    title: "Ελάχιστο αντί για μέγιστο",
    kind: "min",
    run: "min",
    view: () => ({
      title: "Ελάχιστο αντί για μέγιστο",
      badge: "Παραλλαγή",
      body: [
        "Για το ελάχιστο κάθε παραθύρου, γυρίζεις μόνο τη σύγκριση: το νέο στοιχείο βγάζει όσους είναι **μεγαλύτεροι ή ίσοι**.",
        "Το deque γίνεται αύξον, και μπροστά είναι το μικρότερο. Ο έλεγχος λήξης δεν αλλάζει.",
      ],
      what: "Πάτα **Εκτέλεση**: στις ίδιες τιμές, η σκάλα στο deque τώρα ανεβαίνει.",
      why: "Η λογική είναι ίδια: μικρότερος και νεότερος κάνει άχρηστους τους μεγαλύτερους και παλιότερους.",
      observe:
        "Με δύο deques, ένα για μέγιστο και ένα για ελάχιστο, ξέρεις σε κάθε στιγμή το εύρος τιμών του παραθύρου.",
    }),
  },
  {
    id: "recap",
    title: "Ποιον τρόπο να διαλέξεις",
    kind: "recap",
    run: "main",
    view: () => ({
      title: "Ποιον τρόπο να διαλέξεις",
      badge: "Σύνοψη",
      body: [
        "Το deque συνδυάζει όλη την ενότητα: στην πίσω άκρη λειτουργεί σαν μονότονη **στοίβα**, στην μπροστινή σαν **ουρά**.",
        "Η εναλλακτική με heap δουλεύει σε O(n log n): αφήνεις τα ληγμένα μέσα και τα πετάς όταν φτάσουν στην κορυφή.",
      ],
      what: "Στο πάνελ, οι τρεις τρόποι με το κόστος τους.",
      why: "Η μονότονη ουρά ταιριάζει όταν και τα δύο άκρα του παραθύρου κινούνται μόνο προς τα εμπρός.",
      observe:
        "Το παράθυρο δεν χρειάζεται να έχει σταθερό μέγεθος. Αρκεί το αριστερό άκρο να μη γυρίζει ποτέ πίσω.",
      callout: {
        title: "Στις συνεντεύξεις",
        text: "Sliding Window Maximum, Longest Subarray with Absolute Diff ≤ Limit, Shortest Subarray with Sum at Least K, Constrained Subsequence Sum.",
      },
    }),
  },
];

/** Execution context of step `k`. */
export function mqCtx(k: number): MQCtx {
  const def = MQ_STEPS[k];
  const run = RUNS[def.run];
  const shared = { kind: def.kind, run };
  if (def.kind === "intro")
    return { ...shared, idle: run.before, micro: [], counters: {}, line: "mq-begin" };
  if (def.kind === "cost" || def.kind === "recap")
    return {
      ...shared,
      idle: run.after,
      micro: [],
      counters: def.kind === "cost" ? MAIN_COUNTS : {},
      line: def.kind === "cost" ? "mq-cmp" : "mq-begin",
    };
  const micro = run.trace.slice(def.from ?? 0, (def.to ?? run.trace.length - 1) + 1);
  const end = micro[micro.length - 1];
  return {
    ...shared,
    idle: def.kind === "scan" ? run.after : end.state,
    micro,
    counters: end.counters ?? {},
    line: end.line!,
    note: end.message,
  };
}

/** prefix of a full code label (mq-pop → mq) */
export const prefixOf = (line: string) => line.split("-")[0];

export function mqSearchText(): { title: string; text: string }[] {
  return MQ_STEPS.map((s, k) => {
    const v = s.view(mqCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}
