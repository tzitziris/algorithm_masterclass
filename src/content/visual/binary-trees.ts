/**
 * Visual story of "Binary Trees": a tree of Greek letters is hung node by node,
 * walked, measured recursively and grown to fifteen nodes. The last steps show
 * that the same number of nodes can stand very low or very high.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  minHeight,
  statsOf,
  still,
  traceBuild,
  traceGrow,
  traceMeasure,
  traceShapes,
  traceWalk,
  type BTState,
} from "@/lib/algorithms/binary-trees/measure";
import {
  chain,
  fromSlots,
  inorderLayout,
  slotLayout,
  type Layout,
} from "@/lib/algorithms/trees/tree";
import type { Trace } from "@/lib/trace/types";

export type BTKind =
  | "build"
  | "leaves"
  | "depth"
  | "subtree"
  | "height"
  | "grow"
  | "sparse"
  | "chain"
  | "shapes"
  | "compare"
  | "recap";

export const LETTERS = "ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟ".split("");
const SEVEN = LETTERS.slice(0, 7);
const T3 = fromSlots(SEVEN.slice(0, 3));
export const T7 = fromSlots(SEVEN);
export const T15 = fromSlots(LETTERS);
/** seven nodes, one way down longer than the others */
export const UNEVEN = fromSlots(["Α", "Β", "Γ", "Δ", "Ε", null, "Ζ", null, null, "Η"]);
/** as tall as T15, with five nodes */
export const SPARSE = fromSlots(
  Array.from({ length: 15 }, (_, i) => ({ 0: "Α", 1: "Β", 2: "Γ", 6: "Δ", 14: "Ε" })[i] ?? null),
);
export const CHAIN = chain(SEVEN);

export const RUNS = {
  build: traceBuild([
    [null, "left", "Α"],
    ["Α", "left", "Β"],
    ["Α", "right", "Γ"],
  ]),
  leaves: traceBuild(
    [
      ["Β", "left", "Δ"],
      ["Β", "right", "Ε"],
      ["Γ", "left", "Ζ"],
      ["Γ", "right", "Η"],
    ],
    T3,
    true,
  ),
  depth: traceWalk(T7, ["left", "right"]),
  subtree: traceMeasure(T7, "size", "Β"),
  height: traceMeasure(UNEVEN, "height"),
  grow: traceGrow(LETTERS),
  sparse: traceMeasure(SPARSE, "height"),
  chain: traceWalk(CHAIN, Array(6).fill("left")),
  shapes: traceShapes([
    {
      tree: T7,
      message: "Όλα τα επίπεδα γεμάτα: είναι perfect, άρα και full, complete, balanced.",
    },
    {
      tree: fromSlots(["Α", "Β", "Γ", "Δ", "Ε", "Ζ"]),
      message:
        "Λείπει μόνο το τέλος του τελευταίου επιπέδου: complete. Ο «Γ» έχει ένα παιδί, άρα όχι full.",
    },
    {
      tree: fromSlots(["Α", "Β", "Γ", null, null, "Δ", "Ε"]),
      message: "Κάθε κόμβος έχει 0 ή 2 παιδιά: full. Το κενό είναι αριστερά, άρα όχι complete.",
    },
    {
      tree: fromSlots(["Α", "Β", "Γ", null, "Δ", "Ε"]),
      message: "Ούτε full ούτε complete. Τα ύψη όμως διαφέρουν το πολύ κατά 1: balanced.",
    },
    {
      tree: fromSlots(["Α", "Β", null, "Γ"]),
      message: "Αριστερά ύψος 1, δεξιά τίποτα (−1): ούτε balanced.",
    },
  ]),
};
type RunName = keyof typeof RUNS;

