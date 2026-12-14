/**
 * Visual story of "BST Deletion": why a node cannot just be cut, the three
 * cases, the stand-in and its replacement, the stand-in that is the child
 * itself, the other side, the root, marks, and what they cost.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import { fromOrder } from "@/lib/algorithms/binary-search-trees/bst";
import {
  deletionCosts,
  still,
  traceCases,
  traceCut,
  traceDelete,
  traceMark,
  traceRoot,
  valuesOf,
  type DelRun,
  type DelState,
} from "@/lib/algorithms/bst-deletion/deletion";
import type { Tree } from "@/lib/algorithms/trees/tree";
import type { Trace } from "@/lib/trace/types";

export type DelKind =
  "cut" | "cases" | "leaf" | "one" | "heir" | "swap" | "near" | "prev" | "root" | "mark" | "cost";

/** nine values: leaves, nodes with one child and nodes with two */
export const ORDER = [44, 20, 71, 9, 32, 58, 90, 37, 64];
export const TREE: Tree = fromOrder(ORDER);
/** a root with one child */
export const LOPSIDED: Tree = fromOrder([44, 71, 58, 90, 64]);

/** The frames up to the first one on `line`, or from it on. */
function slice(run: DelRun, line: string, part: "before" | "from"): DelRun {
  const at = run.trace.findIndex((t) => t.line === line);
  const trace = part === "before" ? run.trace.slice(0, at) : run.trace.slice(at);
  return { trace, after: trace[trace.length - 1].state };
}
const two = traceDelete(TREE, 44);
export const RUNS = {
  cut: traceCut(TREE, 20),
  cases: traceCases(TREE),
  leaf: traceDelete(TREE, 9),
  one: traceDelete(TREE, 58),
  two,
  heir: slice(two, "de-copy", "before"),
  swap: slice(two, "de-copy", "from"),
  near: traceDelete(TREE, 71),
  prev: traceDelete(TREE, 44, "prev"),
  root: traceRoot(LOPSIDED),
  mark: traceMark(TREE, 44, [58, 44]),
} satisfies Record<string, DelRun>;
type RunName = keyof typeof RUNS;

/** how many values the chart starts with */
export const START = 30;
export const COSTS = deletionCosts(START);
/** the column the text talks about: two thirds of the values are gone */
export const MANY = 20;
export const total = (run: DelRun) => run.trace.at(-1)?.counters?.looked ?? 0;
export const dec = (x: number) => x.toFixed(1).replace(".", ",");
const text = (xs: (string | number)[]) => xs.join(", ");

export interface DelCtx {
  kind: DelKind;
  micro: Trace<DelState>;
  idle: DelState;
  counters: Record<string, number>;
  line: string;
  note?: string;
}
export interface DelStep {
  id: string;
  title: string;
  kind: DelKind;
  run: RunName;
  /** no run: show this line */
  line?: string;
  view(ctx: DelCtx): StepView;
}

