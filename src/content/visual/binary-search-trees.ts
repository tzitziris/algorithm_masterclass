/**
 * Visual story of "Binary Search Trees": the rule, search, a miss, insert,
 * sorted order, the closest value, a range, the check that is not enough and
 * the one that is, and what the order of arrival does to the shape.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  arrivalCost,
  fromOrder,
  inOrder,
  still,
  traceBounds,
  traceBuild,
  traceFloor,
  traceInOrder,
  traceInsert,
  traceNaive,
  traceRange,
  traceRule,
  traceSearch,
  type BSTRun,
  type BSTState,
} from "@/lib/algorithms/binary-search-trees/bst";
import { fromSlots, heightOf, type Tree } from "@/lib/algorithms/trees/tree";
import type { Trace } from "@/lib/trace/types";

export type BSTKind =
  | "rule"
  | "search"
  | "miss"
  | "insert"
  | "sorted"
  | "floor"
  | "range"
  | "naive"
  | "bounds"
  | "order"
  | "cost";

/** an order of arrival that leaves a full tree */
export const GOOD_ORDER = [44, 20, 71, 9, 32, 58, 90];
export const SORTED_ORDER = [...GOOD_ORDER].sort((a, b) => a - b);
export const TREE: Tree = fromOrder(GOOD_ORDER);
export const NEW = 37;
/** the tree after the insertion of step 4 */
export const GROWN: Tree = fromOrder([...GOOD_ORDER, NEW]);
/** 37 hangs under 71: right for its parent, wrong for the root */
export const TRAP: Tree = fromSlots(["44", "20", "71", "9", "32", "37", "90"]);
export const FOUND = 58;
export const NEAR = 35;
export const RANGE: [number, number] = [30, 44];

export const RUNS = {
  rule: traceRule(TREE),
  search: traceSearch(TREE, FOUND),
  miss: traceSearch(TREE, NEW),
  insert: traceInsert(TREE, NEW),
  sorted: traceInOrder(GROWN),
  floor: traceFloor(GROWN, NEAR),
  range: traceRange(GROWN, ...RANGE),
  naive: traceNaive(TRAP),
  bounds: traceBounds(TRAP),
  order: traceBuild(SORTED_ORDER),
  good: traceBuild(GOOD_ORDER),
} satisfies Record<string, BSTRun>;
type RunName = keyof typeof RUNS;

/** average reads per search for 1…30 values */
export const COSTS = Array.from({ length: 30 }, (_, k) => arrivalCost(k + 1));
export const BIG = COSTS[COSTS.length - 1];
/** nodes read by a whole run */
export const total = (run: BSTRun) => run.trace.at(-1)?.counters?.looked ?? 0;
export const size = (t: Tree) => Object.keys(t.nodes).length;
/** one decimal, with a Greek comma */
export const dec = (x: number) => x.toFixed(1).replace(".", ",");
const text = (xs: (string | number)[]) => xs.join(", ");

export interface BSTCtx {
  kind: BSTKind;
  micro: Trace<BSTState>;
  idle: BSTState;
  counters: Record<string, number>;
  line: string;
  note?: string;
}
export interface BSTStep {
  id: string;
  title: string;
  kind: BSTKind;
  run: RunName;
  /** no run: show this line */
  line?: string;
  view(ctx: BSTCtx): StepView;
}