const LAYOUTS: Record<RunName, Layout> = {
  build: slotLayout(T3),
  leaves: slotLayout(T7),
  depth: slotLayout(T7),
  subtree: slotLayout(T7),
  height: slotLayout(UNEVEN),
  grow: slotLayout(T15),
  sparse: slotLayout(SPARSE),
  chain: inorderLayout(CHAIN),
  shapes: slotLayout(T7),
};
/** place every frame of a run where its final tree stands */
export const layoutFor = (run: RunName, s: BTState): Layout => {
  if (run === "chain") return LAYOUTS.chain;
  return slotLayout(s.tree, LAYOUTS[run].rows - 1);
};

/** heights for 1…32 nodes: one child everywhere, and every level full */
export const SIZES = 32;
export const HEIGHTS = {
  tall: Array.from({ length: SIZES }, (_, i) => i),
  low: Array.from({ length: SIZES }, (_, i) => minHeight(i + 1)),
};
export const num = (x: number) => x.toLocaleString("el-GR");
export const TABLE = [7, 1000, 1e6, 1e9].map((n) => ({ n, low: minHeight(n), tall: n - 1 }));

export interface BTCtx {
  kind: BTKind;
  run: RunName;
  micro: Trace<BTState>;
  idle: BTState;
  counters: Record<string, number>;
  line: string;
  note?: string;
}
export interface BTStep {
  id: string;
  title: string;
  kind: BTKind;
  run: RunName;
  line?: string;
  view(ctx: BTCtx): StepView;
}

