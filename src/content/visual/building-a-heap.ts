/**
 * Visual story of "Building a Heap": any array is a tree, the leaves are done,
 * sift down the last parent, then the ones before it, then the root; a whole
 * build against one push at a time, the wrong order, the height budget, a
 * max-heap built the same way, and the work per item as n grows.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  itemsOf,
  still,
  traceInserts,
  valuesOf,
  type HeapRun,
  type HeapState,
} from "@/lib/algorithms/binary-heaps/heap";
import {
  budget,
  buildCosts,
  insertBudget,
  lastParent,
  traceAudit,
  traceBudget,
  traceBuild,
  traceLeaves,
} from "@/lib/algorithms/building-a-heap/build";
import type { Trace } from "@/lib/trace/types";

export type BuildKind =
  | "tree"
  | "leaves"
  | "last"
  | "back"
  | "root"
  | "whole"
  | "inserts"
  | "wrong"
  | "budget"
  | "max"
  | "cost";

export const START = [9, 7, 8, 3, 5, 4];
export const FALLING = Array.from({ length: 15 }, (_, i) => 15 - i);
export const MAX_FROM = [3, 5, 4, 7, 9, 8];

const start = itemsOf(START);
const counts = (run: HeapRun) => ({
  compares: run.trace.at(-1)?.counters?.compares ?? 0,
  swaps: run.trace.at(-1)?.counters?.swaps ?? 0,
});
const last = traceBuild(start, "min", { from: 2, to: 2 });
const back = traceBuild(last.after.items, "min", { from: 1, to: 1, start: counts(last) });
const root = traceBuild(back.after.items, "min", { from: 0, to: 0, start: counts(back) });
const falling = itemsOf(FALLING, "f");

export const RUNS = {
  tree: traceAudit(start, "min"),
  leaves: traceLeaves(start, "min"),
  last,
  back,
  root,
  whole: traceBuild(falling, "min"),
  inserts: traceInserts(FALLING, "min"),
  wrong: traceBuild(start, "min", { topDown: true }),
  budget: traceBudget(falling, "min"),
  max: traceBuild(itemsOf(MAX_FROM, "m"), "max"),
} satisfies Record<string, HeapRun>;
type RunName = keyof typeof RUNS;

/** work per item to build heaps of 100 to 3.000 items */
export const COSTS = buildCosts(30, 100);
export const BIG = COSTS[COSTS.length - 1];
export const count = (run: HeapRun, name: "compares" | "swaps") =>
  run.trace.at(-1)?.counters?.[name] ?? 0;
/** thousands with a Greek point */
export const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ".");
/** decimals with a Greek comma */
export const decimal = (x: number) => String(x).replace(".", ",");

export interface BuildCtx {
  kind: BuildKind;
  micro: Trace<HeapState>;
  idle: HeapState;
  counters: Record<string, number>;
  line: string;
  note?: string;
}
export interface BuildStep {
  id: string;
  title: string;
  kind: BuildKind;
  run: RunName;
  /** no run: show this line */
  line?: string;
  view(ctx: BuildCtx): StepView;
}

const list = (values: readonly number[]) => values.join(", ");

