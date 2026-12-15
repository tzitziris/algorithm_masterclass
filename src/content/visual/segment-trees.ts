/**
 * Visual story of "Segment Trees": the problem with prefix sums, building the
 * tree, the three cases of a query, a query in pieces, a point update, the
 * minimum instead of the sum, the tree stored in an array, sizes that are not
 * powers of two, adding to a whole range with lazy marks, handing a mark down,
 * and what a mix of queries and updates costs.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import type { SegShow } from "@/components/viz/segment-trees/SegScene";
import {
  fmt,
  maxIndex,
  mixedCosts,
  queryVisits,
  shapeOf,
  still,
  traceBuild,
  tracePrefixUpdate,
  traceQuery,
  traceRangeAdd,
  traceLazyQuery,
  traceStorage,
  traceUpdate,
  type SegRun,
  type SegState,
} from "@/lib/algorithms/segment-trees/segtree";
import type { Trace } from "@/lib/trace/types";

export type SegKind =
  | "problem"
  | "build"
  | "whole"
  | "query"
  | "update"
  | "min"
  | "storage"
  | "uneven"
  | "lazy"
  | "push"
  | "cost";

export const CELLS = [5, 3, 7, 2, 6, 1, 4, 8];
export const N = CELLS.length;
export const SHORT = CELLS.slice(0, 6);
/** the change of the problem and of the update */
export const CHANGE = { cell: 2, value: 4 };
export const QUERY: [number, number] = [1, 6];
export const WHOLE: [number, number] = [0, 3];
export const MIN: [number, number] = [2, 6];
export const ADD = { l: 2, r: 7, v: 2 };
export const PUSH: [number, number] = [4, 5];

const lazy = traceRangeAdd(CELLS, ADD.l, ADD.r, ADD.v);
export const RUNS = {
  problem: tracePrefixUpdate(CELLS, CHANGE.cell, CHANGE.value),
  build: traceBuild(CELLS, "sum"),
  whole: traceQuery(CELLS, "sum", ...WHOLE),
  query: traceQuery(CELLS, "sum", ...QUERY),
  update: traceUpdate(CELLS, "sum", CHANGE.cell, CHANGE.value),
  min: traceQuery(CELLS, "min", ...MIN),
  storage: traceStorage(CELLS, "sum"),
  uneven: traceBuild(SHORT, "sum"),
  lazy,
  push: traceLazyQuery(lazy.after, ...PUSH),
} satisfies Record<string, SegRun>;
type RunName = keyof typeof RUNS;

/** a hundred operations, half queries and half updates, on 100 to 3.000 cells */
export const COSTS = mixedCosts(30, 100);
export const BIG = COSTS[COSTS.length - 1];
export const total = (run: SegRun) => run.trace.at(-1)?.counters?.touched ?? 0;
/** thousands with a Greek point */
export const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ".");
export const SHOW: Record<SegKind, SegShow> = {
  problem: "cells",
  build: "tree",
  whole: "tree",
  query: "tree",
  update: "tree",
  min: "tree",
  storage: "storage",
  uneven: "storage",
  lazy: "tree",
  push: "tree",
  cost: "tree",
};
/** the whole array, before any change */
export const SUM = CELLS.reduce((a, b) => a + b, 0);
const levels = (n: number) => Math.ceil(Math.log2(n)) + 1;
/** the worst query on a million cells */
const MILLION = 1_000_000;
const WORST = queryVisits(MILLION, 1, MILLION - 2);

export interface SegCtx {
  kind: SegKind;
  micro: Trace<SegState>;
  idle: SegState;
  counters: Record<string, number>;
  line: string;
  note?: string;
}
export interface SegStep {
  id: string;
  title: string;
  kind: SegKind;
  run: RunName;
  /** no run: show this line */
  line?: string;
  view(ctx: SegCtx): StepView;
}