export const BT_STEPS: BTStep[] = [
  {
    id: "build",
    title: "Ένας κόμβος, δύο δείκτες",
    kind: "build",
    run: "build",
    view: () => ({
      title: "Ένας κόμβος, δύο δείκτες",
      badge: "Δομή",
      body: [
        "Ο κόμβος μιας λίστας δείχνει σε έναν άλλον. Αν έχει **δύο** δείκτες, left και right, η λίστα γίνεται **δυαδικό δέντρο**.",
        "Ο «Α» είναι η **ρίζα**: κανείς δεν δείχνει σε αυτόν. Οι «Β» και «Γ» είναι τα **παιδιά** του, και ο «Α» ο **γονιός** τους.",
      ],
      what: "Πάτα **Εκτέλεση**: κάθε νέος κόμβος κρέμεται από έναν δείκτη που ήταν null.",
      why: "Με δύο δείκτες ανά κόμβο, κάθε βήμα προς τα κάτω είναι μια **επιλογή**. Από εκεί βγαίνει όλη η ταχύτητα των δέντρων.",
      observe:
        "Τα μικρά καλώδια κάτω από τους «Β» και «Γ» είναι οι δείκτες null. Ένα δέντρο με n κόμβους έχει πάντα n + 1 τέτοιους: εδώ 4.",
    }),
  },
  {
    id: "leaves",
    title: "Συνεχίζει να διακλαδίζεται",
    kind: "leaves",
    run: "leaves",
    view: () => ({
      title: "Συνεχίζει να διακλαδίζεται",
      badge: "Φύλλα",
      body: [
        "Κάθε παιδί μπορεί να έχει δύο δικά του παιδιά, και ούτω καθεξής. Το αριστερό και το δεξί ξεχωρίζουν: δεν είναι απλώς «πρώτο και δεύτερο».",
        "Κόμβος χωρίς παιδιά λέγεται **φύλλο**. Εδώ φύλλα είναι οι «Δ», «Ε», «Ζ» και «Η».",
      ],
      what: "Πάτα **Εκτέλεση**: τέσσερις κόμβοι κρέμονται από τους «Β» και «Γ», και στο τέλος ξεχωρίζουν τα φύλλα.",
      why: "Κάθε κόμβος εκτός από τη ρίζα έχει **έναν** γονιό. Γι' αυτό n κόμβοι συνδέονται πάντα με n − 1 ακμές, και δεν υπάρχουν κύκλοι.",
      observe: "Κάθε δρόμος από τη ρίζα προς τα κάτω τελειώνει σε φύλλο.",
    }),
  },
  {
    id: "depth",
    title: "Βάθος ενός κόμβου",
    kind: "depth",
    run: "depth",
    view: () => ({
      title: "Βάθος ενός κόμβου",
      badge: "Μέτρηση",
      body: [
        "Για να φτάσουμε στον «Ε» ξεκινάμε από τη ρίζα: αριστερά στον «Β», μετά δεξιά. Δύο ακμές, άρα **βάθος 2**.",
        "Η ρίζα έχει βάθος 0. Στο διάγραμμα, το βάθος είναι το ράφι όπου στέκεται ο κόμβος.",
      ],
      what: "Πάτα **Εκτέλεση**: ακολουθούμε τις οδηγίες «αριστερά, δεξιά».",
      why: "Δεν υπάρχει πρόσβαση με αριθμό θέσης, όπως στον πίνακα. Κάθε κόμβος κοστίζει όσο το βάθος του.",
      observe:
        "Ο δρόμος από τη ρίζα ως έναν κόμβο είναι **μοναδικός**. Οι οδηγίες είναι σαν τη διεύθυνσή του.",
    }),
  },
  {
    id: "subtree",
    title: "Δέντρα μέσα σε δέντρα",
    kind: "subtree",
    run: "subtree",
    view: (c) => ({
      title: "Δέντρα μέσα σε δέντρα",
      badge: "Αναδρομή",
      body: [
        "Ο «Β» με ό,τι έχει από κάτω είναι και αυτός ένα δέντρο: ένα **υποδέντρο**. Κάθε κόμβος είναι ρίζα του δικού του.",
        "Γι' αυτό ο κώδικας των δέντρων είναι αναδρομικός. Πόσους κόμβους έχει ο «Β»; Έναν, και όσους έχουν τα παιδιά του: 1 + 1 + 1 = **3**.",
      ],
      what: "Πάτα **Εκτέλεση**: η ερώτηση κατεβαίνει, η απάντηση ανεβαίνει. Στη γωνία κάθε κόμβου μένει ό,τι επέστρεψε η κλήση του.",
      why: "Το null παιδί είναι το base case: 0 κόμβοι. Χωρίς αυτό θα χρειαζόταν έλεγχος πριν από κάθε κλήση.",
      observe: `Έγιναν ${c.counters.calls} κλήσεις για 3 κόμβους: μία για κάθε κόμβο και μία για κάθε null. Το κόστος είναι O(n).`,
    }),
  },
  {
    id: "height",
    title: "Ύψος του δέντρου",
    kind: "height",
    run: "height",
    view: (c) => ({
      title: "Ύψος του δέντρου",
      badge: "Αναδρομή",
      body: [
        "Το **ύψος** είναι ο μακρύτερος δρόμος προς τα κάτω, μετρημένος σε ακμές. Εδώ 3, από τη ρίζα ως τον «Η».",
        "Κάθε κόμβος ρωτά τα δύο παιδιά του, κρατά το **μεγαλύτερο** ύψος και προσθέτει 1.",
      ],
      what: `Πάτα **Εκτέλεση**: ${c.counters.calls} κλήσεις. Βιολετί είναι οι κλήσεις που περιμένουν απάντηση.`,
      why: "Το κενό δέντρο επιστρέφει −1, ώστε ένα φύλλο να βγαίνει 1 + max(−1, −1) = 0. Κάποια βιβλία μετρούν κόμβους αντί για ακμές, και παίρνουν ένα παραπάνω.",
      observe:
        "Οι ανοιχτές κλήσεις είναι πάντα ένας δρόμος από τη ρίζα. Άρα η αναδρομή χρειάζεται μνήμη στοίβας ανάλογη με το ύψος, όχι με το n.",
    }),
  },
  {
    id: "grow",
    title: "Πόσα χωράνε",
    kind: "grow",
    run: "grow",
    view: () => ({
      title: "Πόσα χωράνε",
      badge: "2, 4, 8, …",
      body: [
        "Κάθε επίπεδο χωρά διπλάσιους κόμβους από το προηγούμενο: 1, 2, 4, 8. Με ύψος 3 χωράνε 15, με ύψος 20 πάνω από δύο εκατομμύρια.",
        "Αντίστροφα: n κόμβοι χωράνε σε ύψος περίπου **log₂ n**.",
      ],
      what: "Πάτα **Εκτέλεση**: σε κάθε βήμα γεμίζει ένα ολόκληρο επίπεδο.",
      why: "Το άθροισμα 1 + 2 + 4 + … + 2^h είναι 2^(h+1) − 1. Το τελευταίο επίπεδο έχει πάντα έναν κόμβο παραπάνω από όλα τα προηγούμενα μαζί.",
      observe: "Στο γεμάτο δέντρο οι μισοί κόμβοι είναι φύλλα. Εδώ 8 από τους 15.",
      callout: {
        title: "Κράτα το",
        text: "Ένα εκατομμύριο στοιχεία, το πολύ 19 βήματα από τη ρίζα, αρκεί το δέντρο να είναι γεμάτο.",
      },
    }),
  },
  {
    id: "sparse",
    title: "Όχι πάντα γεμάτο",
    kind: "sparse",
    run: "sparse",
    view: () => ({
      title: "Όχι πάντα γεμάτο",
      badge: "Προσοχή",
      body: [
        "«Δυαδικό» σημαίνει **το πολύ** δύο παιδιά. Αυτό εδώ έχει 5 κόμβους, και το ίδιο ύψος με το προηγούμενο των 15.",
        "Οι διακεκομμένες θέσεις είναι όσες έμειναν άδειες.",
      ],
      what: "Πάτα **Εκτέλεση**: το ύψος βγαίνει 3, από έναν μόνο μακρύ δρόμο.",
      why: "Το ύψος το ορίζει ο βαθύτερος κόμβος. Ένας μόνο μακρύς δρόμος αρκεί, όσο ρηχά κι αν είναι όλα τα άλλα.",
      observe:
        "Το αριστερό παιδί της ρίζας έχει ύψος 0 και το δεξί 2. Τέτοιες διαφορές θα μας απασχολήσουν στα Balanced Trees.",
    }),
  },
  {
    id: "chain",
    title: "Όταν γίνεται λίστα",
    kind: "chain",
    run: "chain",
    view: (c) => ({
      title: "Όταν γίνεται λίστα",
      badge: "Χειρότερη περίπτωση",
      body: [
        "Οι ίδιοι 7 κόμβοι, με ένα παιδί ο καθένας. Είναι έγκυρο δυαδικό δέντρο, αλλά στην πράξη μια **συνδεδεμένη λίστα**.",
        `Ο τελευταίος απέχει ${c.counters.edges} βήματα από τη ρίζα. Στο γεμάτο δέντρο των 7, κανένας δεν απέχει πάνω από 2.`,
      ],
      what: "Πάτα **Εκτέλεση**: κατεβαίνουμε ως το τέλος, χωρίς καμία επιλογή στον δρόμο.",
      why: "Ύψος n − 1 αντί για log₂ n. Κάθε πράξη που κοστίζει «όσο το ύψος» γίνεται από O(log n) σε O(n).",
      observe:
        "Και η αναδρομή κινδυνεύει: σε μια αλυσίδα με 100.000 κόμβους, ένα απλό `height` μπορεί να πετάξει StackOverflowError.",
    }),
  },
  {
    id: "shapes",
    title: "Τα ονόματα των σχημάτων",
    kind: "shapes",
    run: "shapes",
    view: () => ({
      title: "Τα ονόματα των σχημάτων",
      badge: "Ορολογία",
      body: [
        "**Full**: κάθε κόμβος έχει 0 ή 2 παιδιά. **Complete**: όλα τα επίπεδα γεμάτα, και το τελευταίο γεμίζει από αριστερά. **Perfect**: όλα γεμάτα.",
        "**Balanced**: σε κάθε κόμβο, τα ύψη των δύο παιδιών διαφέρουν το πολύ κατά 1.",
      ],
      what: "Πάτα **Εκτέλεση**: πέντε δέντρα στη σειρά. Στο πάνελ, ποιοι ορισμοί ισχύουν για το καθένα.",
      why: "Κάθε όρος εξυπηρετεί κάτι. Το complete χωρά σε πίνακα χωρίς κενά, το balanced εγγυάται ύψος O(log n).",
      observe:
        "Το full δεν εγγυάται χαμηλό ύψος. Ένα δέντρο όπου μόνο το δεξί παιδί συνεχίζει είναι full και ψηλό.",
    }),
  },
  {
    id: "compare",
    title: "Ίδιοι κόμβοι, άλλο ύψος",
    kind: "compare",
    run: "chain",
    line: "mh-loop",
    view: () => ({
      title: "Ίδιοι κόμβοι, άλλο ύψος",
      badge: "log n ή n",
      body: [
        `Από 1 ως ${SIZES} κόμβους. Πίσω, το ύψος της αλυσίδας. Μπροστά, το ύψος του πιο χαμηλού δέντρου.`,
        `Στους ${SIZES} κόμβους: **${HEIGHTS.tall.at(-1)}** έναντι **${HEIGHTS.low.at(-1)}**. Κάθε άλλο δυαδικό δέντρο βρίσκεται κάπου ανάμεσα.`,
      ],
      what: "Δύο σειρές στην ίδια κλίμακα. Οι αριθμοί κάτω από τις στήλες είναι το πλήθος των κόμβων.",
      why: "Η μπροστινή σειρά ανεβαίνει μόνο όταν γεμίσει ένα επίπεδο: στους 2, 4, 8, 16 και 32 κόμβους. Κάθε φορά το επόμενο σκαλί θέλει διπλάσιους.",
      observe:
        "Το ύψος δεν εξαρτάται από το ποιοι είναι οι κόμβοι, αλλά από το πώς τους κρέμασες. Στα επόμενα μαθήματα η σειρά εισαγωγής θα το αποφασίζει.",
    }),
  },
  {
    id: "recap",
    title: "Τι να θυμάσαι",
    kind: "recap",
    run: "grow",
    line: "ht-done",
    view: () => ({
      title: "Τι να θυμάσαι",
      badge: "Σύνοψη",
      body: [
        "**Βάθος** μετράς από τη ρίζα προς τα κάτω. **Ύψος** μετράς από τα φύλλα προς τα πάνω. Το ύψος του δέντρου είναι το μεγαλύτερο βάθος.",
        "Σχεδόν κάθε συνάρτηση σε δέντρο έχει το ίδιο σχήμα: **null** → base case, ρώτα αριστερά, ρώτα δεξιά, συνδύασε.",
      ],
      what: "Στο πάνελ, το μικρότερο και το μεγαλύτερο ύψος για μερικά πλήθη κόμβων.",
      why: "Το κόστος των περισσότερων πράξεων είναι ανάλογο του ύψους. Άρα η ερώτηση για κάθε δέντρο είναι: πόσο ψηλό μπορεί να γίνει;",
      observe:
        "Ως τώρα οι τιμές μπήκαν όπου να 'ναι. Μόλις τους δώσουμε κανόνα, το δέντρο θα αρχίσει να ψάχνει.",
    }),
  },
];

/** Execution context of step `k`. */
export function btCtx(k: number): BTCtx {
  const { kind, run, line } = BT_STEPS[k];
  const { trace, after } = RUNS[run];
  const end = trace[trace.length - 1];
  return {
    kind,
    run,
    micro: line ? [] : trace,
    idle: line ? still(after.tree) : after,
    counters: end.counters ?? {},
    line: line ?? end.line!,
    note: line ? undefined : end.message,
  };
}
export { statsOf };

/** prefix of a full code label (ht-done → ht) */
export const prefixOf = (line: string) => line.split("-")[0];

export function btSearchText(): { title: string; text: string }[] {
  return BT_STEPS.map((s, k) => {
    const v = s.view(btCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}