export const DEL_STEPS: DelStep[] = [
  {
    id: "cut",
    title: "Το κενό που μένει",
    kind: "cut",
    run: "cut",
    view: (c) => ({
      title: "Το κενό που μένει",
      badge: "Πρόβλημα",
      body: [
        "Θέλουμε να φύγει το **20**. Η πρώτη ιδέα: κάνε null τον δείκτη του γονιού του.",
        `Έτσι όμως δεν φεύγει μόνο το 20. Χάνονται και τα **${text(c.idle.lost)}**, γιατί ο μόνος δρόμος προς αυτά περνούσε από εκεί.`,
      ],
      what: "Πάτα **Εκτέλεση**: κόκκινα είναι όσα δεν φτάνει πια κανείς από τη ρίζα. Λείπουν και από τη σειρά μπροστά.",
      why: "Ένας κόμβος έχει δύο δουλειές: κρατά μια τιμή και κρατά τα υποδέντρα του. Θέλουμε να χαθεί μόνο η πρώτη.",
      observe:
        "Η εισαγωγή άφηνε πάντα τα πάντα στη θέση τους. Η διαγραφή πρέπει να **γεμίσει** μια θέση χωρίς να χαλάσει τη σειρά.",
    }),
  },
  {
    id: "cases",
    title: "Τρεις περιπτώσεις",
    kind: "cases",
    run: "cases",
    view: () => ({
      title: "Τρεις περιπτώσεις",
      badge: "Έννοια",
      body: [
        "Το τι θα κάνουμε εξαρτάται μόνο από το **πόσα παιδιά** έχει ο κόμβος: κανένα, ένα ή δύο.",
        "Κανένα: δεν κρέμεται τίποτα. Ένα: υπάρχει ένα υποδέντρο για μία θέση. Δύο: υπάρχουν **δύο υποδέντρα για μία θέση**.",
      ],
      what: "Πάτα **Εκτέλεση**: κάθε κόμβος παίρνει το χρώμα της περίπτωσής του.",
      why: "Ο γονιός έχει έναν μόνο δείκτη προς τη θέση που αδειάζει. Μπορεί να κρατήσει το πολύ ένα υποδέντρο.",
      observe:
        "Οι δύο εύκολες περιπτώσεις καλύπτουν πάντα τουλάχιστον τους μισούς κόμβους: τα φύλλα είναι ένα περισσότερα από τους κόμβους με δύο παιδιά.",
    }),
  },
  {
    id: "leaf",
    title: "Κανένα παιδί",
    kind: "leaf",
    run: "leaf",
    view: () => ({
      title: "Κανένα παιδί",
      badge: "Περίπτωση 1",
      body: [
        "Το **9** είναι φύλλο. Από κάτω του δεν υπάρχει τίποτα, άρα δεν κινδυνεύει τίποτα.",
        "Εδώ η πρώτη ιδέα ήταν σωστή: ο δείκτης του γονιού γίνεται null.",
      ],
      what: "Πάτα **Εκτέλεση**: πρώτα μια αναζήτηση του 9, και μετά αλλάζει ένας δείκτης.",
      why: "Στον κώδικα δεν υπάρχει ξεχωριστή γραμμή για τα φύλλα. «Δεν έχει αριστερό παιδί, επίστρεψε το δεξί» επιστρέφει **null** όταν δεν υπάρχει ούτε δεξί.",
      observe:
        "Η κλήση **επιστρέφει** αυτό που πρέπει να μπει στη θέση της, και ο γονιός το αποθηκεύει: `n.left = delete(n.left, x)`.",
    }),
  },
  {
    id: "one",
    title: "Ένα παιδί",
    kind: "one",
    run: "one",
    view: () => ({
      title: "Ένα παιδί",
      badge: "Περίπτωση 2",
      body: [
        "Το **58** έχει ένα παιδί, το 64. Το παιδί ανεβαίνει στη θέση του, μαζί με ό,τι έχει από κάτω.",
        "Ένα υποδέντρο, μία θέση: ταιριάζουν.",
      ],
      what: "Πάτα **Εκτέλεση**: το 64 ανεβαίνει ένα ράφι. Κανένας άλλος κόμβος δεν κουνιέται.",
      why: "Όλα κάτω από το 58 βρίσκονταν ήδη αριστερά του 71. Άρα και το 64 ταιριάζει εκεί, και ο κανόνας ισχύει.",
      observe: "Είναι η διαγραφή από συνδεδεμένη λίστα: ο προηγούμενος δείχνει πια στον επόμενο.",
    }),
  },
  {
    id: "heir",
    title: "Δύο παιδιά: ποιος ταιριάζει;",
    kind: "heir",
    run: "heir",
    view: () => ({
      title: "Δύο παιδιά: ποιος ταιριάζει;",
      badge: "Περίπτωση 3",
      body: [
        "Το **44** έχει δύο παιδιά. Δεν θα αφαιρέσουμε τον κόμβο: θα του δώσουμε **άλλη τιμή**.",
        "Η νέα τιμή πρέπει να είναι μεγαλύτερη από όλα τα αριστερά και μικρότερη από όλα τα δεξιά. Δες τη σειρά μπροστά: ταιριάζουν μόνο οι δύο **γείτονες** του 44, το 37 και το 58.",
      ],
      what: "Πάτα **Εκτέλεση**: ένα βήμα δεξιά, και μετά όσο πιο αριστερά γίνεται. Είναι το 58, η επόμενη τιμή στη σειρά.",
      why: "Δεξιά του 44 είναι όλα τα μεγαλύτερα. Το μικρότερο από αυτά βρίσκεται στο τέρμα αριστερά του δεξιού υποδέντρου.",
      observe:
        "Η επόμενη τιμή λέγεται **inorder successor**. Δεν έχει ποτέ αριστερό παιδί, αλλιώς εκείνο θα ήταν μικρότερο.",
    }),
  },
  {
    id: "swap",
    title: "Αντιγραφή και εύκολη διαγραφή",
    kind: "swap",
    run: "swap",
    view: (c) => ({
      title: "Αντιγραφή και εύκολη διαγραφή",
      badge: "Περίπτωση 3",
      body: [
        "Ο κόμβος της ρίζας παίρνει την τιμή **58**. Για μια στιγμή το 58 υπάρχει δύο φορές.",
        "Μένει να φύγει ο **παλιός** κόμβος του 58. Δεν έχει αριστερό παιδί, άρα είναι μία από τις δύο εύκολες περιπτώσεις. Εδώ ανεβαίνει το 64.",
      ],
      what: "Πάτα **Εκτέλεση** και δες τη σειρά μπροστά: 37, 58, 58, 64, και μετά ξανά μία φορά το καθένα.",
      why: "Η δύσκολη διαγραφή έγινε μια αντιγραφή και μια εύκολη διαγραφή. Δεν μπορεί να επαναληφθεί, γιατί ο αντικαταστάτης έχει το πολύ ένα παιδί.",
      observe: `Μένουν ${text(valuesOf(c.idle.tree))}. Ταξινομημένα, άρα είναι ακόμη δέντρο αναζήτησης. Όλη η διαγραφή περπάτησε έναν δρόμο προς τα κάτω, το πολύ δύο φορές: **O(ύψος)**.`,
    }),
  },
  {
    id: "near",
    title: "Όταν ταιριάζει το ίδιο το παιδί",
    kind: "near",
    run: "near",
    view: () => ({
      title: "Όταν ταιριάζει το ίδιο το παιδί",
      badge: "Ειδική περίπτωση",
      body: [
        "Διαγράφουμε το **71**. Ένα βήμα δεξιά είναι το 90, και δεν έχει αριστερό παιδί. Είναι ήδη ο αντικαταστάτης.",
        "Ο παλιός κόμβος του 90 κρέμεται από τον **ίδιο τον κόμβο** που αλλάζουμε, και από τα **δεξιά** του.",
      ],
      what: "Πάτα **Εκτέλεση**: το «όσο πιο αριστερά γίνεται» εδώ σημαίνει μηδέν βήματα.",
      why: "Πολλές υλοποιήσεις χωρίς αναδρομή γράφουν πάντα `parent.left = next.right`. Σωστό όταν κατεβήκαμε αριστερά, **λάθος** εδώ, όπου χρειάζεται `parent.right`.",
      observe:
        "Η αναδρομική εκδοχή δεν έχει αυτή την παγίδα: το `n.right = delete(n.right, …)` βάζει το αποτέλεσμα στη σωστή πλευρά.",
    }),
  },
  {
    id: "prev",
    title: "Ή ο γείτονας από αριστερά",
    kind: "prev",
    run: "prev",
    view: () => ({
      title: "Ή ο γείτονας από αριστερά",
      badge: "Εναλλακτική",
      body: [
        "Ο άλλος γείτονας στη σειρά ταιριάζει εξίσου: το **37**, η μεγαλύτερη τιμή του αριστερού υποδέντρου. Λέγεται **inorder predecessor**.",
        "Ένα βήμα αριστερά, και μετά όσο πιο δεξιά γίνεται.",
      ],
      what: "Πάτα **Εκτέλεση** και σύγκρινε με το βήμα 6: μένουν οι ίδιες τιμές, αλλά το δέντρο έχει άλλο σχήμα.",
      why: "Πάνω από το 37 είναι μόνο το 44 που φεύγει, και κάτω από το 37 είναι όλα τα υπόλοιπα αριστερά. Ο κανόνας ισχύει και έτσι.",
      observe:
        "Αν παίρνεις πάντα από την ίδια πλευρά, με πάρα πολλές εισαγωγές και διαγραφές το δέντρο γέρνει. Δες «Τι κάνουν πολλές διαγραφές» στη θεωρία.",
    }),
  },
  {
    id: "root",
    title: "Ποιος κρατά τη ρίζα",
    kind: "root",
    run: "root",
    view: () => ({
      title: "Ποιος κρατά τη ρίζα",
      badge: "Παγίδα",
      body: [
        "Εδώ η ρίζα, το **44**, έχει μόνο ένα παιδί. Το 71 γίνεται η νέα ρίζα, και η κλήση το **επιστρέφει**.",
        "Πάνω από τη ρίζα δεν υπάρχει γονιός για να το αποθηκεύσει. Αυτή η δουλειά είναι του καλούντος: `root = delete(root, x)`.",
      ],
      what: "Πάτα **Εκτέλεση**: στη δεύτερη κίνηση η επιστροφή αγνοείται και η μεταβλητή `root` δείχνει ακόμη στο 44. Στην τρίτη αποθηκεύεται.",
      why: "Η παράμετρος `n` είναι αντίγραφο του δείκτη. Ό,τι κι αν κάνει η μέθοδος μέσα της, η μεταβλητή του καλούντος δεν αλλάζει.",
      observe:
        "Το λάθος κρύβεται: σε όλους τους άλλους κόμβους η διαγραφή δουλεύει κανονικά. Φαίνεται μόνο όταν διαγράψεις μια ρίζα με λιγότερα από δύο παιδιά.",
    }),
  },
  {
    id: "mark",
    title: "Σημάδι αντί για αφαίρεση",
    kind: "mark",
    run: "mark",
    view: () => ({
      title: "Σημάδι αντί για αφαίρεση",
      badge: "Εναλλακτική",
      body: [
        "Υπάρχει και ο εύκολος δρόμος: άφησε τον κόμβο στη θέση του και **σημείωσέ** τον ως διαγραμμένο. Λέγεται **lazy deletion**, και το σημάδι *tombstone*.",
        "Καμία περίπτωση, κανένας δείκτης. Ο κόμβος συνεχίζει να δείχνει τον δρόμο προς τους άλλους.",
      ],
      what: "Πάτα **Εκτέλεση**: σημαδεύεται το 44. Μετά η αναζήτηση του 58 περνά από πάνω του, και η αναζήτηση του 44 απαντά false.",
      why: "Οι συγκρίσεις χρειάζονται την τιμή, όχι την εγγραφή. Όσο η τιμή μένει, κάθε αναζήτηση βρίσκει τη σωστή πλευρά.",
      observe:
        "Το κάνουν πολλές βάσεις: σημαδεύουν τη διαγραμμένη γραμμή και καθαρίζουν αργότερα, πολλές μαζί.",
    }),
  },
  {
    id: "cost",
    title: "Τι πληρώνει το σημάδι",
    kind: "cost",
    run: "two",
    line: "de-copy",
    view: () => ({
      title: "Τι πληρώνει το σημάδι",
      badge: "Σύνοψη",
      body: [
        `Ξεκινάμε με ${START} τιμές και διαγράφουμε μία μία. Μετά από ${MANY} διαγραφές, μια αναζήτηση διαβάζει κατά μέσο όρο **${dec(COSTS.removed[MANY])}** κόμβους με πραγματική αφαίρεση και **${dec(COSTS.marked[MANY])}** με σημάδι.`,
        "Κάθε πραγματική διαγραφή κοστίζει O(ύψος), όπως η αναζήτηση και η εισαγωγή.",
      ],
      what: `Μία στήλη για κάθε πλήθος διαγραφών, από 0 ως ${START - 1}. Πίσω το σημάδι, μπροστά η αφαίρεση, στην ίδια κλίμακα. Μέσος όρος από 60 τυχαία δέντρα.`,
      why: "Με σημάδι το δέντρο δεν μικραίνει ποτέ. Η αναζήτηση πληρώνει για όσες τιμές **πέρασαν** από το δέντρο, όχι για όσες είναι μέσα.",
      observe:
        "Καμία από τις δύο δεν εγγυάται μικρό ύψος. Αν το δέντρο ήταν αλυσίδα, μένει αλυσίδα. Αυτό το λύνουν τα ισορροπημένα δέντρα.",
    }),
  },
];

/** Execution context of step `k`. */
export function delCtx(k: number): DelCtx {
  const { kind, run, line } = DEL_STEPS[k];
  const { trace, after } = RUNS[run];
  const end = trace[trace.length - 1];
  return {
    kind,
    micro: line ? [] : trace,
    idle: line ? still(TREE) : after,
    counters: end.counters ?? {},
    line: line ?? end.line!,
    note: line ? undefined : end.message,
  };
}
/** prefix of a full code label (de-copy → de) */
export const prefixOf = (line: string) => line.split("-")[0];

export function deletionSearchText(): { title: string; text: string }[] {
  return DEL_STEPS.map((s, k) => {
    const v = s.view(delCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}