export const SEG_STEPS: SegStep[] = [
  {
    id: "problem",
    title: "Αθροίσματα που αλλάζουν",
    kind: "problem",
    run: "problem",
    view: (c) => ({
      title: "Αθροίσματα που αλλάζουν",
      badge: "Πρόβλημα",
      body: [
        "Ο πίνακας προθεμάτων P[k] = a[0] + … + a[k] απαντά σε O(1) πόσο κάνουν τα κελιά l έως r: P[r] − P[l − 1].",
        `Αν όμως αλλάξει **ένα κελί**, αλλάζει και κάθε πρόθεμα από εκεί και μετά. Εδώ το a[${CHANGE.cell}] γίνεται ${CHANGE.value} και ξαναγράφονται ${c.idle.fixed.length} από τα ${N} προθέματα.`,
      ],
      what: "Πάτα **Εκτέλεση**: η διαφορά περνά σε κάθε P από το κελί που άλλαξε ως το τέλος.",
      why: "Κάθε P[k] περιέχει όλα τα κελιά ως το k. Μια αλλαγή στην αρχή του πίνακα αγγίζει **όλα** τα προθέματα: O(n).",
      observe:
        "Ένας απλός πίνακας κάνει το ανάποδο: η αλλαγή κοστίζει O(1) και το άθροισμα O(n). Χρειαζόμαστε κάτι ανάμεσα, για δεδομένα που αλλάζουν και ρωτιούνται συνέχεια.",
    }),
  },
  {
    id: "build",
    title: "Αθροίσματα ζευγαριών",
    kind: "build",
    run: "build",
    view: (c) => ({
      title: "Αθροίσματα ζευγαριών",
      badge: "Κατασκευή",
      body: [
        "Πάνω από κάθε ζευγάρι κελιών βάζουμε το άθροισμά τους. Πάνω από κάθε ζευγάρι αθροισμάτων, το δικό τους άθροισμα, ως τη ρίζα.",
        `Κάθε κόμβος κρατά το άθροισμα ενός **κομματιού** του πίνακα. Το λέει η αγκύλη κάτω του. Η ρίζα κρατά όλο τον πίνακα: **${fmt(c.idle.values["0-7"])}**. Αυτό είναι ένα **segment tree**.`,
      ],
      what: "Πάτα **Εκτέλεση**: η αναδρομή φτιάχνει πρώτα τα δύο παιδιά και μετά τον γονιό τους.",
      why: `Ο κόμβος [lo–hi] χωρίζεται στη μέση, mid = ⌊(lo + hi) / 2⌋. Με ${N} κελιά υπάρχουν ${c.counters.touched} κόμβοι, δηλαδή 2n − 1, και ο καθένας χτίζεται μία φορά: O(n).`,
      observe: `Στα ${N} κελιά χρειάζονται ${levels(N)} επίπεδα. Σε ένα εκατομμύριο κελιά θα χρειάζονταν μόνο ${levels(MILLION)}.`,
    }),
  },
  {
    id: "whole",
    title: "Μέσα, έξω ή μισός",
    kind: "whole",
    run: "whole",
    view: () => ({
      title: "Μέσα, έξω ή μισός",
      badge: "Ερώτηση",
      body: [
        `Πόσο κάνουν τα κελιά **${WHOLE[0]} έως ${WHOLE[1]}**; Ξεκινάμε από τη ρίζα, και κάθε κόμβος είναι σε μία από τρεις περιπτώσεις.`,
        "**Μέσα**: παίρνουμε την τιμή του ολόκληρη και δεν κατεβαίνουμε. **Έξω**: δίνει 0. **Μισός**: ρωτάμε τα δύο παιδιά του.",
      ],
      what: "Πάτα **Εκτέλεση**: η ρίζα είναι μισή, το αριστερό παιδί της ολόκληρο μέσα, το δεξί ολόκληρο έξω.",
      why: "Ο αριστερός κόμβος έχει ήδη έτοιμο το άθροισμα των τεσσάρων κελιών. Δεν υπάρχει λόγος να το ξαναϋπολογίσουμε από τα φύλλα.",
      observe:
        "Τρεις κόμβοι για τέσσερα κελιά. Όσο μεγαλώνει η ερώτηση, τόσο μεγαλύτερο είναι το κέρδος.",
    }),
  },
  {
    id: "query",
    title: "Μια ερώτηση σε κομμάτια",
    kind: "query",
    run: "query",
    view: (c) => ({
      title: "Μια ερώτηση σε κομμάτια",
      badge: "Ερώτηση",
      body: [
        `Πόσο κάνουν τα κελιά **${QUERY[0]} έως ${QUERY[1]}**; Κανένας κόμβος δεν ταιριάζει ακριβώς, άρα η ερώτηση κόβεται σε κομμάτια που ταιριάζουν.`,
        `Παίρνουμε ολόκληρους ${c.idle.taken.length} κόμβους: ${c.idle.pieces.join(" + ")} = **${fmt(c.idle.answer!)}**.`,
      ],
      what: "Πάτα **Εκτέλεση** και δες ότι κατεβαίνουμε μόνο στις δύο άκρες της ερώτησης.",
      why: "Μόνο οι δύο άκρες της ερώτησης κόβουν κόμβους στη μέση. Γι' αυτό σε κάθε επίπεδο το πολύ δύο κόμβοι είναι μισοί, και το πολύ τέσσερις επισκέπτονται: O(log n).",
      observe: `Επισκεφτήκαμε ${c.counters.touched} κόμβους για ${QUERY[1] - QUERY[0] + 1} κελιά. Σε ένα εκατομμύριο κελιά, η ερώτηση από το 1 ως το προτελευταίο επισκέπτεται ${WORST} κόμβους.`,
    }),
  },
  {
    id: "update",
    title: "Ένα φύλλο και ο δρόμος του",
    kind: "update",
    run: "update",
    view: (c) => ({
      title: "Ένα φύλλο και ο δρόμος του",
      badge: "Ενημέρωση",
      body: [
        `Το κελί ${CHANGE.cell} γίνεται ${CHANGE.value}. Κατεβαίνουμε από τη ρίζα ως το φύλλο του, όπως σε δέντρο αναζήτησης: σε κάθε κόμβο ρωτάμε σε ποιο μισό ανήκει.`,
        "Αλλάζουμε το φύλλο. Στην επιστροφή ξαναϋπολογίζουμε κάθε πρόγονό του από τα δύο παιδιά του.",
      ],
      what: "Πάτα **Εκτέλεση**: πορτοκαλί είναι οι τιμές που άλλαξαν.",
      why: "Το κελί ανήκει μόνο στα κομμάτια των κόμβων πάνω από αυτό, έναν ανά επίπεδο. Κανένας άλλος κόμβος δεν το περιέχει, άρα κανένας άλλος δεν αλλάζει.",
      observe: `Η ίδια αλλαγή άγγιξε ${c.counters.touched} κόμβους εδώ και ${total(RUNS.problem) - 1} προθέματα στο πρώτο βήμα. Η ρίζα έγινε ${fmt(c.idle.values["0-7"])}.`,
    }),
  },
  {
    id: "min",
    title: "Άλλη πράξη, ίδιο δέντρο",
    kind: "min",
    run: "min",
    view: (c) => ({
      title: "Άλλη πράξη, ίδιο δέντρο",
      badge: "Παραλλαγή",
      body: [
        "Ο ίδιος πίνακας, αλλά κάθε κόμβος κρατά το **μικρότερο** κελί του κομματιού του αντί για το άθροισμα.",
        `Ποιο είναι το μικρότερο από τα κελιά ${MIN[0]} έως ${MIN[1]}; Τα ίδια βήματα, και απάντηση **${fmt(c.idle.answer!)}**.`,
      ],
      what: "Πάτα **Εκτέλεση**: οι κόμβοι που είναι έξω δίνουν ∞, που δεν κερδίζει ποτέ στο «μικρότερο».",
      why: "Αλλάζουν δύο πράγματα στον κώδικα: η `combine` γίνεται `Math.min` και το ID, η τιμή που δεν αλλάζει τίποτα, γίνεται +∞ αντί για 0.",
      observe:
        "Δουλεύει για κάθε προσεταιριστική πράξη: μέγιστο, γινόμενο, μέγιστος κοινός διαιρέτης, xor. Δεν δουλεύει για τη διάμεσο: η διάμεσος δύο κομματιών δεν βγαίνει από τις διαμέσους τους.",
    }),
  },
  {
    id: "storage",
    title: "Δέντρο μέσα σε πίνακα",
    kind: "storage",
    run: "storage",
    view: () => ({
      title: "Δέντρο μέσα σε πίνακα",
      badge: "Υλοποίηση",
      body: [
        "Δεν χρειάζονται αντικείμενα και δείκτες. Η ρίζα μπαίνει στη θέση 1, και τα παιδιά του κόμβου i στις θέσεις **2i** και **2i + 1**.",
        "Ο αριθμός στη γωνία κάθε κόμβου είναι η θέση του στον πίνακα `tree`.",
      ],
      what: "Πάτα **Εκτέλεση**: ο πίνακας γεμίζει επίπεδο προς επίπεδο, από αριστερά προς τα δεξιά.",
      why: "Ο γονιός του i είναι το ⌊i / 2⌋. Πάνω, κάτω, αριστερά και δεξιά κοστίζουν μια πράξη, χωρίς καθόλου δείκτες στη μνήμη.",
      observe: `Με ${N} κελιά χρησιμοποιούνται οι θέσεις 1 έως ${2 * N - 1}. Η θέση 0 μένει άδεια για να βγαίνουν απλοί οι τύποι.`,
    }),
  },
  {
    id: "uneven",
    title: "Όταν το n δεν είναι δύναμη του 2",
    kind: "uneven",
    run: "uneven",
    view: (c) => {
      const top = maxIndex(shapeOf(SHORT.length));
      return {
        title: "Όταν το n δεν είναι δύναμη του 2",
        badge: "Παγίδα",
        body: [
          `Με ${SHORT.length} κελιά τα μισά δεν είναι πια ίσα, και τα φύλλα δεν είναι όλα στο ίδιο βάθος. Οι κόμβοι είναι πάλι 2n − 1 = ${c.counters.touched}.`,
          `Οι θέσεις τους όμως φτάνουν ως το **${top}**, και κάποιες στη μέση μένουν άδειες.`,
        ],
        what: "Πάτα **Εκτέλεση**: η αναδρομή γράφει κάθε κόμβο στη θέση του. Οι τελείες είναι θέσεις που δεν χρησιμοποιούνται ποτέ.",
        why: `Ένας πίνακας 2n = ${2 * SHORT.length} θέσεων δεν θα χωρούσε τη θέση ${top}. Γι' αυτό ο κώδικας δεσμεύει **4n**: αποδεικνύεται ότι αρκεί πάντα.`,
        observe:
          "Υπάρχει και μορφή από κάτω προς τα πάνω που χωρά ακριβώς σε 2n θέσεις, με τα φύλλα στις θέσεις n έως 2n − 1. Είναι πιο γρήγορη, αλλά δεν δέχεται εύκολα αναβολή όπως στο επόμενο βήμα.",
      };
    },
  },
  {
    id: "lazy",
    title: "Πρόσθεση σε όλο ένα εύρος",
    kind: "lazy",
    run: "lazy",
    view: (c) => ({
      title: "Πρόσθεση σε όλο ένα εύρος",
      badge: "Lazy",
      body: [
        `Πρόσθεσε **+${ADD.v}** σε κάθε κελί από το ${ADD.l} ως το ${ADD.r}. Με ενημερώσεις ενός κελιού θα θέλαμε ${ADD.r - ADD.l + 1} φορές τον δρόμο ως τη ρίζα.`,
        `Αντί γι' αυτό, κόβουμε το εύρος σε ολόκληρους κόμβους, όπως στην ερώτηση. Ο καθένας αυξάνει το άθροισμά του κατά +${ADD.v} × πλήθος κελιών και κρατά ένα **σημάδι** για όσους είναι από κάτω.`,
      ],
      what: "Πάτα **Εκτέλεση**: τα σημάδια φαίνονται στη γωνία. Γκρι είναι οι κόμβοι που δεν ενημερώθηκαν ακόμη.",
      why: "Οι κόμβοι από κάτω θα χρειαστούν μόνο αν κάποια πράξη κατέβει ως εκεί. Η δουλειά για αυτούς **αναβάλλεται** (lazy propagation) ως τότε.",
      observe: `Επισκεφτήκαμε ${c.counters.touched} κόμβους. Η ρίζα έγινε ${fmt(c.idle.values["0-7"])}, δηλαδή ${SUM} + ${ADD.v} × ${ADD.r - ADD.l + 1}, και είναι ήδη σωστή.`,
    }),
  },
  {
    id: "push",
    title: "Το σημάδι κατεβαίνει όταν χρειαστεί",
    kind: "push",
    run: "push",
    view: (c) => ({
      title: "Το σημάδι κατεβαίνει όταν χρειαστεί",
      badge: "Lazy",
      body: [
        `Πόσο κάνουν τα κελιά ${PUSH[0]} έως ${PUSH[1]}; Ο κόμβος [4–7] είναι μισός, άρα πρέπει να κατέβουμε κάτω από το σημάδι του.`,
        `Πριν κατέβει, το **δίνει** στα δύο παιδιά του: το καθένα παίρνει +${ADD.v} × τα κελιά του και το δικό του σημάδι. Μετά η ερώτηση συνεχίζει κανονικά: **${fmt(c.idle.answer!)}**.`,
      ],
      what: "Πάτα **Εκτέλεση**: στο τρίτο βήμα το σημάδι φεύγει από τον [4–7] και πηγαίνει στα παιδιά του.",
      why: "Ένας κόμβος με σημάδι έχει σωστή τιμή, αλλά τα παιδιά του όχι. Όποιος περάσει από αυτόν προς τα κάτω πρέπει πρώτα να τα διορθώσει. Αυτό κάνει η `push`.",
      observe: `Τα φύλλα 6 και 7 εξακολουθούν να μην ξέρουν για το +${ADD.v}. Αν δεν τα ρωτήσει κανείς, δεν θα πληρώσουμε ποτέ για αυτά.`,
    }),
  },
  {
    id: "cost",
    title: "Γρήγορο και στις δύο πράξεις",
    kind: "cost",
    run: "query",
    line: "qr-split",
    view: () => ({
      title: "Γρήγορο και στις δύο πράξεις",
      badge: "Σύνοψη",
      body: [
        `Εκατό πράξεις, μισές ερωτήσεις και μισές ενημερώσεις, σε ${thousands(BIG.n)} κελιά. Κατά μέσο όρο ανά πράξη, ο απλός πίνακας αγγίζει **${BIG.array}** κελιά, ο πίνακας προθεμάτων **${BIG.prefix}**, και το segment tree **${BIG.tree}** κόμβους.`,
        "Ερώτηση και ενημέρωση κοστίζουν O(log n). Η κατασκευή O(n), και η μνήμη O(n).",
      ],
      what: "Μία στήλη για κάθε εκατό κελιά: η στήλη 30 είναι τα 3.000. Πίσω τα προθέματα, στη μέση ο απλός πίνακας, μπροστά το segment tree, στην ίδια κλίμακα.",
      why: "Ο απλός πίνακας πληρώνει στις ερωτήσεις και ο πίνακας προθεμάτων στις ενημερώσεις. Το segment tree πληρώνει λίγο και στις δύο.",
      observe:
        "Αν ο πίνακας δεν αλλάζει ποτέ, τα προθέματα κερδίζουν. Για αθροίσματα με αλλαγές ενός κελιού, το Fenwick tree κάνει το ίδιο με λιγότερο κώδικα. Το segment tree χρειάζεται για ελάχιστο, μέγιστο και πρόσθεση σε εύρος.",
    }),
  },
];

/** Execution context of step `k`. */
export function segCtx(k: number): SegCtx {
  const { kind, run, line } = SEG_STEPS[k];
  const { trace, after, shape } = RUNS[run];
  const end = trace[trace.length - 1];
  return {
    kind,
    micro: line ? [] : trace,
    idle: line ? still(shape, CELLS, "sum") : after,
    counters: end.counters ?? {},
    line: line ?? end.line!,
    note: line ? undefined : end.message,
  };
}
/** prefix of a full code label (qr-split → qr) */
export const prefixOf = (line: string) => line.split("-")[0];

export function segSearchText(): { title: string; text: string }[] {
  return SEG_STEPS.map((s, k) => {
    const v = s.view(segCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}
