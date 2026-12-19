/**
 * Visual story of "Breadth-First Search": the rings around the start, then
 * the one queue that visits them in order, node by node; the route back
 * through the parents; the two classic mistakes (marking too late, a stack
 * instead of a queue); what is not reached; weights; a grid; and the cost.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import { G, GD, LAYOUT, decimal } from "@/content/visual/graph-representation";
import {
  bfsCosts,
  lateOnGrid,
  parseGrid,
  ringSizes,
  routeOf,
  traceBfs,
  traceGrid,
  tracePath,
  traceWaves,
  traceWeights,
  wrongOf,
  type BfsRun,
  type BfsState,
  type GridState,
} from "@/lib/algorithms/breadth-first-search/bfs";
import type { Graph } from "@/lib/algorithms/graphs/graph";
import type { Trace } from "@/lib/trace/types";

export type BfsKind =
  | "waves"
  | "first"
  | "order"
  | "seen"
  | "done"
  | "path"
  | "late"
  | "stack"
  | "reach"
  | "weights"
  | "grid"
  | "cost";

export { G, GD, LAYOUT, decimal };
/** the lesson graph with weights that make the short route dear */
const WEIGHTS: Record<string, number> = {
  "A-B": 4,
  "A-C": 2,
  "B-D": 5,
  "B-E": 3,
  "C-F": 9,
  "E-F": 1,
};
export const GW: Graph = {
  ...G,
  edges: G.edges.map((e) => ({ ...e, w: WEIGHTS[`${e.u}-${e.v}`] })),
};

/** S start, T target, # wall */
export const MAZE = [
  "..........",
  "..####.##.",
  "S....#..#.",
  "..##.#..#.",
  "..#..##.#T",
  "..#.....##",
  "..####....",
  "..........",
];
export const GRID = parseGrid(MAZE);

/** the whole search from A; steps 2 to 5 are slices of it */
export const FULL = traceBfs(G, ["A"]);
const takes = FULL.trace.flatMap((t, i) => (t.line === "bf-take" ? [i] : []));
const slice = (from: number, to: number): BfsRun => {
  const trace = FULL.trace.slice(from, to);
  return { trace, after: trace[trace.length - 1].state };
};
export const RUNS = {
  waves: traceWaves(G, "A"),
  first: slice(0, takes[1]),
  order: slice(takes[1], takes[2]),
  seen: slice(takes[2], takes[3]),
  done: slice(takes[3], FULL.trace.length),
  path: tracePath(FULL.after, "F"),
  late: traceBfs(G, ["A"], "late"),
  stack: traceBfs(G, ["A"], "stack"),
  reach: traceBfs(GD, ["B"]),
  weights: traceWeights(GW, "A", "F"),
} satisfies Partial<Record<BfsKind, BfsRun>>;
export const MAZE_RUN = traceGrid(GRID);

