/**
 * Visual story of "2D Arrays": a 3×5 matrix. Access through the row-major
 * index, the same cells laid out as one memory strip, row vs column walks
 * with a cache-line model, neighbours (inside and at the edge), and a 90°
 * rotation as transpose + reverse rows. Every step replays a real trace.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  addressOf,
  BASE,
  CELL_BYTES,
  cellsOf,
  cellId,
  flatIndex,
  LINE,
  rotateRef,
  traceAccess,
  traceNeighbours,
  traceRotate,
  traceWalk,
  type GridState,
} from "@/lib/algorithms/matrices/matrix";
import type { Trace } from "@/lib/trace/types";

export type MXKind = "intro" | "access" | "memory" | "rows" | "cols" | "nb" | "edge" | "rotate";

export const M: number[][] = [
  [7, 2, 9, 4, 1],
  [3, 8, 5, 6, 0],
  [4, 1, 7, 2, 9],
];
export const R = M.length;
export const C = M[0].length;
export const AT = { r: 1, c: 3 };
export const MID = { r: 1, c: 2 };
export const CORNER = { r: 0, c: 4 };

export interface MXCtx {
  kind: MXKind;
  idle: GridState;
  micro: Trace<GridState>;
  counters: Record<string, number>;
  note?: string;
}

export interface MXStep {
  id: string;
  title: string;
  kind: MXKind;
  view(ctx: MXCtx): StepView;
}

const ACCESS = traceAccess(M, AT.r, AT.c);
const ROWS = traceWalk(M, "rows");
const COLS = traceWalk(M, "cols");
const NB = traceNeighbours(M, MID.r, MID.c);
const EDGE = traceNeighbours(M, CORNER.r, CORNER.c);
const ROT = traceRotate(M);
const loads = (t: Trace<GridState>) => t[t.length - 1].counters?.loads ?? 0;
const kAt = flatIndex(AT.r, AT.c, C);

export const MX_STEPS: MXStep[] = [
  {
    id: "rows-cols",
    title: "Γραμμές και στήλες",
    kind: "intro",
    view: () => ({
      title: "Γραμμές και στήλες",
      badge: "Έννοια",
      body: [
        "Ένας πίνακας έχει έναν δείκτη. Ένας **πίνακας δύο διαστάσεων** (matrix) έχει δύο: γραμμή και στήλη. Έτσι αποθηκεύονται εικόνες, ταμπλό παιχνιδιών, φύλλα εργασίας και χάρτες.",
        `Αυτός έχει ${R} γραμμές και ${C} στήλες: ${R * C} κελιά. Γράφουμε m[r][c]: πρώτα η γραμμή, μετά η στήλη.`,
      ],
      what: "Οι γραμμές έρχονται προς τα εσένα (0 πίσω, 2 μπροστά), οι στήλες πάνε δεξιά. Τα index των στηλών είναι γραμμένα στο μπροστινό τοίχωμα.",
      why: "Η σειρά «γραμμή, στήλη» είναι σύμβαση. Αν την μπερδέψεις, ο κώδικας διαβάζει άλλο κελί ή βγαίνει εκτός ορίων όταν ο πίνακας δεν είναι τετράγωνος.",
      observe: `Ο πίνακας δεν είναι τετράγωνος (${R}×${C}): ένα κλασικό σημείο λάθους.`,
    }),
  },
  {
    id: "two-numbers",
    title: "Δύο αριθμοί βρίσκουν ένα κελί",
    kind: "access",
    view: () => ({
      title: "Δύο αριθμοί βρίσκουν ένα κελί",
      badge: "Πρόσβαση",
      body: [
        `Δώσε γραμμή και στήλη και έχεις το κελί: m[${AT.r}][${AT.c}] = **${M[AT.r][AT.c]}**.`,
        "Όπως και στον απλό πίνακα, δεν ψάχνουμε τίποτα: η θέση υπολογίζεται. Η πρόσβαση είναι O(1).",
      ],
      what: `Ο πορτοκαλί κύβος είναι το κελί (${AT.r}, ${AT.c}): γραμμή ${AT.r}, στήλη ${AT.c}.`,
      why: "Όλα τα κελιά έχουν το ίδιο μέγεθος και είναι στη σειρά, άρα η θέση κάθε κελιού βγαίνει από έναν τύπο.",
      observe: "Στο επόμενο βήμα θα δούμε ποιος είναι αυτός ο τύπος.",
    }),
  },
  {
    id: "one-long-row",
    title: "Στη μνήμη: μία μακριά σειρά",
    kind: "memory",
    view: () => ({
      title: "Στη μνήμη: μία μακριά σειρά",
      badge: "Αποθήκευση",
      body: [
        "Η μνήμη δεν έχει δεύτερη διάσταση. Οι γραμμές μπαίνουν η μία μετά την άλλη: γραμμή 0, μετά γραμμή 1, μετά γραμμή 2. Αυτό λέγεται **row-major** διάταξη.",
        `Άρα η πραγματική θέση ενός κελιού είναι k = r × ${C} + c. Το (${AT.r}, ${AT.c}) είναι στη θέση ${AT.r}·${C} + ${AT.c} = **${kAt}**, στη διεύθυνση ${BASE} + ${CELL_BYTES}·${kAt} = ${addressOf(kAt)}.`,
      ],
      what: "Πάτα **Εκτέλεση**. Η λωρίδα μπροστά είναι η μνήμη: κάθε χρωματιστή ζώνη είναι μία γραμμή του πίνακα. Η διακεκομμένη γραμμή ενώνει το κελί με τη θέση του στη μνήμη.",
      why: "Ο πολλαπλασιαστής είναι το **πλάτος** (πλήθος στηλών): για να φτάσεις στη γραμμή r προσπερνάς r ολόκληρες γραμμές.",
      observe:
        "Η C, η C++, η NumPy (προεπιλογή) και οι εικόνες αποθηκεύουν row-major· η Fortran και η MATLAB column-major.",
      callout: {
        title: "Java",
        text: "Το `int[][]` της Java είναι πίνακας από αναφορές σε γραμμές. Κάθε γραμμή είναι συνεχόμενη, αλλά οι γραμμές μπορεί να είναι σκόρπιες στη heap (και να έχουν διαφορετικό μήκος). Για μία συνεχόμενη λωρίδα: `int[] flat = new int[R * C]` και `flat[r * C + c]`.",
      },
    }),
  },
  {
    id: "by-rows",
    title: "Διάσχιση ανά γραμμή",
    kind: "rows",
    view: () => ({
      title: "Διάσχιση ανά γραμμή",
      badge: "Διάσχιση",
      body: [
        "Γραμμές στον εξωτερικό βρόχο, στήλες στον εσωτερικό: κάθε επόμενο κελί είναι το **διπλανό** στη μνήμη (+1).",
        `Ο επεξεργαστής φέρνει τη μνήμη σε κομμάτια (γραμμές cache). Στο μοντέλο μας μια γραμμή cache χωρά ${LINE} κελιά: όλος ο πίνακας θέλει μόνο **${loads(ROWS.trace)} φορτώσεις**.`,
      ],
      what: "Πάτα **Εκτέλεση**. Το τόξο στη μνήμη είναι πάντα +1, και το πλαίσιο της γραμμής cache προχωρά μία φορά ανά τέσσερα κελιά.",
      why: "Όταν φορτώνεται μια γραμμή cache, τα επόμενα κελιά έρχονται «δωρεάν». Η σειρική πρόσβαση είναι ό,τι πιο γρήγορο υπάρχει.",
      observe:
        "Η γραμμή cache δεν ευθυγραμμίζεται με τις γραμμές του πίνακα: μπορεί να κρατά το τέλος μιας γραμμής και την αρχή της επόμενης.",
      callout: {
        title: "Μοντέλο",
        text: `Απλοποίηση: η cache κρατά εδώ μόνο μία γραμμή ${LINE * CELL_BYTES} bytes. Οι πραγματικές κρατούν χιλιάδες γραμμές 64 bytes, οπότε ένας τόσο μικρός πίνακας χωρά ολόκληρος. Η διαφορά φαίνεται όταν μια στήλη δεν χωρά στην cache.`,
      },
    }),
  },
  {
    id: "by-cols",
    title: "Διάσχιση ανά στήλη",
    kind: "cols",
    view: () => ({
      title: "Διάσχιση ανά στήλη",
      badge: "Διάσχιση",
      body: [
        `Στήλες έξω, γραμμές μέσα: κάθε επόμενο κελί είναι **${C} θέσεις** πιο πέρα στη μνήμη, και στο τέλος κάθε στήλης γυρίζει πίσω.`,
        `Επισκέπτεται τα ίδια ${R * C} κελιά, αλλά στο μοντέλο μας χρειάζεται **${loads(COLS.trace)} φορτώσεις** αντί για ${loads(ROWS.trace)}: σχεδόν κάθε βήμα πέφτει σε άλλη γραμμή cache.`,
      ],
      what: `Πάτα **Εκτέλεση**. Τα κόκκινα τόξα πηδούν +${C} και μετά −${(R - 1) * C - 1}· το πλαίσιο cache αλλάζει σχεδόν κάθε φορά.`,
      why: "Σε μεγάλους πίνακες (π.χ. 4096×4096) η διάσχιση ανά στήλη μπορεί να είναι αρκετές φορές πιο αργή, με ακριβώς το ίδιο O(R·C).",
      observe:
        "Κανόνας: ο εσωτερικός βρόχος να τρέχει στον τελευταίο δείκτη (m[r][c] → το c μέσα).",
    }),
  },
  {
    id: "neighbours",
    title: "Γείτονες",
    kind: "nb",
    view: () => ({
      title: "Γείτονες",
      badge: "Μοτίβο",
      body: [
        `Οι γείτονες ενός κελιού είναι ένα βήμα σε κάθε κατεύθυνση: πάνω, κάτω, αριστερά, δεξιά. Πρόσθεσε ή αφαίρεσε 1 από τη γραμμή ή τη στήλη: για το (${MID.r}, ${MID.c}) είναι τα (${MID.r - 1}, ${MID.c}), (${MID.r + 1}, ${MID.c}), (${MID.r}, ${MID.c - 1}), (${MID.r}, ${MID.c + 1}).`,
        "Έτσι ένα πλέγμα γίνεται **γράφος χωρίς να αποθηκεύσεις ούτε μία ακμή**: λαβύρινθοι, flood fill, πίνακες δυναμικού προγραμματισμού.",
      ],
      what: "Πάτα **Εκτέλεση**: ένα βέλος ανά κατεύθυνση. Οι πράσινοι κύβοι είναι οι γείτονες.",
      why: "Ένας μικρός πίνακας κατευθύνσεων (`DIRS`) κρατά τον κώδικα ίδιο για 4 ή 8 γείτονες.",
      observe: "Με διαγώνιους (8 γείτονες) προσθέτεις τα (±1, ±1).",
    }),
  },
  {
    id: "edges",
    title: "Στα όρια",
    kind: "edge",
    view: () => ({
      title: "Στα όρια",
      badge: "Ακραία περίπτωση",
      body: [
        `Στη γωνία (${CORNER.r}, ${CORNER.c}), δύο από τους τέσσερις «γείτονες» πέφτουν έξω από τον πίνακα: το (${CORNER.r - 1}, ${CORNER.c}) και το (${CORNER.r}, ${CORNER.c + 1}).`,
        `Πριν διαβάσεις, έλεγξε 0 ≤ r < ${R} και 0 ≤ c < ${C}. Χωρίς έλεγχο, η Java πετά ArrayIndexOutOfBoundsException.`,
      ],
      what: "Πάτα **Εκτέλεση**. Τα κόκκινα βέλη δείχνουν σε κελιά-φαντάσματα έξω από την πλάκα.",
      why: "Τα όρια είναι διαφορετικά για γραμμές και στήλες όταν ο πίνακας δεν είναι τετράγωνος: γράφε `r < m.length` και `c < m[0].length`.",
      observe:
        "Εναλλακτικά: ένα «περίγραμμα» φρουρών γύρω από τον πίνακα, ώστε κανένας γείτονας να μη βγαίνει έξω.",
      callout: {
        title: "Προσοχή",
        text: "Το πιο συχνό λάθος σε προβλήματα πλέγματος: έλεγχος `c < m.length` (πλήθος γραμμών) αντί για `c < m[0].length` (πλήθος στηλών).",
      },
    }),
  },
  {
    id: "rotate",
    title: "Περιστροφή 90°",
    kind: "rotate",
    view: () => ({
      title: "Περιστροφή 90°",
      badge: "Μετασχηματισμός",
      body: [
        `Για να γυρίσεις τον πίνακα 90° δεξιά: πρώτα **ανάστροφος** (κάθε (r, c) πάει στο (c, r)), μετά **αντιστροφή κάθε γραμμής**. Ο ${R}×${C} γίνεται ${C}×${R}.`,
        `Συνολικά το κελί (r, c) καταλήγει στο (c, ${R - 1} − r). Για παράδειγμα, η πρώτη γραμμή [${M[0].join(", ")}] γίνεται η τελευταία στήλη.`,
      ],
      what: "Πάτα **Εκτέλεση**: οι κύβοι γλιστρούν δύο φορές, μία για τον ανάστροφο και μία για την αντιστροφή. Κάθε κύβος κρατά το χρώμα της αρχικής του γραμμής: η μπλε γραμμή 0 καταλήγει δεξιά στήλη.",
      why: "Δύο απλά βήματα αντί για έναν δύσκολο τύπο. Για τετράγωνο πίνακα γίνονται και τα δύο επί τόπου, με O(1) επιπλέον μνήμη.",
      observe: `Η τελευταία στήλη του αποτελέσματος είναι [${rotateRef(M)
        .map((row) => row[R - 1])
        .join(", ")}], δηλαδή η αρχική πρώτη γραμμή.`,
      callout: {
        title: "Interview",
        text: "«Rotate Image» (n×n, επί τόπου): ανάστροφος με swap πάνω από τη διαγώνιο, μετά reverse κάθε γραμμής. Για αριστερόστροφη: reverse κάθε γραμμής πρώτα, ή reverse στηλών μετά.",
      },
    }),
  },
];

const fullRun = (t: Trace<GridState>, kind: MXKind): MXCtx => {
  const last = t[t.length - 1];
  return { kind, idle: last.state, micro: t, counters: last.counters ?? {}, note: last.message };
};

/** Execution context of step `k`. */
export function mxCtx(k: number): MXCtx {
  const def = MX_STEPS[k];
  switch (def.kind) {
    case "intro":
      return {
        kind: "intro",
        idle: { rows: R, cols: C, cells: cellsOf(M), memory: false, visited: [] },
        micro: [],
        counters: {},
      };
    case "access": {
      const id = cellId(AT.r, AT.c);
      return {
        kind: "access",
        idle: { rows: R, cols: C, cells: cellsOf(M), memory: false, visited: [], focus: id },
        micro: [],
        counters: { reads: 1 },
        note: `m[${AT.r}][${AT.c}] = ${M[AT.r][AT.c]}, με ένα διάβασμα.`,
      };
    }
    case "memory":
      return fullRun(ACCESS.trace, "memory");
    case "rows":
      return fullRun(ROWS.trace, "rows");
    case "cols":
      return fullRun(COLS.trace, "cols");
    case "nb":
      return fullRun(NB.trace, "nb");
    case "edge":
      return fullRun(EDGE.trace, "edge");
    case "rotate":
      return fullRun(ROT.trace, "rotate");
  }
}

export function mxSearchText(): { title: string; text: string }[] {
  return MX_STEPS.map((s, k) => {
    const v = s.view(mxCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}

export const CODE_PREFIX: Record<MXKind, string> = {
  intro: "ac",
  access: "ac",
  memory: "ac",
  rows: "rw",
  cols: "cl",
  nb: "nb",
  edge: "nb",
  rotate: "rt",
};
export const RUNS = { access: ACCESS, rows: ROWS, cols: COLS, nb: NB, edge: EDGE, rotate: ROT };
