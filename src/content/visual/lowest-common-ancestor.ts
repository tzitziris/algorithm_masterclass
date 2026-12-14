/**
 * Visual story of "Lowest Common Ancestor": the question, the ancestors, two
 * ways that climb, two ways that start from the root, the two cases that trip
 * people up, and the shortcut of a search tree.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  ancestorsOf,
  costs,
  lcaOf,
  traceAncestors,
  traceClimb,
  traceDown,
  traceFirstCommon,
  traceReport,
  traceSearchTree,
  type LCARun,
  type LCAState,
} from "@/lib/algorithms/lowest-common-ancestor/lca";
import { fromSlots, inorderLayout, type Layout, type Tree } from "@/lib/algorithms/trees/tree";
import type { Trace } from "@/lib/trace/types";

export type LCAKind =
  | "problem"
  | "ancestors"
  | "first"
  | "climb"
  | "down"
  | "report"
  | "above"
  | "missing"
  | "safe"
  | "search"
  | "cost";

const shape = (xs: string[]) => {
  const [a, b, c, d, e, f, g, h, i] = xs;
  return fromSlots([a, b, c, d, e, f, g, null, null, h, i]);
};
/** nine nodes on four levels, so that two nodes can have different depths */
export const TREE: Tree = shape("ΑΒΓΔΕΖΗΘΙ".split(""));
/** the same shape with values in search-tree order */
export const SEARCH: Tree = shape("60 20 80 10 40 70 90 30 50".split(" "));
export const SIZE = Object.keys(TREE.nodes).length;
/** a name that is not in the tree */
export const MISSING = "Ω";

export const RUNS = {
  ancestors: traceAncestors(TREE, "Ι"),
  first: traceFirstCommon(TREE, "Δ", "Ι"),
  climb: traceClimb(TREE, "Ι", "Η"),
  down: traceDown(TREE, "Θ", "Ι"),
  report: traceReport(TREE, "Δ", "Ι"),
  above: traceReport(TREE, "Β", "Ι"),
  missing: traceReport(TREE, "Β", MISSING),
  safe: traceReport(TREE, "Β", MISSING, true),
  search: traceSearchTree(SEARCH, "30", "50"),
} satisfies Record<string, LCARun>;
type RunName = keyof typeof RUNS;

export const layoutOf = (s: LCAState): Layout => inorderLayout(s.tree);

/** nodes read for the two last leaves, in perfect trees of height 1…7 */
export const COSTS = Array.from({ length: 7 }, (_, k) => costs(k + 1));
const BIG = COSTS[COSTS.length - 1];
/** how many nodes (or moves) a whole run took */
export const total = (run: LCARun, name = "looked") => run.trace.at(-1)?.counters?.[name] ?? 0;
const text = (xs: string[]) => xs.join(", ");
const up = (id: string) => ancestorsOf(TREE, id);

export interface LCACtx {
  kind: LCAKind;
  micro: Trace<LCAState>;
  idle: LCAState;
  counters: Record<string, number>;
  line: string;
  note?: string;
}
export interface LCAStep {
  id: string;
  title: string;
  kind: LCAKind;
  run: RunName;
  /** no run: show this line and a still picture */
  line?: string;
  view(ctx: LCACtx): StepView;
}

