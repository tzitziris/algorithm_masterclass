/**
 * Visual story of "Two Pointers". Steps 2–5 are the looks of ONE real pair-sum
 * run (target 14) on a sorted row; step 5 also lets you pick other targets;
 * step 6 replays the same run on the grid of all pairs; steps 7–8 run two more
 * two-pointer algorithms (reversal, duplicate removal) for real.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  bruteLooks,
  pairCount,
  traceDedupe,
  tracePairSum,
  traceReverse,
  type DedupeState,
  type PairState,
  type SwapState,
} from "@/lib/algorithms/two-pointers/pointers";
import type { Trace } from "@/lib/trace/types";

export type TPKind = "intro" | "look" | "found" | "grid" | "reverse" | "dedupe";

export const ROW = [1, 4, 5, 7, 10, 12, 15] as const;
export const TARGET = 14;
/** targets offered on the "found" step (26 has no pair) */
export const TARGETS = [5, 9, 11, 14, 17, 22, 26] as const;
export const DUPES = [1, 1, 4, 5, 5, 5, 7, 10, 10, 12] as const;

export type TPState =
  | { mode: "pair"; s: PairState }
  | { mode: "swap"; s: SwapState }
  | { mode: "dedupe"; s: DedupeState };

export interface TPCtx {
  kind: TPKind;
  target: number;
  idle: TPState;
  micro: Trace<TPState>;
  counters: Record<string, number>;
  found: [number, number] | null;
  looks: number;
  brute: number;
  pairs: number;
  /** dedupe result length */
  unique?: number;
}

export interface TPStep {
  id: string;
  title: string;
  kind: TPKind;
  /** for look steps: which look (0-based) of the story run */
  look?: number;
  view(ctx: TPCtx): StepView;
}

const STORY = tracePairSum(ROW, TARGET);
const lookAt = (k: number) => STORY.trace[k].state;
const wrapPair = (t: Trace<PairState>): Trace<TPState> =>
  t.map((s) => ({ ...s, state: { mode: "pair", s: s.state } }));

