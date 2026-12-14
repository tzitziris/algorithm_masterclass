/**
 * Visual story of "Balanced Trees": how far a node leans, one rotation, the
 * AVL rule, insertion with the check on the way back, the subtree that changes
 * sides, the case that needs two rotations, deletion, the red-black rules, and
 * what it buys.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  avlFrom,
  avlInsert,
  sortedHeights,
  sparseAVL,
  still,
  traceBalances,
  traceBuild,
  traceColors,
  traceDelete,
  traceInsert,
  traceRotation,
  traceWrongTurn,
  type BalRun,
  type BalState,
} from "@/lib/algorithms/balanced-trees/avl";
import { fromOrder, traceBuild as buildPlain } from "@/lib/algorithms/binary-search-trees/bst";
import { fromSlots, heightOf, type Tree } from "@/lib/algorithms/trees/tree";
import type { Trace } from "@/lib/trace/types";

export type BalKind =
  | "lean"
  | "rotate"
  | "rule"
  | "insert"
  | "middle"
  | "wrong"
  | "double"
  | "delete"
  | "colors"
  | "build"
  | "cost";

export const CHAIN: Tree = fromOrder([12, 25, 38]);
/** the AVL tree with the fewest nodes for its height */
export const SPARSE: Tree = sparseAVL(3, 10);
const FOUR = avlFrom([25, 12, 38, 47]);
const FIVE = avlInsert(FOUR, 56).tree;
const BENT = avlFrom([56, 25, 70, 12, 38]);
export const TALL: Tree = sparseAVL(4, 5);
/** a red-black tree that an AVL tree would not accept */
export const COLORED: Tree = fromSlots([
  "47",
  "25",
  "63",
  null,
  null,
  "56",
  "74",
  null,
  null,
  null,
  null,
  null,
  null,
  null,
  "85",
]);
export const RED = ["63", "85"];
export const SORTED = [12, 25, 38, 47, 56, 63, 74];

export const RUNS = {
  lean: traceBalances(CHAIN),
  rotate: traceRotation(CHAIN, "12", "left"),
  rule: traceBalances(SPARSE),
  insert: traceInsert(FOUR, 56),
  middle: traceInsert(FIVE, 63),
  wrong: traceWrongTurn(fromOrder([56, 25, 70, 12, 38, 47]), "56", "right"),
  double: traceInsert(BENT, 47),
  delete: traceDelete(TALL, 60),
  colors: traceColors(COLORED, RED),
  build: traceBuild(SORTED),
} satisfies Record<string, BalRun>;
type RunName = keyof typeof RUNS;

export const COSTS = sortedHeights(30);
export const BIG = COSTS[COSTS.length - 1];
export const count = (run: BalRun, name: "looked" | "rotations") =>
  run.trace.at(-1)?.counters?.[name] ?? 0;
export const size = (t: Tree) => Object.keys(t.nodes).length;
/** nodes the plain tree reads to insert the same values */
export const PLAIN_READS = buildPlain(SORTED).trace.at(-1)!.counters!.looked;

export interface BalCtx {
  kind: BalKind;
  micro: Trace<BalState>;
  idle: BalState;
  counters: Record<string, number>;
  line: string;
  note?: string;
}
export interface BalStep {
  id: string;
  title: string;
  kind: BalKind;
  run: RunName;
  /** no run: show this line */
  line?: string;
  view(ctx: BalCtx): StepView;
}

