/**
 * Visual story of "Tree Traversals": one walk passes by every node three times,
 * and each order is one of those moments. Then a queue and a stack replace the
 * recursion, and two orders are put to work: evaluating an expression and
 * rebuilding a tree.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  infix,
  orderOf,
  peaks,
  traceAround,
  traceDepth,
  traceEval,
  traceLoop,
  traceRebuild,
  type TTRun,
  type TTState,
} from "@/lib/algorithms/tree-traversals/walks";
import { fromSlots, slotLayout, type Layout } from "@/lib/algorithms/trees/tree";
import type { Trace } from "@/lib/trace/types";

export type TTKind =
  | "around"
  | "pre"
  | "in"
  | "post"
  | "all"
  | "level"
  | "stack"
  | "memory"
  | "eval"
  | "rebuild"
  | "recap";

export const TREE = fromSlots("ΑΒΓΔΕΖΗ".split(""));
export const EXPRESSION = fromSlots(["·", "+", "−", "3", "4", "7", "2"]);
const pre = orderOf(TREE, "pre");
const inn = orderOf(TREE, "in");
const post = orderOf(TREE, "post");
const level = orderOf(TREE, "level");
export const ORDERS = { pre, in: inn, post, level };

export const RUNS = {
  around: traceAround(TREE),
  pre: traceDepth(TREE, "pre"),
  in: traceDepth(TREE, "in"),
  post: traceDepth(TREE, "post"),
  all: traceAround(TREE, true),
  level: traceLoop(TREE, "queue"),
  stack: traceLoop(TREE, "stack"),
  eval: traceEval(EXPRESSION),
  rebuild: traceRebuild(pre, inn)!,
} satisfies Record<string, TTRun>;
type RunName = keyof typeof RUNS;

export const CELLS = Object.keys(TREE.nodes).length;
/** every tree of the story has the same seven places */
export const layoutOf = (s: TTState): Layout => slotLayout(s.tree, 2);

/** nodes waiting at most, in perfect trees of height 0…7 */
export const PEAKS = Array.from({ length: 8 }, (_, h) => peaks(h));
export const BIG = peaks(9);
export const num = (x: number) => x.toLocaleString("el-GR");
const value = RUNS.eval.after.values["·"];
const text = (xs: string[]) => xs.join(" ");

export interface TTCtx {
  kind: TTKind;
  micro: Trace<TTState>;
  idle: TTState;
  counters: Record<string, number>;
  line: string;
  note?: string;
}
export interface TTStep {
  id: string;
  title: string;
  kind: TTKind;
  run: RunName;
  line?: string;
  view(ctx: TTCtx): StepView;
}