export const TP_STEPS: TPStep[] = [
  {
    id: "sorted",
    title: "Μια ταξινομημένη σειρά",
    kind: "intro",
    view: ({ pairs }) => ({
      title: "Μια ταξινομημένη σειρά",
      badge: "Πρόβλημα",
      body: [
        `Επτά αριθμοί, με τη σειρά. Ποιοι δύο έχουν άθροισμα **${TARGET}**;`,
        `Θα μπορούσες να δοκιμάσεις κάθε ζεύγος, αλλά είναι **${pairs}**. Επειδή η σειρά είναι ταξινομημένη, δύο δείκτες τα καταφέρνουν με ελάχιστες ματιές.`,
      ],
      what: "Το ύψος κάθε κύβου είναι ανάλογο της τιμής του: ταξινομημένοι σχηματίζουν ανηφορική σκάλα. Στο πάνελ δεξιά, το πλέγμα με όλα τα ζεύγη (i, j).",
      why: "Η ταξινόμηση μάς λέει κάτι για κάθε ζεύγος χωρίς να το κοιτάξουμε: προς τα δεξιά τα αθροίσματα μεγαλώνουν.",
      observe: "Το διπλό for θα έλεγχε τα ζεύγη ένα-ένα: O(n²).",
      callout: {
        title: "Προϋπόθεση",
        text: "Όπως η Binary Search, αυτή η τεχνική δουλεύει μόνο σε **ταξινομημένα** δεδομένα.",
      },
    }),
  },
  {
    id: "ends",
    title: "Ξεκίνα από τις άκρες",
    kind: "look",
    look: 0,
    view: () => {
      const s = lookAt(0);
      return {
        title: "Ξεκίνα από τις άκρες",
        badge: "Σύγκριση",
        body: [
          "Βάλε τον **left** στη μικρότερη τιμή και τον **right** στη μεγαλύτερη, και πρόσθεσέ τες.",
          `${s.values[s.left]} + ${s.values[s.right]} = **${s.sum}**. Είναι περισσότερο από ${TARGET}.`,
        ],
        what: "Οι δύο δείκτες κάτω από τις άκρες· το chip πάνω τους δείχνει το άθροισμα και την ετυμηγορία.",
        why: `Το ${s.values[s.right]} είναι πολύ μεγάλο για να ζευγαρώσει με οτιδήποτε: ακόμη και με το μικρότερο (${s.values[s.left]}) ξεπερνά τον στόχο.`,
        observe: "Στο πλέγμα, η στήλη του 15 είναι όλα τα ζεύγη που περιέχουν το 15.",
      };
    },
  },
  {
    id: "right-in",
    title: "Πολύ μεγάλο: ο right μέσα",
    kind: "look",
    look: 1,
    view: () => {
      const s = lookAt(1);
      return {
        title: "Πολύ μεγάλο: ο right μέσα",
        badge: "Στένεμα",
        body: [
          `Άρα το ${ROW[ROW.length - 1]} βγαίνει **οριστικά**. Ο right κάνει ένα βήμα μέσα και ξαναπροσθέτουμε.`,
          `${s.values[s.left]} + ${s.values[s.right]} = **${s.sum}**. Τώρα είναι λιγότερο από ${TARGET}.`,
        ],
        what: "Ο κύβος που βγήκε βυθίζεται και γκριζάρει. Στο πλέγμα σβήνει ολόκληρη η στήλη του: 6 ζεύγη με μία ματιά.",
        why: `Το ${s.values[s.left]} είναι πολύ μικρό για οτιδήποτε απομένει: ακόμη και με το μεγαλύτερο (${s.values[s.right]}) δεν φτάνει.`,
        observe: "Ο δείκτης δεν γυρίζει ποτέ πίσω.",
      };
    },
  },
  {
    id: "left-in",
    title: "Πολύ μικρό: ο left μέσα",
    kind: "look",
    look: 2,
    view: () => {
      const s = lookAt(2);
      return {
        title: "Πολύ μικρό: ο left μέσα",
        badge: "Στένεμα",
        body: [
          `Το ${ROW[0]} βγαίνει. Ο left κάνει ένα βήμα μέσα.`,
          `${s.values[s.left]} + ${s.values[s.right]} = **${s.sum}**. Ξανά πολύ μεγάλο, άρα σειρά του right.`,
        ],
        what: "Στο πλέγμα σβήνει τώρα μια **γραμμή**: όλα τα ζεύγη του 1 που απέμεναν.",
        why: "Κάθε ματιά αποκλείει μία τιμή μαζί με όλα τα ζεύγη της. Δεν χρειάζεται να τα κοιτάξουμε ένα-ένα.",
        observe: "Τα ζεύγη που μένουν είναι πάντα ένα τρίγωνο: όσα έχουν left ≤ i < j ≤ right.",
      };
    },
  },
  {
    id: "found",
    title: "Βρέθηκε",
    kind: "found",
    view: ({ target, found, looks, brute, pairs }) => ({
      title: "Βρέθηκε",
      badge: "Αποτέλεσμα",
      body: found
        ? [
            `Ο right μπαίνει στο ${ROW[found[1]]} και ${ROW[found[0]]} + ${ROW[found[1]]} = **${target}**: το ζεύγος είναι στις θέσεις **${found[0]}** και **${found[1]}**.`,
            `**${looks}** ${looks === 1 ? "ματιά" : "ματιές"} αντί για ${brute} του διπλού for (από ${pairs} ζεύγη).`,
          ]
        : [
            `Για στόχο **${target}** οι δείκτες συναντήθηκαν χωρίς ταίριασμα: **δεν υπάρχει** τέτοιο ζεύγος.`,
            `${looks} ματιές για να το αποδείξουμε· το διπλό for θα έλεγχε και τα ${pairs} ζεύγη.`,
          ],
      what: "Πάτα **Εκτέλεση** για ολόκληρη την αναζήτηση. Άλλαξε τον στόχο από την μπάρα· το 26 δεν έχει ζεύγος.",
      why: "Αν οι δείκτες συναντηθούν, όλα τα ζεύγη έχουν αποκλειστεί: η απάντηση «δεν υπάρχει» είναι βέβαιη.",
      observe: "Σύγκρινε τις ματιές με το πλήθος των ζευγών για διάφορους στόχους.",
    }),
  },
  {
    id: "why-fast",
    title: "Γιατί είναι γρήγορο",
    kind: "grid",
    view: ({ looks, pairs }) => ({
      title: "Γιατί είναι γρήγορο",
      badge: "Κόστος",
      body: [
        "Κάθε ματιά αποκλείει μία τιμή **οριστικά**, μαζί με μια ολόκληρη γραμμή ή στήλη ζευγών, και ένας δείκτης δεν γυρίζει ποτέ πίσω.",
        `Άρα γίνονται το πολύ n − 1 ματιές πριν συναντηθούν οι δείκτες: **O(n)**, αντί για O(n²). Εδώ ${looks} ματιές κάλυψαν και τα ${pairs} ζεύγη.`,
      ],
      what: "Το τρίγωνο των ζευγών (i, j) με i < j. Πάτα **Εκτέλεση**: κάθε ματιά σβήνει μια στήλη (right μέσα) ή μια γραμμή (left μέσα).",
      why: "Αυτό είναι και η απόδειξη ορθότητας: ένα ζεύγος σβήνει μόνο όταν είναι βέβαιο ότι δεν έχει το σωστό άθροισμα.",
      observe: "Το ζεύγος-λύση δεν σβήνει ποτέ: οι δείκτες σταματούν πάνω του.",
    }),
  },
  {
    id: "reverse",
    title: "Από τις άκρες: αντιστροφή",
    kind: "reverse",
    view: ({ counters }) => ({
      title: "Από τις άκρες: αντιστροφή",
      badge: "Παραλλαγή",
      body: [
        "Το ίδιο «σφίξιμο» από τις δύο άκρες αντιστρέφει έναν πίνακα **επί τόπου**: ανταλλάσσεις a[left] με a[right] και οι δύο δείκτες κάνουν ένα βήμα μέσα.",
        `${ROW.length} στοιχεία, **${counters.swaps} ανταλλαγές** (⌊n/2⌋), καμία επιπλέον μνήμη. Με την ίδια κίνηση ελέγχεις και αν μια λέξη είναι παλίνδρομο.`,
      ],
      what: "Πάτα **Εκτέλεση**: οι δύο κύβοι αλλάζουν θέση, και οι τελειωμένες θέσεις γίνονται μπλε.",
      why: "Μετά από κάθε ανταλλαγή, τα δύο άκρα είναι οριστικά σωστά: το πρόβλημα μικραίνει κατά 2.",
      observe:
        "Η σκάλα γίνεται κατηφορική. Αν το n είναι περιττό, το μεσαίο στοιχείο μένει στη θέση του.",
    }),
  },
  {
    id: "dedupe",
    title: "Ίδια κατεύθυνση: αργός και γρήγορος",
    kind: "dedupe",
    view: ({ unique, counters }) => ({
      title: "Ίδια κατεύθυνση: αργός και γρήγορος",
      badge: "Παραλλαγή",
      body: [
        "Οι δείκτες μπορούν να κινούνται και **προς την ίδια κατεύθυνση**. Ο γρήγορος (**read**) διαβάζει κάθε στοιχείο· ο αργός (**write**) δείχνει πού θα γραφτεί το επόμενο που κρατάμε.",
        `Αφαίρεση διπλοτύπων από ταξινομημένο πίνακα: ${DUPES.length} στοιχεία → **${unique}** μοναδικά, με ${counters.reads} αναγνώσεις και ${counters.writes} εγγραφές σε ένα πέρασμα.`,
      ],
      what: "Πάτα **Εκτέλεση**. Όταν η τιμή είναι νέα, γράφεται στη θέση write και ο write προχωρά· όταν επαναλαμβάνεται, προχωρά μόνο ο read.",
      why: "Αφού ο πίνακας είναι ταξινομημένος, τα ίσα είναι γειτονικά: αρκεί η σύγκριση με το τελευταίο που κρατήσαμε.",
      observe:
        "Τα κελιά μετά το write είναι «σκουπίδια»: το αποτέλεσμα είναι μόνο τα πρώτα write κελιά.",
      callout: {
        title: "Δύο μοτίβα",
        text: "**Αντίθετες άκρες** (pair sum, αντιστροφή, παλίνδρομο, container with most water) και **ίδια κατεύθυνση** (διπλότυπα, partition, fast/slow σε λίστες).",
      },
    }),
  },
];