export const LCA_STEPS: LCAStep[] = [
  {
    id: "problem",
    title: "Πού ενώνονται δύο δρόμοι",
    kind: "problem",
    run: "first",
    line: "fc-hit",
    view: () => ({
      title: "Πού ενώνονται δύο δρόμοι",
      badge: "Πρόβλημα",
      body: [
        "Δύο αρχεία βρίσκονται σε διαφορετικούς φακέλους. Ποιος είναι ο **μικρότερος** φάκελος που τα περιέχει και τα δύο; Δύο υπάλληλοι: ποιος είναι ο πιο κοντινός κοινός προϊστάμενος;",
        "Είναι η ίδια ερώτηση. Ο **χαμηλότερος κοινός πρόγονος** (lowest common ancestor, LCA) δύο κόμβων p και q.",
      ],
      what: "Βιολετί είναι οι δύο κόμβοι της ερώτησης: p = «Δ» και q = «Ι». Βρες με το μάτι την απάντηση πριν προχωρήσεις.",
      why: "Το μάτι ακολουθεί τις γραμμές και από τους δύο προς τα πάνω. Ένας κόμβος όμως ξέρει μόνο τα παιδιά του, οπότε ο αλγόριθμος χρειάζεται ένα σχέδιο.",
      observe:
        "Χαμηλότερος σημαίνει **πιο μακριά από τη ρίζα**. Η ρίζα είναι πάντα κοινός πρόγονος, αλλά σπάνια ο χαμηλότερος.",
    }),
  },
  {
    id: "ancestors",
    title: "Πρόγονοι ενός κόμβου",
    kind: "ancestors",
    run: "ancestors",
    view: () => ({
      title: "Πρόγονοι ενός κόμβου",
      badge: "Έννοια",
      body: [
        `Πρόγονοι είναι όλοι οι κόμβοι στον δρόμο ως τη ρίζα. Για τον «Ι»: **${text(up("Ι"))}**.`,
        "Κατά σύμβαση, κάθε κόμβος είναι **και πρόγονος του εαυτού του**. Θα το χρειαστούμε σε λίγο.",
      ],
      what: "Πάτα **Εκτέλεση**: ανεβαίνουμε ένα ράφι τη φορά, και κάθε κόμβος γράφεται μπροστά.",
      why: "Προς τα πάνω δεν υπάρχει επιλογή: κάθε κόμβος έχει έναν μόνο γονιό. Γι' αυτό ο δρόμος είναι ένας, και έχει το πολύ ύψος + 1 κόμβους.",
      observe:
        "Εδώ υποθέτουμε ότι κάθε κόμβος έχει και πεδίο `parent`. Στο βήμα 5 θα κάνουμε χωρίς αυτό.",
    }),
  },
  {
    id: "first",
    title: "Ο πρώτος κοινός",
    kind: "first",
    run: "first",
    view: () => ({
      title: "Ο πρώτος κοινός",
      badge: "Με σύνολο",
      body: [
        `Πρόγονοι του «Δ»: **${text(up("Δ"))}**. Του «Ι»: **${text(up("Ι"))}**. Κοινοί είναι οι «Β» και «Α».`,
        "Ανεβαίνοντας από τον «Ι», ο **πρώτος** που ανήκει και στους δύο είναι ο «Β». Ο «Α» είναι κι αυτός κοινός, αλλά πιο ψηλά.",
      ],
      what: "Πάτα **Εκτέλεση**: πρώτα μαζεύονται οι πρόγονοι του p στο ράφι. Μετά ανεβαίνει ο q μέχρι να βρει κάποιον από αυτούς.",
      why: "Από τον πρώτο κοινό και πάνω ο δρόμος είναι ο ίδιος για τους δύο. Άρα ο πρώτος που συναντάμε είναι και ο χαμηλότερος.",
      observe:
        "Χρόνος O(ύψος), αλλά και μνήμη O(ύψος) για το σύνολο. Στο επόμενο βήμα η μνήμη φεύγει.",
    }),
  },
  {
    id: "climb",
    title: "Στο ίδιο ράφι, μαζί",
    kind: "climb",
    run: "climb",
    view: (c) => ({
      title: "Στο ίδιο ράφι, μαζί",
      badge: "Χωρίς μνήμη",
      body: [
        "Αν οι δύο βρίσκονται στο **ίδιο βάθος**, μπορούν να ανεβαίνουν μαζί, ένα ράφι τη φορά. Θα φτάσουν στον κοινό πρόγονο την ίδια στιγμή.",
        "Αν όχι, ανεβαίνει πρώτα μόνος του ο πιο βαθύς, μέχρι να ισοφαρίσει.",
      ],
      what: "Πάτα **Εκτέλεση**: ο p ξεκινά από τον «Ι» και ο q από τον «Η», ένα ράφι πιο ψηλά.",
      why: "Πάνω από τον κοινό πρόγονο ο δρόμος είναι κοινός, άρα όλη η διαφορά βάθους βρίσκεται από κάτω του. Μόλις τη σβήσουμε, απέχουν το ίδιο.",
      observe: `Έγιναν ${c.counters.moves} ανεβάσματα και χρειάστηκαν μόνο δύο δείκτες. Είναι η ίδια ιδέα με το σημείο όπου ενώνονται δύο συνδεδεμένες λίστες.`,
    }),
  },
  {
    id: "down",
    title: "Εκεί όπου χωρίζουν",
    kind: "down",
    run: "down",
    view: (c) => ({
      title: "Εκεί όπου χωρίζουν",
      badge: "Από τη ρίζα",
      body: [
        "Χωρίς πεδίο `parent` ξεκινάμε από τη ρίζα. Αν και οι δύο βρίσκονται στο ίδιο υποδέντρο, κατεβαίνουμε εκεί. Η απάντηση είναι ο πρώτος κόμβος όπου **χωρίζουν**.",
        "Για τους «Θ» και «Ι»: μαζί στον «Α», μαζί στον «Β», χωρίζουν στον «Ε».",
      ],
      what: "Πάτα **Εκτέλεση**: γκρι γίνεται ό,τι δεν μπορεί πια να είναι η απάντηση.",
      why: "Όσο και οι δύο είναι στην ίδια πλευρά, το παιδί εκείνης της πλευράς είναι κι αυτό κοινός πρόγονος, και πιο χαμηλός. Άρα αξίζει να κατεβούμε.",
      observe: `Κάθε «πού βρίσκονται;» ψάχνει ξανά ένα ολόκληρο υποδέντρο. Διαβάσαμε ${c.counters.looked} φορές κόμβους, σε δέντρο με ${SIZE}. Σε ψηλή αλυσίδα γίνεται O(n²).`,
    }),
  },
  {
    id: "report",
    title: "Κάθε κόμβος αναφέρει προς τα πάνω",
    kind: "report",
    run: "report",
    view: () => ({
      title: "Κάθε κόμβος αναφέρει προς τα πάνω",
      badge: "Μία αναδρομή",
      body: [
        "Αντί να ρωτάμε ξανά και ξανά, κάνουμε **έναν** περίπατο. Κάθε κλήση επιστρέφει τι βρήκε από κάτω της: τον p, τον q, την απάντηση, ή null.",
        "Ο πρώτος κόμβος που ακούει κάτι **και από τις δύο** πλευρές είναι ο κοινός πρόγονος.",
      ],
      what: "Πάτα **Εκτέλεση**: στη γωνία κάθε κόμβου μένει αυτό που επέστρεψε. Η παύλα είναι null.",
      why: "Είναι post-order: ο γονιός χρειάζεται τις απαντήσεις των παιδιών του. Κάθε κόμβος διαβάζεται το πολύ μία φορά, O(n).",
      observe:
        "Ο «Β» το ξέρει πρώτος. Η αναδρομή όμως κοιτάζει και το δεξί υποδέντρο, και ο «Α» απλώς περνά τον «Β» προς τα πάνω.",
    }),
  },
  {
    id: "above",
    title: "Ο ένας πάνω από τον άλλο",
    kind: "above",
    run: "above",
    view: (c) => ({
      title: "Ο ένας πάνω από τον άλλο",
      badge: "Ειδική περίπτωση",
      body: [
        "Τώρα p = «Β» και q = «Ι». Ο «Ι» βρίσκεται κάτω από τον «Β», και κάθε κόμβος είναι πρόγονος του εαυτού του. Απάντηση: ο **«Β»**.",
        "Η αναδρομή σταματά μόλις βρει τον «Β». Ό,τι υπάρχει από κάτω του δεν μπορεί να αλλάξει την απάντηση.",
      ],
      what: "Πάτα **Εκτέλεση**: οι γκρι κόμβοι κάτω από τον «Β» δεν διαβάστηκαν ποτέ.",
      why: "Αν ο «Ι» είναι κάτω από τον «Β», η απάντηση είναι ο «Β». Αν είναι αλλού, θα τον βρει η άλλη πλευρά. Και στις δύο περιπτώσεις αρκεί να επιστρέψουμε «Β».",
      observe: `Διαβάστηκαν ${c.counters.looked} από τους ${SIZE} κόμβους. Ο «Ι» δεν ήταν ανάμεσά τους: τον **υποθέσαμε**.`,
    }),
  },
  {
    id: "missing",
    title: "Κι αν ο ένας λείπει;",
    kind: "missing",
    run: "missing",
    view: () => ({
      title: "Κι αν ο ένας λείπει;",
      badge: "Παγίδα",
      body: [
        `Ίδιος κώδικας, με p = «Β» και q = «${MISSING}», που **δεν υπάρχει** στο δέντρο. Η κλήση επιστρέφει πάλι «Β».`,
        "Δύο διαφορετικές καταστάσεις, η ίδια απάντηση. Εδώ όμως είναι λάθος.",
      ],
      what: "Πάτα **Εκτέλεση** και σύγκρινε με το προηγούμενο βήμα: είναι ακριβώς οι ίδιες κλήσεις.",
      why: "Το «βρήκα μόνο τον έναν» και το «ο ένας είναι πάνω από τον άλλο» επιστρέφουν την ίδια τιμή. Η απλή εκδοχή ισχύει μόνο αν **εγγυάσαι** ότι υπάρχουν και οι δύο.",
      observe:
        "Σε συνέντευξη ρώτα το πρώτα: «είναι σίγουρο ότι και οι δύο βρίσκονται στο δέντρο;» Η απάντηση αλλάζει τον κώδικα.",
    }),
  },
  {
    id: "safe",
    title: "Μέτρα πόσους βρήκες",
    kind: "safe",
    run: "safe",
    view: (c) => ({
      title: "Μέτρα πόσους βρήκες",
      badge: "Ασφαλής εκδοχή",
      body: [
        "Δύο αλλαγές. Πρώτα κοιτάμε **πάντα** τα παιδιά, και μετά τον ίδιο τον κόμβο. Και κρατάμε έναν μετρητή για το πόσους από τους δύο είδαμε.",
        "Στο τέλος, αν ο μετρητής δεν είναι 2, η απάντηση είναι null.",
      ],
      what: `Πάτα **Εκτέλεση**: τώρα διαβάζονται και οι κόμβοι κάτω από τον «Β», αλλά ο «${MISSING}» δεν βρίσκεται πουθενά.`,
      why: "Η πρόωρη επιστροφή ήταν αυτή που έκρυβε αν υπάρχει ο δεύτερος. Χωρίς αυτήν ξέρουμε σίγουρα.",
      observe: `Διαβάστηκαν και οι ${c.counters.looked} κόμβοι, αντί για ${total(RUNS.missing)}. Ο χρόνος μένει O(n): πληρώνεις μια σταθερά για μια σωστή απάντηση.`,
    }),
  },
  {
    id: "search",
    title: "Σε δέντρο αναζήτησης",
    kind: "search",
    run: "search",
    view: (c) => ({
      title: "Σε δέντρο αναζήτησης",
      badge: "Συντόμευση",
      body: [
        "Σε δυαδικό δέντρο αναζήτησης, αριστερά κάθε κόμβου είναι τα μικρότερα και δεξιά τα μεγαλύτερα. Δεν χρειάζεται να ψάξουμε πού βρίσκονται ο p και ο q: το λένε οι **τιμές** τους.",
        "Κατεβαίνουμε όσο και οι δύο είναι στην ίδια πλευρά. Ο πρώτος κόμβος **ανάμεσά** τους είναι η απάντηση.",
      ],
      what: "Πάτα **Εκτέλεση**: αναζητούμε τον κοινό πρόγονο των 30 και 50.",
      why: "Είναι το «εκεί όπου χωρίζουν» του βήματος 5, με μία σύγκριση αντί για αναζήτηση σε ολόκληρο υποδέντρο. Χρόνος O(ύψος), χωρίς επιπλέον μνήμη.",
      observe: `Διαβάστηκαν ${c.counters.looked} από τους ${SIZE} κόμβους, ένας σε κάθε ράφι. Ο p και ο q δεν διαβάστηκαν καν.`,
    }),
  },
  {
    id: "cost",
    title: "Τι κοστίζει ο καθένας",
    kind: "cost",
    run: "report",
    line: "rc-both",
    view: () => ({
      title: "Τι κοστίζει ο καθένας",
      badge: "Σύνοψη",
      body: [
        `Για τα δύο τελευταία φύλλα ενός γεμάτου δέντρου με ${BIG.nodes} κόμβους, η αναδρομή διαβάζει **${BIG.walk}** κόμβους. Η κάθοδος σε δέντρο αναζήτησης διαβάζει **${BIG.search}**.`,
        "Διάλεξε με βάση το **τι ξέρει** ο κόμβος. Έχει `parent`; Ανέβα. Έχει σειρά; Κατέβα με συγκρίσεις. Τίποτα από τα δύο; Μία αναδρομή.",
      ],
      what: `Μία στήλη για κάθε ύψος, από 1 ως ${BIG.height}. Πίσω η αναδρομή, μπροστά το δέντρο αναζήτησης, στην ίδια κλίμακα.`,
      why: "Η αναδρομή μεγαλώνει με το **πλήθος** των κόμβων. Οι άλλοι δύο τρόποι μεγαλώνουν με το **ύψος**.",
      observe:
        "Πολλές ερωτήσεις στο ίδιο δέντρο; Με προεπεξεργασία κάθε απάντηση πέφτει σε O(log n). Δες «Πολλές ερωτήσεις» στη θεωρία.",
    }),
  },
];

/** Execution context of step `k`. */
export function lcaCtx(k: number): LCACtx {
  const { kind, run, line } = LCA_STEPS[k];
  const { trace, after } = RUNS[run];
  const end = trace[trace.length - 1];
  const still: LCAState = {
    tree: after.tree,
    p: after.p,
    q: after.q,
    path: [],
    returned: {},
    skipped: [],
  };
  return {
    kind,
    micro: line ? [] : trace,
    idle: line ? still : after,
    counters: end.counters ?? {},
    line: line ?? end.line!,
    note: line ? undefined : end.message,
  };
}

/** prefix of a full code label (rc-both → rc) */
export const prefixOf = (line: string) => line.split("-")[0];
export const answerOf = (s: LCAState) => lcaOf(s.tree, s.p, s.q);

export function lcaSearchText(): { title: string; text: string }[] {
  return LCA_STEPS.map((s, k) => {
    const v = s.view(lcaCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}