export const TT_STEPS: TTStep[] = [
  {
    id: "around",
    title: "Ένας περίπατος, τρία περάσματα",
    kind: "around",
    run: "around",
    view: (c) => ({
      title: "Ένας περίπατος, τρία περάσματα",
      badge: "Πρόβλημα",
      body: [
        "Μια λίστα έχει μία προφανή σειρά ανάγνωσης. Ένα δέντρο όχι: σε κάθε κόμβο υπάρχουν δύο δρόμοι. **Διάσχιση** είναι ένας κανόνας που επισκέπτεται κάθε κόμβο ακριβώς μία φορά.",
        "Ας περπατήσουμε γύρω από το δέντρο, πάντα πρώτα αριστερά. Από κάθε κόμβο περνάμε **τρεις** φορές: πριν από τα παιδιά του, ανάμεσα, και μετά.",
      ],
      what: "Πάτα **Εκτέλεση**: το νούμερο στη γωνία κάθε κόμβου μετρά πόσες φορές περάσαμε.",
      why: "Η αναδρομή κάνει αυτόν τον περίπατο από μόνη της. Μένει να αποφασίσουμε σε ποιο από τα τρία περάσματα «μετρά» ο κόμβος.",
      observe: `Έγιναν ${c.counters.passes} περάσματα για ${CELLS} κόμβους. Ακόμη και ένα φύλλο έχει τρία, το ένα αμέσως μετά το άλλο.`,
    }),
  },
  {
    id: "pre",
    title: "Pre-order: ο κόμβος πρώτα",
    kind: "pre",
    run: "pre",
    view: () => ({
      title: "Pre-order: ο κόμβος πρώτα",
      badge: "Κόμβος, Α, Δ",
      body: [
        "Ο κόμβος μετρά στο **πρώτο** πέρασμα, πριν από τα παιδιά του. Κάθε γονιός βγαίνει πριν από όλους τους απογόνους του.",
        `Σειρά: **${text(pre)}**.`,
      ],
      what: "Πάτα **Εκτέλεση**: ο κόμβος γράφεται στο μπροστινό ράφι μόλις φτάσουμε σε αυτόν.",
      why: "Χρήσιμο όταν ο γονιός πρέπει να υπάρχει πριν από τα παιδιά: αντίγραφο ενός δέντρου, αποθήκευση σε αρχείο, εμφάνιση μενού με εσοχές.",
      observe:
        "Η ρίζα είναι πάντα πρώτη. Αμέσως μετά ακολουθεί ολόκληρο το αριστερό υποδέντρο, και μετά ολόκληρο το δεξί.",
    }),
  },
  {
    id: "in",
    title: "In-order: ανάμεσα στα παιδιά",
    kind: "in",
    run: "in",
    view: () => ({
      title: "In-order: ανάμεσα στα παιδιά",
      badge: "Α, κόμβος, Δ",
      body: [
        "Ο ίδιος περίπατος. Τώρα ο κόμβος μετρά στο **δεύτερο** πέρασμα, όταν έχει τελειώσει το αριστερό υποδέντρο.",
        `Σειρά: **${text(inn)}**. Είναι η **σκιά** του δέντρου: ό,τι βλέπεις αν το κοιτάξεις από πάνω, από αριστερά προς τα δεξιά.`,
      ],
      what: "Πάτα **Εκτέλεση**: κάθε κόμβος γράφεται ακριβώς κάτω από τη στήλη του.",
      why: "Σε ένα δυαδικό δέντρο αναζήτησης, αριστερά είναι τα μικρότερα και δεξιά τα μεγαλύτερα. Εκεί το in-order δίνει τις τιμές ταξινομημένες, όπως η διάσχιση ενός `TreeMap`.",
      observe:
        "Ο πρώτος δεν είναι η ρίζα, αλλά ο πιο αριστερός κόμβος. Μέχρι να τον φτάσουμε, οι «Α» και «Β» περιμένουν.",
    }),
  },
  {
    id: "post",
    title: "Post-order: ο κόμβος τελευταίος",
    kind: "post",
    run: "post",
    view: () => ({
      title: "Post-order: ο κόμβος τελευταίος",
      badge: "Α, Δ, κόμβος",
      body: [
        "Ο κόμβος μετρά στο **τρίτο** πέρασμα, όταν έχουν τελειώσει και τα δύο υποδέντρα του.",
        `Σειρά: **${text(post)}**. Τα παιδιά βγαίνουν πάντα πριν από τον γονιό, και η ρίζα τελευταία.`,
      ],
      what: "Πάτα **Εκτέλεση**: βιολετί μένουν όσοι κόμβοι περιμένουν τα παιδιά τους.",
      why: "Χρήσιμο όταν η απάντηση του γονιού χρειάζεται τις απαντήσεις των παιδιών: μέγεθος, ύψος, συνολικός χώρος ενός φακέλου, διαγραφή από κάτω προς τα πάνω.",
      observe:
        "Το `size` και το `height` του προηγούμενου μαθήματος ήταν post-order, χωρίς να το πούμε.",
    }),
  },
  {
    id: "all",
    title: "Και οι τρεις μαζί",
    kind: "all",
    run: "all",
    view: () => ({
      title: "Και οι τρεις μαζί",
      badge: "Ένας περίπατος",
      body: [
        "Ένας μόνο περίπατος γεμίζει και τα τρία ράφια. Το πρώτο πέρασμα γράφει στο pre-order, το δεύτερο στο in-order, το τρίτο στο post-order.",
        "Τα φύλλα «Δ», «Ε», «Ζ», «Η» εμφανίζονται με την **ίδια** σειρά και στα τρία. Αλλάζει μόνο πότε μπαίνουν οι γονείς.",
      ],
      what: "Πάτα **Εκτέλεση**: κάθε βήμα προσθέτει έναν κόμβο σε ένα από τα τρία ράφια.",
      why: "Στον κώδικα, η διαφορά των τριών είναι η θέση μίας γραμμής. Ο χρόνος είναι ίδιος, O(n), και η μνήμη επίσης, O(ύψος).",
      observe:
        "Και οι τρεις λέγονται **κατά βάθος** (depth-first): εξαντλούν έναν κλάδο πριν πιάσουν τον επόμενο.",
    }),
  },
  {
    id: "level",
    title: "Level-order: με ουρά",
    kind: "level",
    run: "level",
    view: () => ({
      title: "Level-order: με ουρά",
      badge: "Κατά πλάτος",
      body: [
        "Η τέταρτη σειρά δεν ακολουθεί τους κλάδους. Διαβάζει το δέντρο σαν σελίδα: πρώτα η ρίζα, μετά όλο το επόμενο επίπεδο, από αριστερά προς τα δεξιά.",
        `Σειρά: **${text(level)}**. Η αναδρομή δεν βοηθά εδώ. Χρειάζεται μια **ουρά** με όσους ανακαλύψαμε και περιμένουν.`,
      ],
      what: "Πάτα **Εκτέλεση**: βγαίνει ο πρώτος της ουράς, και τα παιδιά του μπαίνουν στο τέλος της.",
      why: "Η ουρά είναι FIFO. Οι κόμβοι βάθους 1 μπήκαν πριν από τους κόμβους βάθους 2, άρα θα βγουν και πριν από αυτούς.",
      observe:
        "Η ουρά έχει κάθε στιγμή κόμβους από το πολύ δύο διαδοχικά επίπεδα. Έτσι βρίσκεις πρώτα ό,τι είναι πιο **κοντά** στη ρίζα.",
    }),
  },
  {
    id: "stack",
    title: "Άλλαξε την ουρά με στοίβα",
    kind: "stack",
    run: "stack",
    view: () => ({
      title: "Άλλαξε την ουρά με στοίβα",
      badge: "Χωρίς αναδρομή",
      body: [
        "Ο ίδιος βρόχος, με στοίβα αντί για ουρά. Τώρα βγαίνει πάντα ο **τελευταίος** που μπήκε, και το αποτέλεσμα είναι pre-order.",
        "Το δεξί παιδί μπαίνει πρώτο, για να βγει πρώτο το αριστερό.",
      ],
      what: "Πάτα **Εκτέλεση**: η κορυφή της στοίβας είναι το δεξί άκρο του ραφιού.",
      why: "Η αναδρομή είχε ήδη μια στοίβα: τις κλήσεις που περιμένουν. Εδώ την κρατάμε μόνοι μας, στο heap, και ένα πολύ ψηλό δέντρο δεν προκαλεί `StackOverflowError`.",
      observe:
        "Δύο αλγόριθμοι, μία αλλαγή: από πού βγάζεις τον επόμενο. Την ίδια ιδέα θα ξαναδούμε στους γράφους, ως BFS και DFS.",
    }),
  },
  {
    id: "memory",
    title: "Πόσοι περιμένουν;",
    kind: "memory",
    run: "level",
    line: "lv-push",
    view: () => ({
      title: "Πόσοι περιμένουν;",
      badge: "Μνήμη",
      body: [
        "Χρόνος ίδιος, O(n). Η μνήμη όχι. Σε γεμάτο δέντρο η ουρά φτάνει να κρατά ολόκληρο το **τελευταίο επίπεδο**, δηλαδή τους μισούς κόμβους. Η στοίβα κρατά λίγους ανά επίπεδο.",
        `Με ύψος 7 και ${num(PEAKS[7].nodes)} κόμβους: ως **${PEAKS[7].queue}** στην ουρά, ως **${PEAKS[7].stack}** στη στοίβα.`,
      ],
      what: "Μία στήλη για κάθε ύψος, από 0 ως 7. Πίσω η ουρά, μπροστά η στοίβα, στην ίδια κλίμακα.",
      why: "Η ουρά μεγαλώνει με το **πλάτος** του δέντρου, η στοίβα με το **ύψος** του.",
      observe:
        "Σε αλυσίδα γίνεται το αντίθετο για την αναδρομή: η ουρά έχει πάντα έναν κόμβο, ενώ οι κλήσεις που περιμένουν φτάνουν τις n.",
    }),
  },
  {
    id: "eval",
    title: "Post-order στην πράξη",
    kind: "eval",
    run: "eval",
    view: () => ({
      title: "Post-order στην πράξη",
      badge: "Αριθμητική έκφραση",
      body: [
        `Το δέντρο της έκφρασης **${infix(EXPRESSION)}**. Τα φύλλα είναι αριθμοί, οι υπόλοιποι κόμβοι πράξεις.`,
        `Μια πράξη μπορεί να γίνει μόνο όταν ξέρουμε και τα δύο παιδιά της: αυτό είναι το post-order. Αποτέλεσμα: **${value}**.`,
      ],
      what: "Πάτα **Εκτέλεση**: η τιμή κάθε υποδέντρου μένει στη γωνία του.",
      why: "Έτσι δουλεύουν οι μεταγλωττιστές και η `SpEL` του Spring: πρώτα το κείμενο γίνεται δέντρο, μετά το δέντρο υπολογίζεται από κάτω προς τα πάνω.",
      observe: `Στο ράφι εξόδου σχηματίζεται το ${text(RUNS.eval.after.visited)}: η ίδια έκφραση σε postfix μορφή, που δεν χρειάζεται καθόλου παρενθέσεις.`,
    }),
  },
  {
    id: "rebuild",
    title: "Ξαναχτίσε το δέντρο",
    kind: "rebuild",
    run: "rebuild",
    view: () => ({
      title: "Ξαναχτίσε το δέντρο",
      badge: "Pre + In",
      body: [
        "Έχουμε μόνο δύο λίστες, το pre-order και το in-order. Φτάνουν για να βγει **ένα** δέντρο.",
        "Ο πρώτος του pre-order είναι η ρίζα. Στο in-order, ό,τι βρίσκεται αριστερά της είναι το αριστερό υποδέντρο και ό,τι βρίσκεται δεξιά της το δεξί. Μετά το ίδιο για κάθε μέρος.",
      ],
      what: "Πάτα **Εκτέλεση**: βιολετί είναι το κομμάτι του in-order όπου ανήκει ο επόμενος κόμβος.",
      why: "Το pre-order λέει **ποιος** είναι ρίζα, το in-order **πού** χωρίζουν τα δύο υποδέντρα. Καθένα μόνο του ταιριάζει σε πολλά δέντρα.",
      observe:
        "Με ένα map από τιμή σε θέση, κάθε κόμβος βρίσκεται στο in-order σε O(1), και όλο το χτίσιμο κοστίζει O(n).",
    }),
  },
  {
    id: "recap",
    title: "Ποια σειρά, πότε",
    kind: "recap",
    run: "all",
    line: "wa-1",
    view: () => ({
      title: "Ποια σειρά, πότε",
      badge: "Σύνοψη",
      body: [
        "Ρώτα τι χρειάζεται ο κόμβος. Τίποτα από τα παιδιά του; **Pre-order**. Τις απαντήσεις τους; **Post-order**. Ταξινομημένη σειρά σε δέντρο αναζήτησης; **In-order**.",
        "Θέλεις επίπεδα, ή ό,τι είναι πιο κοντά στη ρίζα; **Level-order**, με ουρά.",
      ],
      what: "Στο πάνελ, οι τέσσερις σειρές του ίδιου δέντρου δίπλα δίπλα.",
      why: "Και οι τέσσερις επισκέπτονται κάθε κόμβο μία φορά, O(n). Διαλέγεις με βάση τη σειρά και τη μνήμη, όχι τον χρόνο.",
      observe:
        "Το πρόθεμα αναφέρεται στον **κόμβο**: pre πριν, in ανάμεσα, post μετά. Το αριστερό παιδί προηγείται πάντα του δεξιού.",
    }),
  },
];

/** Execution context of step `k`. */
export function ttCtx(k: number): TTCtx {
  const { kind, run, line } = TT_STEPS[k];
  const { trace, after } = RUNS[run];
  const end = trace[trace.length - 1];
  return {
    kind,
    micro: line ? [] : trace,
    idle: line ? { ...after, current: undefined, pass: undefined, passes: {}, path: [] } : after,
    counters: end.counters ?? {},
    line: line ?? end.line!,
    note: line ? undefined : end.message,
  };
}

/** prefix of a full code label (io-visit → io) */
export const prefixOf = (line: string) => line.split("-")[0];

export function ttSearchText(): { title: string; text: string }[] {
  return TT_STEPS.map((s, k) => {
    const v = s.view(ttCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}