export const BUILD_STEPS: BuildStep[] = [
  {
    id: "tree",
    title: "Κάθε πίνακας είναι δέντρο",
    kind: "tree",
    run: "tree",
    view: (c) => ({
      title: "Κάθε πίνακας είναι δέντρο",
      badge: "Πρόβλημα",
      body: [
        `Διαβασμένος επίπεδο προς επίπεδο, κάθε πίνακας είναι πλήρες δυαδικό δέντρο. Το **σχήμα** του heap το έχει ήδη, δωρεάν.`,
        `Ο πίνακας ${list(START)} όμως δεν τηρεί τη **σειρά**: σπάνε ${c.idle.broken?.length} από τις ${START.length - 1} ακμές. Πώς τον κάνουμε heap, μέσα στον ίδιο πίνακα;`,
      ],
      what: "Πάτα **Εκτέλεση**: ελέγχονται όλες οι ακμές, γονιός με παιδί. Κόκκινο είναι κάθε παιδί που είναι μικρότερο από τον γονιό του.",
      why: "Ο προφανής τρόπος είναι n εισαγωγές, μία μία, με κόστος O(n log n). Υπάρχει γρηγορότερος, που δεν χρειάζεται καν δεύτερο πίνακα.",
      observe:
        "Δεν θα μετακινήσουμε κανένα στοιχείο σε άλλη θέση από αυτές που ήδη υπάρχουν. Θα κάνουμε μόνο ανταλλαγές γονιού με παιδί.",
    }),
  },
  {
    id: "leaves",
    title: "Τα φύλλα είναι ήδη έτοιμα",
    kind: "leaves",
    run: "leaves",
    view: () => ({
      title: "Τα φύλλα είναι ήδη έτοιμα",
      badge: "Παρατήρηση",
      body: [
        "Ένας κόμβος χωρίς παιδιά δεν μπορεί να σπάσει τον κανόνα. Κάθε φύλλο είναι μόνο του ένας μικρός heap.",
        `Σε πλήρες δέντρο, φύλλα είναι οι θέσεις από ⌊n / 2⌋ ως n − 1: σχεδόν **τα μισά** στοιχεία. Εδώ οι ${START.length - lastParent(START.length) - 1} τελευταίες.`,
      ],
      what: "Πάτα **Εκτέλεση**: πράσινα είναι τα υποδέντρα που είναι ήδη heaps.",
      why: `Ο τελευταίος κόμβος με παιδί είναι ο γονιός του τελευταίου στοιχείου: θέση ⌊(n − 2) / 2⌋ = ${lastParent(START.length)}. Από εκεί ξεκινά η δουλειά.`,
      observe: "Για τη μισή δουλειά δεν χρειάζεται να κάνουμε απολύτως τίποτα.",
    }),
  },
  {
    id: "last",
    title: "Από τον τελευταίο γονιό",
    kind: "last",
    run: "last",
    view: () => ({
      title: "Από τον τελευταίο γονιό",
      badge: "Βήμα",
      body: [
        `Ο τελευταίος γονιός είναι το 8, στη θέση ${lastParent(START.length)}. Το παιδί του, 4, είναι ήδη heap. Αρκεί να **κατέβει** το 8 (sift down), όπως στο pop.`,
        "Το 8 είναι μεγαλύτερο από το 4: αλλάζουν θέση.",
      ],
      what: "Πάτα **Εκτέλεση**: μία ανταλλαγή, και το υποδέντρο της θέσης 2 γίνεται heap.",
      why: "Το sift down διορθώνει **μία** ρίζα που κάθεται πάνω σε δύο heaps. Αυτή είναι ακριβώς η κατάσταση κάθε γονιού, αν προχωράμε από το τέλος.",
      observe: "Ο κώδικας είναι το ίδιο `siftDown` του προηγούμενου μαθήματος, χωρίς καμία αλλαγή.",
    }),
  },
  {
    id: "back",
    title: "Προς τα πίσω",
    kind: "back",
    run: "back",
    view: () => ({
      title: "Προς τα πίσω",
      badge: "Βήμα",
      body: [
        "Ο προηγούμενος γονιός είναι το 7, στη θέση 1. Τα παιδιά του είναι 3 και 5, και το καθένα είναι ήδη heap ενός στοιχείου.",
        "Το 7 κατεβαίνει, ανταλλάσσοντας θέση με το μικρότερο παιδί, το 3.",
      ],
      what: "Πάτα **Εκτέλεση**: τα πράσινα υποδέντρα μεγαλώνουν από δεξιά προς τα αριστερά.",
      why: "Με σειρά από το τέλος προς την αρχή, κάθε κόμβος έρχεται **μετά** από τα παιδιά του. Όταν φτάσουμε σε αυτόν, τα υποδέντρα του είναι ήδη heaps.",
      observe:
        "Το ίδιο θα ίσχυε σε δέντρο με εκατομμύρια στοιχεία: κάθε γονιός περιμένει πρώτα τα παιδιά του.",
    }),
  },
  {
    id: "root",
    title: "Η ρίζα κατεβαίνει όσο χρειάζεται",
    kind: "root",
    run: "root",
    view: (c) => ({
      title: "Η ρίζα κατεβαίνει όσο χρειάζεται",
      badge: "Βήμα",
      body: [
        "Τελευταία, η ρίζα. Το 9 είναι μεγαλύτερο και από τα δύο παιδιά του, 3 και 4: κατεβαίνει με το 3.",
        "Στη νέα του θέση είναι ακόμη μεγαλύτερο από τα παιδιά του, 7 και 5. Κατεβαίνει ξανά, με το 5, και φτάνει σε φύλλο.",
      ],
      what: "Πάτα **Εκτέλεση**: η ρίζα είναι ο μόνος κόμβος που μπορεί να κατέβει όλο το ύψος.",
      why: "Κάθε γονιός κατεβαίνει **όσο χρειάζεται**, όχι ένα επίπεδο. Αλλιώς ένα μεγάλο στοιχείο θα έμενε πάνω από μικρότερα.",
      observe: `Τέλος: ${list(valuesOf(c.idle.items))}. Είναι heap, με ${c.counters.swaps} ανταλλαγές για ${START.length} στοιχεία.`,
    }),
  },
  {
    id: "whole",
    title: "Ολόκληρη η κατασκευή",
    kind: "whole",
    run: "whole",
    view: (c) => ({
      title: "Ολόκληρη η κατασκευή",
      badge: "Αλγόριθμος",
      body: [
        `Τώρα 15 στοιχεία σε φθίνουσα σειρά, ${FALLING[0]} ως 1: η χειρότερη περίπτωση για min-heap, γιατί κάθε γονιός είναι μεγαλύτερος από όλο το υποδέντρο του.`,
        `Οι 7 γονείς κατεβαίνουν με τη σειρά, από τη θέση 6 ως τη ρίζα. Συνολικά **${c.counters.swaps} ανταλλαγές** και ${c.counters.compares} συγκρίσεις.`,
      ],
      what: "Πάτα **Εκτέλεση**: τα οκτώ φύλλα δεν είναι ποτέ αφετηρία. Αγγίζονται μόνο όταν κάποιος γονιός κατεβαίνει πάνω τους.",
      why: "Αυτός είναι όλος ο αλγόριθμος: ένας βρόχος προς τα πίσω που καλεί `siftDown`. Λέγεται και **αλγόριθμος του Floyd**.",
      observe: "Δεν χρειάστηκε δεύτερος πίνακας: όλα έγιναν με ανταλλαγές μέσα στον ίδιο.",
    }),
  },
  {
    id: "inserts",
    title: "Ένα ένα, ακριβότερα",
    kind: "inserts",
    run: "inserts",
    view: (c) => ({
      title: "Ένα ένα, ακριβότερα",
      badge: "Σύγκριση",
      body: [
        "Οι ίδιες 15 τιμές, με τον προφανή τρόπο: εισαγωγή μία μία στο τέλος, με sift up.",
        `Κάθε νέα τιμή είναι η μικρότερη ως τώρα, άρα ανεβαίνει ως τη ρίζα. Συνολικά **${c.counters.swaps} ανταλλαγές**, έναντι ${count(RUNS.whole, "swaps")} με την κατασκευή από κάτω.`,
      ],
      what: "Πάτα **Εκτέλεση** και σύγκρινε με το προηγούμενο βήμα: εδώ τα πολλά στοιχεία του κάτω επιπέδου κάνουν τη μεγαλύτερη διαδρομή.",
      why: "Με εισαγωγές, τα **φύλλα**, που είναι τα μισά, μπορεί να ανέβουν όλο το ύψος. Με κατασκευή από κάτω, όλο το ύψος μπορεί να το διανύσει μόνο **η ρίζα**.",
      observe:
        "Οι εισαγωγές έχουν ένα πλεονέκτημα: δεν θέλουν όλα τα στοιχεία από την αρχή. Αν φτάνουν σιγά σιγά, αυτός είναι ο μόνος τρόπος.",
    }),
  },
  {
    id: "wrong",
    title: "Η λάθος σειρά",
    kind: "wrong",
    run: "wrong",
    view: () => ({
      title: "Η λάθος σειρά",
      badge: "Παγίδα",
      body: [
        "Τι γίνεται αν κάνουμε sift down με την αντίθετη σειρά, από τη ρίζα προς τον τελευταίο γονιό;",
        "Η ρίζα κατεβαίνει πάνω σε υποδέντρα που **δεν** είναι ακόμη heaps. Αργότερα ένα μικρό στοιχείο ανεβαίνει κάτω από αυτήν, και κανείς δεν ξαναγυρίζει να το ελέγξει.",
      ],
      what: "Πάτα **Εκτέλεση**: στο τέλος οι κόκκινες ακμές δείχνουν πού σπάει ο κανόνας.",
      why: "Το sift down είναι σωστό μόνο όταν τα δύο υποδέντρα είναι ήδη heaps. Η σειρά από το τέλος προς την αρχή είναι αυτή που το εγγυάται.",
      observe:
        "Από πάνω προς τα κάτω δουλεύει μόνο το sift **up**: έτσι ακριβώς είναι οι εισαγωγές μία μία.",
    }),
  },
  {
    id: "budget",
    title: "Γιατί O(n)",
    kind: "budget",
    run: "budget",
    view: () => ({
      title: "Γιατί O(n)",
      badge: "Απόδειξη",
      body: [
        "Ένας κόμβος μπορεί να κατέβει το πολύ όσο το **ύψος** του: όσα επίπεδα έχει από κάτω του. Ο αριθμός στη γωνία κάθε κόμβου είναι αυτό το ύψος.",
        `Τα μισά στοιχεία έχουν ύψος 0, το ένα τέταρτο ύψος 1, το ένα όγδοο ύψος 2. Μόνο η ρίζα έχει το πλήρες ύψος. Το άθροισμα για τα 15 είναι **${budget(15)}**.`,
      ],
      what: "Πάτα **Εκτέλεση**: προσθέτουμε τα ύψη επίπεδο προς επίπεδο.",
      why: "Το άθροισμα n/4 · 1 + n/8 · 2 + n/16 · 3 + … είναι μικρότερο από n. Οι πολλοί κόμβοι κατεβαίνουν λίγο, και οι λίγοι πολύ.",
      observe: `Για ένα εκατομμύριο στοιχεία, το άθροισμα των υψών είναι ${thousands(budget(1_000_000))}: λιγότερο από μία ανταλλαγή ανά στοιχείο. Με εισαγωγές, η χειρότερη περίπτωση είναι ${thousands(insertBudget(1_000_000))}.`,
    }),
  },
  {
    id: "max",
    title: "Max-heap με τον ίδιο τρόπο",
    kind: "max",
    run: "max",
    view: (c) => ({
      title: "Max-heap με τον ίδιο τρόπο",
      badge: "Παραλλαγή",
      body: [
        `Ο min-heap που φτιάξαμε, ${list(MAX_FROM)}, γίνεται τώρα **max-heap**. Τα ίδια βήματα, με την ανάποδη σύγκριση: κατεβαίνει όποιος είναι μικρότερος από ένα παιδί του.`,
        `Αποτέλεσμα: ${list(valuesOf(c.idle.items))}, με ${c.counters.swaps} ανταλλαγές.`,
      ],
      what: "Πάτα **Εκτέλεση**: το 9 ανεβαίνει στην κορυφή, και το 3 κατεβαίνει δύο επίπεδα.",
      why: "Αλλάζει μόνο η συνάρτηση `above`. Ο αλγόριθμος δεν ξέρει αν φτιάχνει min ή max.",
      observe:
        "Ο max-heap που χτίζεται επί τόπου είναι το πρώτο βήμα του heap sort, που έχει δικό του μάθημα.",
    }),
  },
  {
    id: "cost",
    title: "Σταθερό κόστος ανά στοιχείο",
    kind: "cost",
    run: "whole",
    line: "bd-loop",
    view: () => ({
      title: "Σταθερό κόστος ανά στοιχείο",
      badge: "Σύνοψη",
      body: [
        `Βήματα ανά στοιχείο για να φτιαχτεί heap ${thousands(BIG.n)} στοιχείων: με εισαγωγές σε φθίνουσα σειρά **${decimal(BIG.worst)}**, με εισαγωγές σε τυχαία σειρά **${decimal(BIG.random)}**, με κατασκευή από κάτω **${decimal(BIG.build)}**.`,
        "Η κατασκευή από κάτω κοστίζει O(n) σε κάθε περίπτωση. Οι εισαγωγές κοστίζουν O(n log n) στη χειρότερη.",
      ],
      what: "Μία στήλη για κάθε εκατό στοιχεία: η στήλη 30 είναι τα 3.000. Πίσω οι εισαγωγές σε φθίνουσα σειρά, στη μέση σε τυχαία, μπροστά η κατασκευή.",
      why: "Ανά στοιχείο, οι εισαγωγές στη χειρότερη περίπτωση μεγαλώνουν μαζί με το log n. Η κατασκευή μένει επίπεδη, γύρω στα 3 βήματα.",
      observe:
        "Σε τυχαία σειρά, και οι εισαγωγές κάνουν κατά μέσο όρο λίγα βήματα. Η κατασκευή όμως εγγυάται το O(n) για κάθε είσοδο.",
    }),
  },
];

/** Execution context of step `k`. */
export function buildCtx(k: number): BuildCtx {
  const { kind, run, line } = BUILD_STEPS[k];
  const { trace, after } = RUNS[run];
  const end = trace[trace.length - 1];
  return {
    kind,
    micro: line ? [] : trace,
    idle: line ? still(RUNS.whole.after.items, "min") : after,
    counters: end.counters ?? {},
    line: line ?? end.line!,
    note: line ? undefined : end.message,
  };
}
/** prefix of a full code label (dn-swap → dn) */
export const prefixOf = (line: string) => line.split("-")[0];

export function buildSearchText(): { title: string; text: string }[] {
  return BUILD_STEPS.map((s, k) => {
    const v = s.view(buildCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}