export const LATE = lateOnGrid(10);
/** work per node, for 2 to 40 nodes */
export const COSTS = bfsCosts(20, 2);
export const BIG = COSTS[COSTS.length - 1];
/** a random graph of 10.000 nodes with 10 neighbours each */
export const WORLD = ringSizes(10_000, 10);
export const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ".");
const names = (xs: readonly string[]) =>
  xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} και ${xs.at(-1)}`;
const queueOf = (s: BfsState) => s.queue.map((q) => q.node);
const count = (run: { trace: Trace<unknown> }, name: string) =>
  run.trace.at(-1)?.counters?.[name] ?? 0;
const ringAt = (s: BfsState, d: number) => s.graph.nodes.filter((n) => s.dist[n] === d);
const wrong = wrongOf(RUNS.stack.after)[0];
const ROUTE = routeOf(RUNS.path.after);
const [FEW, CHEAP] = RUNS.weights.after.routes!;
const lost = G.nodes.filter((n) => RUNS.reach.after.dist[n] === undefined);
const TO = MAZE_RUN.after.dist[GRID.target!];
const straight =
  Math.abs(Math.floor(GRID.target! / GRID.cols) - Math.floor(GRID.starts[0] / GRID.cols)) +
  Math.abs((GRID.target! % GRID.cols) - (GRID.starts[0] % GRID.cols));

export interface BfsCtx {
  kind: BfsKind;
  micro: Trace<BfsState>;
  grid: Trace<GridState>;
  idle: BfsState;
  counters: Record<string, number>;
  line: string;
  note?: string;
}
export interface BfsStep {
  id: string;
  title: string;
  kind: BfsKind;
  view(ctx: BfsCtx): StepView;
}

export const BFS_STEPS: BfsStep[] = [
  {
    id: "waves",
    title: "Πρώτα οι κοντινοί",
    kind: "waves",
    view: ({ idle }) => ({
      title: "Πρώτα οι κοντινοί",
      badge: "Πρόβλημα",
      body: [
        "Ξεκινάμε από τον A και θέλουμε να επισκεφθούμε κάθε κόμβο στον οποίο φτάνουν οι ακμές. Ο γράφος δεν έχει δική του σειρά, άρα τη διαλέγουμε εμείς.",
        `Η **αναζήτηση κατά πλάτος** (breadth-first search, BFS) προχωρά σε δακτυλίους, όπως ο κυματισμός στο νερό: πρώτα όσοι απέχουν μία ακμή (${names(ringAt(idle, 1))}), μετά όσοι απέχουν δύο (${names(ringAt(idle, 2))}).`,
      ],
      what: "Πάτα **Εκτέλεση**: κάθε δακτύλιος βάφει τη δική του λωρίδα στο πάτωμα. Ο αριθμός πάνω σε κάθε κόμβο είναι η **απόστασή** του από τον A, σε ακμές.",
      why: "Ένας κόμβος του επόμενου δακτυλίου είναι γείτονας κάποιου του τωρινού που δεν τον έχουμε ξαναδεί. Άρα κάθε δακτύλιος βγαίνει από τον προηγούμενο.",
      observe:
        "Εδώ ο κώδικας κρατά δύο λίστες, τον τωρινό και τον επόμενο δακτύλιο. Στα επόμενα βήματα μία ουρά κάνει την ίδια δουλειά.",
    }),
  },
  {
    id: "first",
    title: "Ο πρώτος δακτύλιος",
    kind: "first",
    view: ({ idle }) => ({
      title: "Ο πρώτος δακτύλιος",
      badge: "Βήμα",
      body: [
        "Ο A έχει απόσταση 0 και μπαίνει στην ουρά. Τον βγάζουμε και κοιτάμε τους γείτονές του, έναν έναν.",
        `Οι ${names(queueOf(idle))} δεν έχουν απόσταση ακόμη. Παίρνουν **1** και μπαίνουν στην ουρά, με τη σειρά που τους βρήκαμε.`,
      ],
      what: "Μπροστά είναι δύο ράφια: η **ουρά** με όσους περιμένουν, και ο πίνακας `dist[ ]` με μία θέση για κάθε κόμβο. Το −1 σημαίνει «δεν τον έχουμε δει».",
      why: "Ο ίδιος πίνακας κάνει δύο δουλειές: κρατά την απόσταση και λέει αν έχουμε ξαναδεί τον κόμβο. Δεν χρειάζεται ξεχωριστό `seen[ ]`.",
      observe:
        "Μωβ είναι όσοι περιμένουν στην ουρά, κίτρινος αυτός που εξετάζουμε τώρα, μπλε όσοι τελείωσαν.",
    }),
  },
  {
    id: "order",
    title: "Η ουρά κρατά τη σειρά",
    kind: "order",
    view: ({ idle }) => ({
      title: "Η ουρά κρατά τη σειρά",
      badge: "Βήμα",
      body: [
        "Πρώτος στην ουρά είναι ο B, άρα βγαίνει αυτός. Ο A είναι γνωστός. Οι D και E είναι νέοι: παίρνουν απόσταση 1 + 1 = **2**.",
        `Μπαίνουν στο **τέλος** της ουράς, πίσω από τον C. Η ουρά είναι τώρα ${queueOf(idle).join(", ")}.`,
      ],
      what: "Πάτα **Εκτέλεση**: ο B φεύγει από αριστερά, ο C γλιστρά στην πρώτη θέση, και οι νέοι μπαίνουν δεξιά.",
      why: "Όποιος μπήκε πρώτος βγαίνει πρώτος (FIFO). Όλοι οι κόμβοι σε απόσταση 1 μπήκαν πριν από όλους σε απόσταση 2, άρα βγαίνουν και πριν από αυτούς.",
      observe:
        "Σε κάθε στιγμή η ουρά έχει το πολύ δύο διαφορετικές αποστάσεις, d και d + 1, με τα d μπροστά.",
    }),
  },
  {
    id: "seen",
    title: "Όποιον ξέρουμε, τον προσπερνάμε",
    kind: "seen",
    view: ({ idle }) => ({
      title: "Όποιον ξέρουμε, τον προσπερνάμε",
      badge: "Βήμα",
      body: [
        "Σειρά του C. Ο ένας γείτονάς του, ο A, έχει ήδη απόσταση: τον **προσπερνάμε**. Ο άλλος, ο F, είναι νέος και παίρνει 2.",
        `Η ουρά έχει τώρα ${names(queueOf(idle))}: όλοι σε απόσταση 2. Ο δακτύλιος 1 τελείωσε.`,
      ],
      what: "Πάτα **Εκτέλεση**: η ακμή A–C διαβάζεται ξανά, αυτή τη φορά από την πλευρά του C, και δεν αλλάζει τίποτα.",
      why: "Χωρίς τον έλεγχο, ο C θα ξανάβαζε τον A στην ουρά, ο A τον C, και ο αλγόριθμος δεν θα τελείωνε ποτέ. Οι γράφοι έχουν κύκλους· τα δέντρα όχι, γι' αυτό εκεί δεν χρειαζόταν.",
      observe:
        "Μια απόσταση γράφεται μία φορά και δεν αλλάζει. Η πρώτη φορά που βλέπουμε έναν κόμβο είναι από τον πιο κοντινό δακτύλιο.",
    }),
  },
  {
    id: "done",
    title: "Οι λιγότερες ακμές",
    kind: "done",
    view: ({ counters }) => ({
      title: "Οι λιγότερες ακμές",
      badge: "Αποτέλεσμα",
      body: [
        "Οι D, E και F δεν έχουν νέους γείτονες. Η ουρά αδειάζει και η αναζήτηση τελειώνει. Η ακμή E–F διαβάστηκε δύο φορές αλλά δεν έφερε κανέναν νέο κόμβο.",
        `Κάθε κόμβος έχει τώρα την απόστασή του, και οι χρωματιστές ακμές είναι οι **συντομότερες διαδρομές** από τον A. Σε γράφο χωρίς βάρη, ο BFS *είναι* ο αλγόριθμος συντομότερης διαδρομής.`,
      ],
      what: `Σύνολο: ${counters.enqueued} κόμβοι μπήκαν στην ουρά, μία φορά ο καθένας, και έγιναν ${counters.reads} αναγνώσεις γειτόνων για ${G.edges.length} ακμές.`,
      why: "Οι χρωματιστές ακμές είναι πάντα V − 1, όσες χρειάζεται ένα δέντρο: κάθε κόμβος εκτός από τον A βρέθηκε από ακριβώς έναν γονιό. Λέγεται δέντρο BFS.",
      callout: {
        title: "Κόστος",
        text: "O(V + E): κάθε κόμβος μπαίνει στην ουρά μία φορά, και κάθε ακμή διαβάζεται δύο φορές, μία από κάθε άκρο.",
      },
    }),
  },
  {
    id: "path",
    title: "Η διαδρομή, από το τέλος",
    kind: "path",
    view: () => ({
      title: "Η διαδρομή, από το τέλος",
      badge: "Αποτέλεσμα",
      body: [
        `Η απόσταση λέει πόσο μακριά είναι ο F, όχι από πού περνάμε. Γι' αυτό ο κώδικας κρατά και έναν **γονιό**: από ποιον βρήκαμε κάθε κόμβο.`,
        `Ξεκινάμε από τον F και ρωτάμε τον γονιό του, ξανά και ξανά, ώσπου να φτάσουμε στην αφετηρία. Γυρισμένη, η διαδρομή είναι **${ROUTE.join(" → ")}**.`,
      ],
      what: "Πάτα **Εκτέλεση**: το κίτρινο κελί του `parent[ ]` λέει πού πάμε μετά. Στο τέλος το ράφι της διαδρομής γυρίζει ανάποδα.",
      why: "Προς τα εμπρός δεν ξέρουμε ποιον γείτονα να διαλέξουμε. Προς τα πίσω υπάρχει μόνο ένας γονιός, άρα καμία επιλογή.",
      observe:
        "Μπορεί να υπάρχουν πολλές εξίσου σύντομες διαδρομές. Ο γονιός κρατά μία: αυτή που έτυχε να βρεθεί πρώτη.",
    }),
  },
  {
    id: "late",
    title: "Παγίδα: το σημάδι μπήκε αργά",
    kind: "late",
    view: ({ counters }) => ({
      title: "Παγίδα: το σημάδι μπήκε αργά",
      badge: "Παγίδα",
      body: [
        "Φαίνεται λογικό να σημειώνουμε έναν κόμβο όταν **βγαίνει** από την ουρά, αφού τότε τον επισκεπτόμαστε. Όμως ο F περιμένει ήδη στην ουρά όταν τον βλέπει και ο E, και μπαίνει **δεύτερη φορά**.",
        `Εδώ είναι ${counters.enqueued} εγγραφές αντί για ${G.nodes.length}. Σε ένα πλέγμα 10 × 10 είναι **${thousands(LATE.entries)}** αντί για ${LATE.cells}.`,
      ],
      what: "Πάτα **Εκτέλεση**: οι δύο κόκκινοι κύβοι F στην ουρά είναι ο ίδιος κόμβος. Το `seen[F]` μένει άδειο όσο περιμένει.",
      why: "Κάθε αντίγραφο ενός κόμβου ξαναβάζει στην ουρά αντίγραφα των επόμενων. Σε κάθε δακτύλιο τα αντίγραφα αθροίζονται, και το πλήθος μεγαλώνει εκθετικά.",
      observe:
        "Το αποτέλεσμα είναι σωστό, μόνο ο χρόνος χάνεται. Γι' αυτό το λάθος δεν φαίνεται σε μικρά τεστ. **Σημείωνε όταν βάζεις, όχι όταν βγάζεις.**",
    }),
  },
  {
    id: "stack",
    title: "Στοίβα αντί για ουρά",
    kind: "stack",
    view: () => ({
      title: "Στοίβα αντί για ουρά",
      badge: "Παγίδα",
      body: [
        "Αλλάζουμε ένα πράγμα: βγάζουμε τον **πιο πρόσφατο** αντί για τον πιο παλιό. Ο βρόχος και ο έλεγχος μένουν ίδιοι.",
        `Η αναζήτηση βρίσκει πάλι όλους τους κόμβους, αλλά προχωρά A, C, F και φτάνει στον ${wrong.node} από πίσω: του γράφει **${wrong.got}**, ενώ η σωστή απόσταση είναι **${wrong.want}**.`,
      ],
      what: `Πάτα **Εκτέλεση**: ο ${wrong.node} γίνεται κόκκινος. Στέκεται στη λωρίδα «απόσταση ${wrong.want}» αλλά γράφει ${wrong.got}.`,
      why: "Η σωστή απόσταση βγαίνει επειδή η ουρά τελειώνει έναν δακτύλιο πριν αρχίσει τον επόμενο. Η στοίβα προχωρά σε βάθος, πριν τελειώσουν οι κοντινοί.",
      observe:
        "Αν θέλεις μόνο «σε ποιους φτάνω;», και τα δύο κάνουν. Αν θέλεις αποστάσεις, μόνο η ουρά. Η αναζήτηση σε βάθος είναι το επόμενο μάθημα.",
    }),
  },
  {
    id: "reach",
    title: "Όσοι δεν βρέθηκαν",
    kind: "reach",
    view: ({ idle }) => ({
      title: "Όσοι δεν βρέθηκαν",
      badge: "Παραλλαγή",
      body: [
        "Με κατεύθυνση ο κώδικας μένει ίδιος: η λίστα του κάθε κόμβου έχει μόνο τις ακμές που φεύγουν από αυτόν. Ξεκινάμε από τον B.",
        `Βρίσκουμε τους ${names(idle.order)}, και η ουρά αδειάζει. Οι ${names(lost)} μένουν με **−1**: καμία διαδρομή δεν φτάνει σε αυτούς από τον B.`,
      ],
      what: "Πάτα **Εκτέλεση**: ο A δείχνει στον B, αλλά ο B δεν έχει ακμή προς τον A. Κανένα βέλος δεν γυρίζει πίσω.",
      why: "Ο BFS απαντά και στο «φτάνω από το s στο t;»: αν στο τέλος `dist[t]` είναι −1, η απάντηση είναι όχι.",
      observe:
        "Για να επισκεφθείς όλο τον γράφο, ξεκίνα νέο BFS από κάθε κόμβο που έμεινε με −1. Χωρίς κατεύθυνση, κάθε ξεκίνημα βρίσκει ένα ξεχωριστό κομμάτι του γράφου.",
    }),
  },
  {
    id: "weights",
    title: "Λιγότερες ακμές, όχι φθηνότερα",
    kind: "weights",
    view: () => ({
      title: "Λιγότερες ακμές, όχι φθηνότερα",
      badge: "Όριο",
      body: [
        `Βάζουμε βάρη στις ακμές. Ο BFS δίνει για τον F τη διαδρομή ${FEW.nodes.join(" → ")}, με ${FEW.nodes.length - 1} ακμές και κόστος **${FEW.cost}**.`,
        `Η ${CHEAP.nodes.join(" → ")} έχει ${CHEAP.nodes.length - 1} ακμές, αλλά κοστίζει **${CHEAP.cost}**. Ο BFS δεν κοίταξε ποτέ τα βάρη: μετρά ακμές.`,
      ],
      what: "Πάτα **Εκτέλεση**: αθροίζουμε πρώτα τα βάρη της διαδρομής του BFS και μετά της άλλης. Τα δύο ράφια δείχνουν τους όρους και το σύνολο.",
      why: "Ο BFS κάνει μία υπόθεση: κάθε ακμή κοστίζει το ίδιο. Όταν δεν ισχύει, ο «κοντινότερος» δεν είναι αυτός με τις λιγότερες ακμές.",
      observe:
        "Με βάρη χρειάζεται ο Dijkstra: ο ίδιος βρόχος, με ουρά προτεραιότητας στη θέση της ουράς. Είναι στο μάθημα «Shortest Paths».",
    }),
  },
  {
    id: "grid",
    title: "Ένα πλέγμα είναι γράφος",
    kind: "grid",
    view: ({ counters }) => ({
      title: "Ένα πλέγμα είναι γράφος",
      badge: "Εφαρμογή",
      body: [
        "Κάθε ελεύθερο κελί είναι κόμβος, και οι γείτονές του είναι τα κελιά πάνω, δεξιά, κάτω και αριστερά. Κανείς δεν έφτιαξε λίστα γειτνίασης: οι γείτονες υπολογίζονται.",
        `Ο στόχος T απέχει ${straight} βήματα σε ευθεία, αλλά τα τείχη στέλνουν το κύμα γύρω: η συντομότερη διαδρομή έχει **${TO} βήματα**.`,
      ],
      what: "Πάτα **Εκτέλεση**: κάθε πράξη είναι ένας δακτύλιος. Τα κίτρινα κελιά είναι το κύμα, και στο τέλος η διαδρομή γίνεται πράσινη.",
      why: `Η αναζήτηση σταματά μόλις βρεθεί το T. Η απόστασή του είναι ήδη η τελική, γιατί όλα τα πιο κοντινά κελιά έχουν βρεθεί. Βρέθηκαν ${counters.enqueued} κελιά.`,
      observe:
        "Λαβύρινθοι, λεκέδες που απλώνονται, λέξεις που αλλάζουν ένα γράμμα τη φορά: όταν ζητούν «τα λιγότερα βήματα», σκέψου BFS.",
    }),
  },
  {
    id: "cost",
    title: "Πόση δουλειά ανά κόμβο",
    kind: "cost",
    view: () => ({
      title: "Πόση δουλειά ανά κόμβο",
      badge: "Σύνοψη",
      body: [
        `Μετρημένα σε τυχαίους γράφους με 2 ακμές ανά κόμβο, ως ${BIG.v} κόμβους: κάθε κόμβος μπαίνει στην ουρά **${decimal(BIG.queue)}** φορά και διαβάζονται **${decimal(BIG.list)}** γείτονες. Όσο κι αν μεγαλώσει ο γράφος, αυτά μένουν ίδια.`,
        `Με πίνακα γειτνίασης κάθε κόμβος διαβάζει όλη τη γραμμή του: **${decimal(BIG.matrix)}** κελιά. Ο αλγόριθμος είναι ίδιος, αλλά γίνεται O(V²).`,
      ],
      what: "Μία στήλη ανά 2 κόμβους. Πίσω οι αναγνώσεις στον πίνακα, στη μέση στη λίστα, μπροστά οι είσοδοι στην ουρά.",
      why: `Οι δακτύλιοι είναι συνήθως λίγοι, γιατί στην αρχή ο καθένας είναι πολύ μεγαλύτερος από τον προηγούμενο. Σε τυχαίο γράφο με ${thousands(WORLD.v)} κόμβους και 10 γείτονες τον καθένα, ο BFS τελείωσε σε ${WORLD.rings.length} δακτυλίους.`,
      observe:
        "Μνήμη O(V): ο πίνακας αποστάσεων και η ουρά, που στη χειρότερη περίπτωση κρατά σχεδόν όλους τους κόμβους μαζί (π.χ. σε ένα αστέρι).",
    }),
  },
];

/** Execution context of step `k`. */
export function bfsCtx(k: number): BfsCtx {
  const { kind } = BFS_STEPS[k];
  const idle = kind === "grid" || kind === "cost" ? FULL.after : RUNS[kind].after;
  if (kind === "cost")
    return {
      kind,
      micro: [],
      grid: [],
      idle,
      counters: FULL.trace.at(-1)!.counters!,
      line: "bf-end",
    };
  const trace: Trace<unknown> = kind === "grid" ? MAZE_RUN.trace : RUNS[kind].trace;
  const end = trace[trace.length - 1];
  return {
    kind,
    micro: kind === "grid" ? [] : RUNS[kind].trace,
    grid: kind === "grid" ? MAZE_RUN.trace : [],
    idle,
    counters: end.counters ?? {},
    line: end.line!,
    note: end.message,
  };
}
export const enqueued = (run: { trace: Trace<unknown> }) => count(run, "enqueued");
/** prefix of a full code label (bf-take → bf) */
export const prefixOf = (line: string) => line.split("-")[0];

export function bfsSearchText(): { title: string; text: string }[] {
  return BFS_STEPS.map((s, k) => {
    const v = s.view(bfsCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}