/** Execution context of step `k`; `target` only matters on the "found" step. */
export function tpCtx(k: number, target: number = TARGET): TPCtx {
  const step = TP_STEPS[k];
  const t = step.kind === "found" ? target : TARGET;
  const run = step.kind === "found" ? tracePairSum(ROW, t) : STORY;
  const base = {
    kind: step.kind,
    target: t,
    found: run.found,
    looks: run.looks,
    brute: bruteLooks(ROW, t),
    pairs: pairCount(ROW.length),
  };
  const end = run.trace[run.trace.length - 1];
  if (step.kind === "intro") {
    const s: PairState = { values: [...ROW], left: -1, right: -1, out: [], cuts: [] };
    return { ...base, idle: { mode: "pair", s }, micro: [], counters: {} };
  }
  if (step.kind === "look") {
    const st = STORY.trace[step.look!];
    return { ...base, idle: { mode: "pair", s: st.state }, micro: [], counters: st.counters ?? {} };
  }
  if (step.kind === "found" || step.kind === "grid") {
    return {
      ...base,
      idle: { mode: "pair", s: end.state },
      micro: wrapPair(run.trace),
      counters: end.counters ?? {},
    };
  }
  if (step.kind === "reverse") {
    const tr = traceReverse(ROW);
    const last = tr[tr.length - 1];
    return {
      ...base,
      idle: { mode: "swap", s: last.state },
      micro: tr.map((s) => ({ ...s, state: { mode: "swap", s: s.state } })),
      counters: last.counters ?? {},
    };
  }
  const dd = traceDedupe(DUPES);
  const last = dd.trace[dd.trace.length - 1];
  return {
    ...base,
    idle: { mode: "dedupe", s: last.state },
    micro: dd.trace.map((s) => ({ ...s, state: { mode: "dedupe", s: s.state } })),
    counters: last.counters ?? {},
    unique: dd.length,
  };
}

export function tpSearchText(): { title: string; text: string }[] {
  return TP_STEPS.map((s, k) => {
    const v = s.view(tpCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}

export const CODE_PREFIX: Record<TPKind, string> = {
  intro: "ps",
  look: "ps",
  found: "ps",
  grid: "ps",
  reverse: "rv",
  dedupe: "dd",
};

export const STORY_TRACE = STORY.trace;