export const BAL_STEPS: BalStep[] = [
  {
    id: "lean",
    title: "Πόσο γέρνει ένας κόμβος",
    kind: "lean",
    run: "lean",
    view: (c) => ({
      title: "Πόσο γέρνει ένας κόμβος",
      badge: "Πρόβλημα",
      body: [
        `Οι τιμές 12, 25, 38 ήρθαν ταξινομημένες και έγιναν αλυσίδα με ύψος ${heightOf(c.idle.tree)}. Το μικρότερο δυνατό είναι 1.`,
        "Για να το διορθώσουμε πρέπει πρώτα να το **μετρήσουμε**: ύψος της δεξιάς πλευράς μείον ύψος της αριστερής. Λέγεται **balance factor**.",
      ],
      what: "Πάτα **Εκτέλεση**: από τα φύλλα προς τη ρίζα, κάθε κόμβος παίρνει στη γωνία του τη διαφορά του. Θετική σημαίνει ότι γέρνει δεξιά.",
      why: "Το ύψος ενός κόμβου βγαίνει από τα ύψη των παιδιών του. Αν κάθε κόμβος το κρατά αποθηκευμένο, η διαφορά κοστίζει O(1).",
      observe:
        "Το κενό υποδέντρο έχει ύψος **−1** και το φύλλο 0. Έτσι ο κόμβος με ένα μόνο φύλλο έχει διαφορά 1, όχι 0.",
    }),
  },
  {
    id: "rotate",
    title: "Μια περιστροφή",
    kind: "rotate",
    run: "rotate",
    view: () => ({
      title: "Μια περιστροφή",
      badge: "Διόρθωση",
      body: [
        "Η **περιστροφή** ανεβάζει ένα παιδί στη θέση του γονιού του. Εδώ το 25 ανεβαίνει, και το 12 γίνεται αριστερό παιδί του.",
        "Η σειρά δεν πειράζεται: το 12 είναι ακόμη αριστερά του 25, και το 38 δεξιά του.",
      ],
      what: "Πάτα **Εκτέλεση**: τρεις κινήσεις, μία για κάθε δείκτη. Κανένας κόμβος δεν αλλάζει στήλη, μόνο ράφι.",
      why: "Το «αριστερά» και το «πάνω» είναι δύο τρόποι να γράψεις την ίδια σχέση. Το 12 < 25 ισχύει και όταν το 25 είναι δεξί παιδί του 12, και όταν το 12 είναι αριστερό παιδί του 25.",
      observe:
        "Αλλάζουν λίγοι δείκτες, όσο μεγάλο κι αν είναι το δέντρο: **O(1)**. Η σειρά μπροστά μένει ίδια.",
    }),
  },
  {
    id: "rule",
    title: "Ο κανόνας: το πολύ ένα",
    kind: "rule",
    run: "rule",
    view: () => ({
      title: "Ο κανόνας: το πολύ ένα",
      badge: "Έννοια",
      body: [
        "Ένα **AVL δέντρο** απαιτεί σε κάθε κόμβο διαφορά **−1, 0 ή +1**. Δεν ζητά τέλειο σχήμα, μόνο να μη γέρνει κανείς πολύ.",
        `Αυτό εδώ είναι το πιο αραιό που γίνεται με ύψος ${heightOf(SPARSE)}: μόνο ${size(SPARSE)} κόμβοι. Με λιγότερους, κάποιος θα έσπαγε τον κανόνα.`,
      ],
      what: "Πάτα **Εκτέλεση**: κανένας αριθμός δεν ξεπερνά το 1, κι ας φαίνεται το δέντρο στραβό.",
      why: "Για να ψηλώσει ένα επίπεδο, το πιο αραιό δέντρο χρειάζεται δύο μικρότερα μαζί, και το πλήθος αυξάνεται σαν Fibonacci. Άρα το ύψος μένει λογαριθμικό.",
      observe:
        "Στη χειρότερη περίπτωση το ύψος είναι περίπου **1,44 · log₂ n**. Για ένα εκατομμύριο τιμές, ύψος το πολύ 27.",
    }),
  },
  {
    id: "insert",
    title: "Εισαγωγή, και έλεγχος στην επιστροφή",
    kind: "insert",
    run: "insert",
    view: () => ({
      title: "Εισαγωγή, και έλεγχος στην επιστροφή",
      badge: "Πράξη",
      body: [
        "Το **56** μπαίνει όπως σε κάθε BST. Μετά, **ανεβαίνοντας** προς τη ρίζα, ελέγχουμε έναν έναν τους κόμβους του δρόμου.",
        "Το 47 είναι εντάξει. Το **38** γέρνει +2, και διορθώνεται εκεί ακριβώς.",
      ],
      what: "Πάτα **Εκτέλεση**: στην κάθοδο συγκρίσεις, στην άνοδο έλεγχοι. Οι κόμβοι του δρόμου χάνουν τον αριθμό τους μέχρι να ξαναμετρηθούν.",
      why: "Μόνο οι πρόγονοι του νέου κόμβου απέκτησαν κάτι από κάτω τους. Κανένας άλλος δεν άλλαξε ύψος, άρα δεν χρειάζεται έλεγχο.",
      observe:
        "Διορθώνουμε τον **χαμηλότερο** που γέρνει. Μετά την περιστροφή, το σημείο αυτό έχει ξανά το ύψος που είχε πριν την εισαγωγή, και από πάνω δεν αλλάζει τίποτα.",
    }),
  },
  {
    id: "middle",
    title: "Ένα υποδέντρο αλλάζει πλευρά",
    kind: "middle",
    run: "middle",
    view: () => ({
      title: "Ένα υποδέντρο αλλάζει πλευρά",
      badge: "Διόρθωση",
      body: [
        "Μπαίνει το **63** και γέρνει η ίδια η ρίζα, το 25. Το 47 πρέπει να ανέβει, αλλά έχει **ήδη** αριστερό παιδί: το 38.",
        "Τη θέση αυτή τη χρειάζεται τώρα το 25. Οπότε το 38 περνά απέναντι και κρεμιέται **δεξιά του 25**.",
      ],
      what: "Πάτα **Εκτέλεση** και παρακολούθησε το 38. Αλλάζει γονιό, αλλά όχι στήλη.",
      why: "Το 38 βρισκόταν δεξιά του 25 και αριστερά του 47. Είναι λοιπόν ανάμεσά τους, και μόνο η θέση «δεξιά του 25» το λέει αυτό στο νέο σχήμα.",
      observe:
        "Είναι η γραμμή που ξεχνιέται πιο συχνά: `n.right = up.left`. Χωρίς αυτήν, όλο το μεσαίο υποδέντρο χάνεται.",
    }),
  },
  {
    id: "wrong",
    title: "Όταν μία περιστροφή δεν φτάνει",
    kind: "wrong",
    run: "wrong",
    view: () => ({
      title: "Όταν μία περιστροφή δεν φτάνει",
      badge: "Παγίδα",
      body: [
        "Το 56 γέρνει αριστερά, −2. Το παιδί του όμως, το 25, γέρνει **δεξιά**. Το ψηλό κομμάτι βρίσκεται στη μέση: 38 και 47.",
        "Μία περιστροφή ανεβάζει το 25, και το μεσαίο υποδέντρο απλώς **αλλάζει πλευρά**. Παραμένει το ίδιο ψηλό.",
      ],
      what: "Πάτα **Εκτέλεση**: πριν γέρναμε −2 αριστερά, τώρα γέρνουμε +2 δεξιά.",
      why: "Η περιστροφή ανεβάζει το εξωτερικό υποδέντρο και κατεβάζει το άλλο. Το μεσαίο μένει στο ίδιο βάθος, και εδώ αυτό ήταν το πρόβλημα.",
      observe:
        "Πώς το αναγνωρίζεις: ο κόμβος και το ψηλό παιδί του γέρνουν προς **αντίθετες** πλευρές. Ο δρόμος κάνει ζιγκ ζαγκ.",
    }),
  },
  {
    id: "double",
    title: "Πρώτα το παιδί, μετά ο κόμβος",
    kind: "double",
    run: "double",
    view: () => ({
      title: "Πρώτα το παιδί, μετά ο κόμβος",
      badge: "Διπλή περιστροφή",
      body: [
        "Γυρίζουμε πρώτα το παιδί, ώστε ο δρόμος να γίνει **ίσιος**. Μετά η γνωστή περιστροφή δουλεύει.",
        "Το **38** ανεβαίνει δύο φορές. Είναι η μεσαία τιμή από τις τρεις, 25 < 38 < 56, και γι' αυτό καταλήγει στην κορυφή.",
      ],
      what: "Πάτα **Εκτέλεση**: εισαγωγή του 47, έλεγχος προς τα πάνω, και δύο περιστροφές, αριστερά στο 25 και δεξιά στο 56.",
      why: "Η πρώτη περιστροφή μεταφέρει το ύψος από τη μέση στην έξω πλευρά. Η δεύτερη ξέρει να το διορθώσει.",
      observe:
        "Συνολικά τέσσερις περιπτώσεις: δύο ίσιες, με μία περιστροφή, και δύο ζιγκ ζαγκ, με δύο. Κάθε εισαγωγή χρειάζεται το πολύ μία από αυτές.",
    }),
  },
  {
    id: "delete",
    title: "Στη διαγραφή μπορεί να συνεχιστεί",
    kind: "delete",
    run: "delete",
    view: (c) => ({
      title: "Στη διαγραφή μπορεί να συνεχιστεί",
      badge: "Πράξη",
      body: [
        "Φεύγει το **60** από το πιο αραιό δέντρο με ύψος 4. Το 55 γέρνει, και διορθώνεται με μία περιστροφή.",
        "Αυτή τη φορά όμως το υποδέντρο **κόντυνε**. Έτσι γέρνει και η ρίζα, και χρειάζεται δεύτερη διόρθωση.",
      ],
      what: "Πάτα **Εκτέλεση**: η άνοδος δεν σταματά στην πρώτη περιστροφή.",
      why: "Η εισαγωγή ψηλώνει κάτι, και η διόρθωση το επαναφέρει. Η διαγραφή κονταίνει κάτι, και η διόρθωση μπορεί να το κοντύνει κι άλλο.",
      observe: `Εδώ έγιναν ${c.counters.rotations} διορθώσεις. Στη χειρότερη περίπτωση γίνεται μία σε κάθε επίπεδο, άρα η διαγραφή μένει **O(log n)**. Ο κώδικας είναι μία γραμμή παραπάνω από το απλό delete.`,
    }),
  },
  {
    id: "colors",
    title: "Κόκκινα και μαύρα",
    kind: "colors",
    run: "colors",
    view: () => ({
      title: "Κόκκινα και μαύρα",
      badge: "Άλλος κανόνας",
      body: [
        "Το **red-black** δέντρο δεν μετρά ύψη. Κάθε κόμβος έχει ένα χρώμα, και ισχύουν δύο κανόνες: κόκκινος **δεν** έχει κόκκινο παιδί, και κάθε δρόμος προς τα κάτω έχει **τους ίδιους μαύρους**.",
        "Ο πιο κοντός δρόμος έχει μόνο μαύρους. Ο πιο μακρύς, έναν κόκκινο ανάμεσα σε κάθε δύο. Άρα κανένας δεν είναι πάνω από **διπλάσιος** από άλλον.",
      ],
      what: "Πάτα **Εκτέλεση**: ο αριθμός στη γωνία είναι οι μαύροι που έχει κάθε δρόμος από εκεί και κάτω.",
      why: "Οι κανόνες είναι πιο χαλαροί: ένα AVL θα έκανε περιστροφή εδώ, γιατί δεξιά του 47 είναι 2 επίπεδα ψηλότερα. Το red-black το δέχεται.",
      observe:
        "Ύψος το πολύ περίπου **2 · log₂ n**, με λιγότερες περιστροφές στις αλλαγές. Αυτό διάλεξε η Java για τα `TreeMap` και `TreeSet`.",
    }),
  },
  {
    id: "build",
    title: "Ταξινομημένη άφιξη, κοντό δέντρο",
    kind: "build",
    run: "build",
    view: (c) => ({
      title: "Ταξινομημένη άφιξη, κοντό δέντρο",
      badge: "Αποτέλεσμα",
      body: [
        `Οι τιμές ${SORTED.join(", ")} έρχονται στη χειρότερη σειρά. Σε απλό BST θα γίνονταν αλυσίδα με ύψος ${SORTED.length - 1}.`,
        `Εδώ το ύψος είναι **${heightOf(c.idle.tree)}**, το μικρότερο δυνατό. Χρειάστηκαν ${c.counters.rotations} απλές περιστροφές.`,
      ],
      what: "Πάτα **Εκτέλεση**: μία κίνηση για κάθε τιμή, μαζί με τη διόρθωσή της.",
      why: "Κάθε φορά που η δεξιά άκρη ψηλώνει πολύ, μια περιστροφή ανεβάζει την επόμενη μεσαία τιμή.",
      observe: `Για να μπουν όλες διαβάστηκαν ${c.counters.looked} κόμβοι. Στο απλό δέντρο θα ήταν ${PLAIN_READS}, και η διαφορά μεγαλώνει με κάθε νέα τιμή.`,
    }),
  },
  {
    id: "cost",
    title: "Ύψος, ό,τι κι αν έρθει",
    kind: "cost",
    run: "build",
    line: "rb-left",
    view: () => ({
      title: "Ύψος, ό,τι κι αν έρθει",
      badge: "Σύνοψη",
      body: [
        `Με ${BIG.n} τιμές σε ταξινομημένη σειρά, το απλό δέντρο έχει ύψος **${BIG.plain}** και το AVL **${BIG.avl}**.`,
        "Αναζήτηση, εισαγωγή, διαγραφή, floor, διάστημα: όλα κόστιζαν O(ύψος). Τώρα το ύψος είναι **εγγυημένα** O(log n).",
      ],
      what: `Μία στήλη για κάθε πλήθος τιμών, από 1 ως ${BIG.n}. Πίσω το απλό BST, μπροστά το AVL, στην ίδια κλίμακα.`,
      why: "Πληρώνουμε λίγο σε κάθε αλλαγή, έναν έλεγχο ανά επίπεδο, για να μην πληρώσουμε ποτέ O(n).",
      observe:
        "Δεν θα το γράψεις σε παραγωγικό κώδικα: υπάρχει έτοιμο. Αξίζει όμως να ξέρεις **γιατί** το `TreeMap` υπόσχεται O(log n).",
    }),
  },
];

/** Execution context of step `k`. */
export function balCtx(k: number): BalCtx {
  const { kind, run, line } = BAL_STEPS[k];
  const { trace, after } = RUNS[run];
  const end = trace[trace.length - 1];
  return {
    kind,
    micro: line ? [] : trace,
    idle: line ? still(after.tree) : after,
    counters: end.counters ?? {},
    line: line ?? end.line!,
    note: line ? undefined : end.message,
  };
}
/** prefix of a full code label (rl-up → rl) */
export const prefixOf = (line: string) => line.split("-")[0];

export function balancedSearchText(): { title: string; text: string }[] {
  return BAL_STEPS.map((s, k) => {
    const v = s.view(balCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}