export const BST_STEPS: BSTStep[] = [
  {
    id: "rule",
    title: "Ο κανόνας",
    kind: "rule",
    run: "rule",
    view: () => ({
      title: "Μικρότερα αριστερά, μεγαλύτερα δεξιά",
      badge: "Έννοια",
      body: [
        "Ένα **δυαδικό δέντρο αναζήτησης** (binary search tree, BST) είναι δυαδικό δέντρο με έναν κανόνα. Σε **κάθε** κόμβο, ό,τι υπάρχει αριστερά του είναι μικρότερο και ό,τι υπάρχει δεξιά του μεγαλύτερο.",
        `Αριστερά του 44 είναι τα ${text(inOrder(TREE, "20"))}. Δεξιά του τα ${text(inOrder(TREE, "71"))}. Το ίδιο ισχύει στο 20 και στο 71.`,
      ],
      what: "Πάτα **Εκτέλεση**: ο κανόνας ελέγχεται σε κάθε κόμβο που έχει παιδιά. Μπροστά, οι ίδιες τιμές σε μια σειρά.",
      why: "Κάθε κόμβος χωρίζει ό,τι έχει από κάτω του σε δύο πλευρές. Μία σύγκριση μαζί του θα αρκεί για να ξέρουμε σε ποια πλευρά να ψάξουμε.",
      observe:
        "Ο κανόνας αφορά **ολόκληρα υποδέντρα**, όχι μόνο τα δύο παιδιά. Στο βήμα 8 θα δεις τι γίνεται αν το ξεχάσεις.",
    }),
  },
  {
    id: "search",
    title: "Αναζήτηση",
    kind: "search",
    run: "search",
    view: (c) => ({
      title: "Αναζήτηση",
      badge: "Πράξη",
      body: [
        `Ψάχνουμε το **${FOUND}**. Είναι μεγαλύτερο από το 44, άρα μπορεί να βρίσκεται μόνο δεξιά. Το αριστερό μισό φεύγει με **μία** σύγκριση.`,
        "Είναι μικρότερο από το 71, άρα αριστερά του. Εκεί είναι.",
      ],
      what: "Πάτα **Εκτέλεση** και δες τη σειρά μπροστά: σε κάθε βήμα γκριζάρει ένα κομμάτι της.",
      why: "Είναι **binary search**. Στον πίνακα διαλέγεις κάθε φορά το μέσο, εδώ το «μέσο» είναι ο κόμβος όπου στέκεσαι.",
      observe: `Διαβάστηκαν ${c.counters.looked} από τους ${size(TREE)} κόμβους, ένας σε κάθε ράφι. Χρόνος **O(ύψος)**, χωρίς επιπλέον μνήμη.`,
    }),
  },
  {
    id: "miss",
    title: "Όταν η τιμή λείπει",
    kind: "miss",
    run: "miss",
    view: (c) => ({
      title: "Όταν η τιμή λείπει",
      badge: "Πράξη",
      body: [
        `Ψάχνουμε το **${NEW}**. Αριστερά στο 44, δεξιά στο 20, δεξιά στο 32, και εκεί δεν υπάρχει κόμβος.`,
        "Αυτή η κενή θέση είναι η **μόνη** όπου θα μπορούσε να βρίσκεται. Άρα δεν υπάρχει, και δεν χρειάζεται να κοιτάξουμε πουθενά αλλού.",
      ],
      what: "Πάτα **Εκτέλεση**: η κόκκινη θέση είναι εκεί όπου τελείωσε ο δρόμος. Στη σειρά μπροστά, το κενό βρίσκεται ανάμεσα στο 32 και το 44.",
      why: "Σε κάθε κόμβο αποκλείσαμε μόνο τιμές που σίγουρα δεν είναι η δική μας. Όταν δεν μένει τίποτα, η απάντηση «όχι» είναι βέβαιη.",
      observe: `Και το «όχι» κόστισε ${c.counters.looked} αναγνώσεις. Σε ένα απλό δέντρο θα έπρεπε να διαβαστούν και οι ${size(TREE)} κόμβοι.`,
    }),
  },
  {
    id: "insert",
    title: "Εισαγωγή",
    kind: "insert",
    run: "insert",
    view: () => ({
      title: "Εισαγωγή",
      badge: "Πράξη",
      body: [
        `Η εισαγωγή είναι μια αναζήτηση που, αντί να πει «δεν υπάρχει», **γεμίζει την κενή θέση**. Το ${NEW} μπαίνει δεξιά του 32.`,
        "Ο νέος κόμβος είναι πάντα **φύλλο**. Κανένας άλλος κόμβος δεν μετακινείται.",
      ],
      what: "Πάτα **Εκτέλεση**: ίδιος δρόμος με πριν, αλλά στο τέλος ένας δείκτης αλλάζει.",
      why: "Εκεί θα έψαχνε και η αναζήτηση, άρα από εδώ και πέρα θα το βρίσκει. Σε ταξινομημένο πίνακα θα έπρεπε να μετακινηθούν όλα τα μεγαλύτερα στοιχεία.",
      observe:
        "Αν η τιμή υπάρχει ήδη, ο δικός μας κώδικας δεν αλλάζει τίποτα, όπως ένα `TreeSet`. Άλλες επιλογές θα δεις στη θεωρία.",
    }),
  },
  {
    id: "sorted",
    title: "In-order σημαίνει ταξινομημένα",
    kind: "sorted",
    run: "sorted",
    view: () => ({
      title: "In-order σημαίνει ταξινομημένα",
      badge: "Ιδιότητα",
      body: [
        "Η διάσχιση **in-order** γράφει πρώτα το αριστερό υποδέντρο, μετά τον κόμβο, μετά το δεξί. Εδώ αυτό σημαίνει: πρώτα τα μικρότερα, μετά ο ίδιος, μετά τα μεγαλύτερα.",
        `Βγαίνουν **σε σειρά**: ${text(inOrder(GROWN))}.`,
      ],
      what: "Πάτα **Εκτέλεση**: κάθε τιμή πέφτει στο μπροστινό ράφι ακριβώς κάτω από τον κόμβο της.",
      why: "Ο κανόνας ισχύει σε κάθε κόμβο, οπότε η σειρά είναι σωστή σε κάθε υποδέντρο, άρα και στο σύνολο.",
      observe:
        "Ένα BST είναι λοιπόν μια **ταξινομημένη συλλογή** όπου και η αναζήτηση και η εισαγωγή είναι γρήγορες. Ένα HashSet δεν ξέρει καμία σειρά.",
    }),
  },
  {
    id: "floor",
    title: "Το πιο κοντινό από κάτω",
    kind: "floor",
    run: "floor",
    view: () => ({
      title: "Το πιο κοντινό από κάτω",
      badge: "Πράξη",
      body: [
        `Ποια είναι η **μεγαλύτερη τιμή που δεν ξεπερνά το ${NEAR}**; Λέγεται **floor**, και ένα hash table δεν μπορεί να το απαντήσει χωρίς να τα διαβάσει όλα.`,
        "Κατεβαίνουμε σαν να ψάχνουμε την τιμή. Κάθε μικρότερη που συναντάμε την **κρατάμε ως υποψήφια** και πάμε δεξιά, μήπως υπάρχει πιο κοντινή.",
      ],
      what: "Πάτα **Εκτέλεση**: μπλε είναι ο καλύτερος υποψήφιος ως τώρα. Αλλάζει μία φορά, από 20 σε 32.",
      why: "Ό,τι βρίσκεται δεξιά ενός υποψηφίου είναι μεγαλύτερο από αυτόν. Αν δεν ξεπερνά το όριο, είναι και πιο κοντά. Γι' αυτό ο **τελευταίος** υποψήφιος κερδίζει.",
      observe:
        "Μία κάθοδος, O(ύψος). Στη Java είναι το `TreeMap.floorKey`. Το συμμετρικό, το πιο κοντινό από πάνω, είναι το `ceilingKey`.",
    }),
  },
  {
    id: "range",
    title: "Όλες οι τιμές σε ένα διάστημα",
    kind: "range",
    run: "range",
    view: (c) => ({
      title: "Όλες οι τιμές σε ένα διάστημα",
      badge: "Πράξη",
      body: [
        `Θέλουμε όσες είναι **από ${RANGE[0]} ως ${RANGE[1]}**. Είναι in-order, με μια προσθήκη: δεν μπαίνουμε σε υποδέντρο που σίγουρα είναι έξω.`,
        `Στο 20, όλα αριστερά είναι μικρότερα από ${RANGE[0]}. Στο 44, όλα δεξιά είναι μεγαλύτερα από ${RANGE[1]}.`,
      ],
      what: "Πάτα **Εκτέλεση**: γκρι γίνονται τα υποδέντρα όπου δεν μπήκαμε ποτέ.",
      why: "Εκτός από τις απαντήσεις διαβάζουμε μόνο τους κόμβους στους δύο δρόμους προς τα άκρα του διαστήματος. Με k απαντήσεις, **O(ύψος + k)**.",
      observe: `Βγήκαν ${c.idle.out.length} τιμές και διαβάστηκαν ${c.counters.looked} κόμβοι από τους ${size(GROWN)}. Έτσι δουλεύει και το \`BETWEEN\` πάνω σε ευρετήριο βάσης.`,
    }),
  },
  {
    id: "naive",
    title: "Ο έλεγχος που δεν αρκεί",
    kind: "naive",
    run: "naive",
    view: () => ({
      title: "Ο έλεγχος που δεν αρκεί",
      badge: "Παγίδα",
      body: [
        "«Είναι αυτό δέντρο αναζήτησης;» Η πρώτη ιδέα είναι να κοιτάξεις σε κάθε κόμβο αν το αριστερό παιδί είναι μικρότερο και το δεξί μεγαλύτερο.",
        `Εδώ το ${NEW} βρίσκεται κάτω από το 71. Για τον γονιό του είναι σωστό. Είναι όμως **δεξιά του 44**, και είναι μικρότερο.`,
      ],
      what: "Πάτα **Εκτέλεση**: όλοι οι κόμβοι περνούν τον έλεγχο, και η απάντηση είναι true. Λάθος.",
      why: "Ο κανόνας μιλά για ολόκληρα υποδέντρα. Ένας κόμβος πρέπει να συμφωνεί με **όλους** τους προγόνους του, όχι μόνο με τον γονιό του.",
      observe: `Αν ψάξεις το ${NEW} σε αυτό το δέντρο, στο 44 θα πας αριστερά και **δεν θα το βρεις ποτέ**, κι ας είναι μέσα.`,
    }),
  },
  {
    id: "bounds",
    title: "Κάθε θέση έχει όρια",
    kind: "bounds",
    run: "bounds",
    view: (c) => ({
      title: "Κάθε θέση έχει όρια",
      badge: "Σωστός έλεγχος",
      body: [
        "Κατεβαίνοντας κρατάμε δύο όρια: **πάτωμα** και **ταβάνι**. Αριστερά ενός κόμβου το ταβάνι γίνεται η τιμή του. Δεξιά, το πάτωμα.",
        `Η θέση του ${NEW} είναι δεξιά του 44 και αριστερά του 71. Δέχεται μόνο τιμές **ανάμεσα στο 44 και το 71**.`,
      ],
      what: "Πάτα **Εκτέλεση**: πάνω από κάθε κόμβο φαίνονται τα όρια της θέσης του.",
      why: "Τα όρια μαζεύουν τις απαιτήσεις όλων των προγόνων σε δύο αριθμούς. Έτσι αρκεί μία σύγκριση για κάθε κόμβο, O(n) συνολικά.",
      observe: `Το λάθος βρέθηκε στον ${c.counters.looked}ο κόμβο. Δεύτερος σωστός τρόπος: in-order, και έλεγχος ότι κάθε τιμή είναι μεγαλύτερη από την προηγούμενη.`,
    }),
  },
  {
    id: "order",
    title: "Η σειρά άφιξης φτιάχνει το σχήμα",
    kind: "order",
    run: "order",
    view: (c) => ({
      title: "Η σειρά άφιξης φτιάχνει το σχήμα",
      badge: "Προσοχή",
      body: [
        `Οι ίδιες ${SORTED_ORDER.length} τιμές, αλλά έρχονται **ταξινομημένες**: ${text(SORTED_ORDER)}. Κάθε μία είναι μεγαλύτερη από όλες τις προηγούμενες, οπότε μπαίνει δεξιά της τελευταίας.`,
        `Ο κανόνας τηρείται, και όμως το δέντρο έγινε **αλυσίδα** με ύψος ${heightOf(c.idle.tree)} αντί για ${heightOf(TREE)}.`,
      ],
      what: "Πάτα **Εκτέλεση** και δες κάθε νέα τιμή να κατεβαίνει όλο τον δρόμο.",
      why: "Η πρώτη τιμή γίνεται ρίζα και μένει ρίζα. Αν είναι η μικρότερη, όλες οι άλλες θα πάνε στην ίδια πλευρά.",
      observe: `Για να χτιστεί διαβάστηκαν ${c.counters.looked} κόμβοι. Με σειρά άφιξης ${text(GOOD_ORDER)} θα ήταν ${total(RUNS.good)}. Στην αλυσίδα η αναζήτηση είναι O(n).`,
    }),
  },
  {
    id: "cost",
    title: "Όλα κρέμονται από το ύψος",
    kind: "cost",
    run: "good",
    line: "bd-add",
    view: () => ({
      title: "Όλα κρέμονται από το ύψος",
      badge: "Σύνοψη",
      body: [
        `Με ${BIG.n} τιμές, μια αναζήτηση διαβάζει κατά μέσο όρο **${dec(BIG.sorted)}** κόμβους αν ήρθαν ταξινομημένες. Αν ήρθαν σε **τυχαία** σειρά, περίπου **${dec(BIG.random)}**.`,
        "Κάθε πράξη του μαθήματος κοστίζει O(ύψος). Το ύψος όμως είναι από log n ως n, και το αποφασίζει η σειρά άφιξης.",
      ],
      what: `Μία στήλη για κάθε πλήθος τιμών, από 1 ως ${BIG.n}. Πίσω η ταξινομημένη άφιξη, μπροστά ο μέσος όρος από 40 τυχαίες σειρές, στην ίδια κλίμακα.`,
      why: "Σε τυχαία σειρά, κάθε τιμή τείνει να χωρίζει τις υπόλοιπες σε δύο αξιόλογα μέρη. Στην ταξινομημένη, το ένα μέρος είναι πάντα άδειο.",
      observe:
        "Τα πραγματικά δεδομένα έρχονται συχνά ταξινομημένα: ids, ημερομηνίες, ονόματα από αρχείο. Γι' αυτό υπάρχουν δέντρα που διορθώνουν μόνα τους το σχήμα τους.",
    }),
  },
];

/** Execution context of step `k`. */
export function bstCtx(k: number): BSTCtx {
  const { kind, run, line } = BST_STEPS[k];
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

/** prefix of a full code label (se-hit → se) */
export const prefixOf = (line: string) => line.split("-")[0];

export function bstSearchText(): { title: string; text: string }[] {
  return BST_STEPS.map((s, k) => {
    const v = s.view(bstCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}
