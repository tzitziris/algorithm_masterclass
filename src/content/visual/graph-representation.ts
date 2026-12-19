/**
 * Visual story of "Graph Representation": nodes, then edges, then the
 * neighbours of a node; the same graph in an adjacency list and in an
 * adjacency matrix, with what each one answers fast; the trap of an edge
 * written only once; direction; weights; and the space each store takes.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  cellsOf,
  listOf,
  readsOf,
  type Graph,
  type GraphLayout,
} from "@/lib/algorithms/graphs/graph";
import {
  cellsFor,
  chain,
  spaceCosts,
  storedState,
  traceCheapest,
  traceEdges,
  traceHasEdgeList,
  traceHasEdgeMatrix,
  traceNeighbours,
  traceNodes,
  traceRow,
  type RepRun,
  type RepState,
} from "@/lib/algorithms/graph-representation/represent";
import type { Trace } from "@/lib/trace/types";

export type RepKind =
  | "nodes"
  | "edges"
  | "neighbours"
  | "list"
  | "matrix"
  | "row"
  | "ask"
  | "trap"
  | "directed"
  | "weights"
  | "cost";

export const NODES = ["A", "B", "C", "D", "E", "F"];
const pairs: [string, string, number][] = [
  ["A", "B", 4],
  ["A", "C", 2],
  ["B", "D", 5],
  ["B", "E", 3],
  ["C", "F", 6],
  ["E", "F", 1],
];
export const G: Graph = {
  nodes: NODES,
  edges: pairs.map(([u, v]) => ({ u, v })),
  directed: false,
};
/** the same edges, one way each; the last one points back */
export const GD: Graph = {
  nodes: NODES,
  edges: pairs.map(([u, v], i) => (i === pairs.length - 1 ? { u: v, v: u } : { u, v })),
  directed: true,
};
export const GW: Graph = {
  nodes: NODES,
  edges: pairs.map(([u, v, w]) => ({ u, v, w })),
  directed: false,
};
/** where the nodes stand: A on the left, D, E, F on the right */
export const LAYOUT: GraphLayout = {
  A: { t: 0, d: 1 },
  B: { t: 1.45, d: 0 },
  C: { t: 1.75, d: 2 },
  D: { t: 3.6, d: 0 },
  E: { t: 2.95, d: 1 },
  F: { t: 4, d: 2 },
};

const full = storedState(G);
export const RUNS = {
  nodes: traceNodes(G),
  edges: traceEdges(G),
  neighbours: traceNeighbours(full, "B"),
  list: traceNeighbours(full, "E"),
  matrix: traceHasEdgeMatrix(storedState(G, "matrix"), [
    ["C", "F"],
    ["C", "D"],
  ]),
  row: traceRow(storedState(G, "matrix"), "E"),
  ask: traceHasEdgeList(full, "B", "C"),
  trap: chain(traceEdges(G, { oneWay: true }), (s) => traceNeighbours(s, "D")),
  directed: chain(traceEdges(GD), (s) => traceNeighbours(s, "B")),
  weights: traceCheapest(storedState(GW), "B"),
} satisfies Record<string, RepRun>;
type RunName = keyof typeof RUNS;

export const CELLS = cellsOf(G);
export const CELLS_D = cellsOf(GD);
export const LIST = listOf(G);
/** cells per node for 4 to 120 nodes */
export const SPACE = spaceCosts(30, 4);
export const BIG = SPACE[SPACE.length - 1];
/** a big sparse graph, by formula: 10 neighbours per node */
export const HUGE = { v: 1_000_000, cells: cellsFor(1_000_000, 5_000_000) };
export const reads = (run: RepRun) => run.trace.at(-1)?.counters?.reads ?? 0;
/** decimals with a Greek comma, thousands with a point */
export const decimal = (x: number) => String(x).replace(".", ",");
export const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ".");
const names = (xs: readonly string[]) =>
  xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} και ${xs.at(-1)}`;
const of = (u: string) => names(LIST[u].map((x) => x.to));
const READS = {
  E: readsOf(G, "E", "B"),
  BC: readsOf(G, "B", "C"),
};

export interface RepCtx {
  kind: RepKind;
  micro: Trace<RepState>;
  idle: RepState;
  counters: Record<string, number>;
  line: string;
  note?: string;
}
export interface RepStep {
  id: string;
  title: string;
  kind: RepKind;
  run: RunName;
  /** no run: show this line */
  line?: string;
  view(ctx: RepCtx): StepView;
}

export const REP_STEPS: RepStep[] = [
  {
    id: "nodes",
    title: "Πρώτα, τα πράγματα",
    kind: "nodes",
    run: "nodes",
    view: () => ({
      title: "Πρώτα, τα πράγματα",
      badge: "Έννοια",
      body: [
        "Ένας πίνακας βάζει τα στοιχεία σε σειρά. Ένα δέντρο τα βάζει σε ιεραρχία. Ο κόσμος όμως συνήθως δεν έχει ούτε σειρά ούτε ιεραρχία: πόλεις με δρόμους, άνθρωποι που γνωρίζονται, σελίδες με συνδέσμους.",
        `Αυτό το κρατά ένας **γράφος** (graph). Ξεκινά από ένα σύνολο πραγμάτων, τους **κόμβους** (nodes ή vertices). Εδώ ${NODES.length}: ${names(NODES)}.`,
      ],
      what: `Πάτα **Εκτέλεση**: κάθε κόμβος παίρνει έναν αριθμό, από 0 ως ${NODES.length - 1}, και μια άδεια λίστα στη σειρά του μπροστά.`,
      why: "Στον κώδικα οι κόμβοι είναι συνήθως αριθμοί, ώστε η λίστα του κόμβου i να είναι η θέση i ενός πίνακα: φτάνουμε σε αυτήν με μία ανάγνωση.",
      observe:
        "Οι κόμβοι δεν έχουν σειρά ή θέση. Το πού στέκονται στο διάγραμμα δεν σημαίνει τίποτα· σημαίνει μόνο ποιος ενώνεται με ποιον.",
    }),
  },
  {
    id: "edges",
    title: "…και οι συνδέσεις τους",
    kind: "edges",
    run: "edges",
    view: (c) => ({
      title: "…και οι συνδέσεις τους",
      badge: "Έννοια",
      body: [
        `Μετά έρχονται οι **ακμές** (edges): καθεμιά ενώνει δύο κόμβους. Αυτό είναι όλο. Ένας γράφος δεν έχει πρώτο κόμβο, ούτε ρίζα, ούτε σειρά.`,
        `Η συνδεδεμένη λίστα είναι γράφος όπου κάθε κόμβος έχει μία συνέχεια. Το δέντρο είναι γράφος χωρίς κύκλους. Ο γράφος είναι η γενική περίπτωση. Εδώ: ${G.edges.length} ακμές και **${c.counters.entries} εγγραφές**.`,
      ],
      what: "Πάτα **Εκτέλεση**: κάθε ακμή ζωγραφίζεται στο πάτωμα και γράφεται δύο φορές, μία στη λίστα του καθενός από τα δύο άκρα της.",
      why: "Η ακμή A–B δεν έχει κατεύθυνση: ο A είναι γείτονας του B και ο B του A. Όποιο από τα δύο ρωτήσουμε, πρέπει να τη βρει στη δική του λίστα.",
      observe: `Οι εγγραφές είναι πάντα διπλάσιες από τις ακμές: ${G.edges.length} ακμές, ${CELLS.entries} εγγραφές. Το άθροισμα των βαθμών όλων των κόμβων είναι 2E.`,
    }),
  },
  {
    id: "neighbours",
    title: "Γείτονες",
    kind: "neighbours",
    run: "neighbours",
    view: (c) => ({
      title: "Γείτονες",
      badge: "Έννοια",
      body: [
        `Δύο κόμβοι που τους ενώνει ακμή είναι **γείτονες** (neighbours). Ο B έχει ${c.idle.found.length}: ${names(c.idle.found)}. Το πλήθος τους είναι ο **βαθμός** (degree) του B.`,
        "Σχεδόν κάθε αλγόριθμος γράφων καταλήγει σε μία κίνηση, ξανά και ξανά: «για κάθε γείτονα αυτού του κόμβου…». Άρα ο τρόπος αποθήκευσης πρέπει να κάνει αυτή την κίνηση γρήγορη.",
      ],
      what: "Πάτα **Εκτέλεση**: ο κώδικας πάει στη λίστα του B και τη διαβάζει θέση θέση. Κάθε εγγραφή ανάβει και την ακμή της στον γράφο.",
      why: `Η λίστα του B έχει ακριβώς τους γείτονές του, ούτε έναν παραπάνω. Γι' αυτό διαβάζουμε ${reads(RUNS.neighbours)} κελιά, όσος είναι ο βαθμός.`,
      observe:
        "Ο BFS, ο DFS, ο Dijkstra και σχεδόν όλα τα επόμενα μαθήματα είναι αυτός ο βρόχος, μέσα σε έναν μεγαλύτερο.",
    }),
  },
  {
    id: "list",
    title: "Η λίστα γειτνίασης",
    kind: "list",
    run: "list",
    view: (c) => ({
      title: "Η λίστα γειτνίασης",
      badge: "Αποθήκευση",
      body: [
        `Ο συνηθισμένος τρόπος: για κάθε κόμβο, μια λίστα με τους γείτονές του, η **λίστα γειτνίασης** (adjacency list). Για τους γείτονες του E, πάμε στη λίστα του E και τη διαβάζουμε: ${of("E")}. **${c.counters.reads} αναγνώσεις.**`,
        `Πιάνει χώρο για κάθε κόμβο και κάθε ακμή και τίποτα παραπάνω: ${G.nodes.length} λίστες και ${CELLS.entries} εγγραφές, **${CELLS.list} κελιά**.`,
      ],
      what: "Πάτα **Εκτέλεση**: μόνο η σειρά του E διαβάζεται. Οι υπόλοιπες σειρές και οι κόμβοι που δεν μας αφορούν σβήνουν.",
      why: "Σχεδόν όλοι οι πραγματικοί γράφοι είναι **αραιοί** (sparse): τα περισσότερα ζεύγη κόμβων δεν ενώνονται. Η λίστα δεν πληρώνει τίποτα για όσα δεν υπάρχουν.",
      callout: {
        title: "Κόστος",
        text: "Χώρος O(V + E). Οι γείτονες ενός κόμβου διαβάζονται σε χρόνο ίσο με τον βαθμό του.",
      },
    }),
  },
  {
    id: "matrix",
    title: "Ο πίνακας γειτνίασης",
    kind: "matrix",
    run: "matrix",
    view: (c) => ({
      title: "Ο πίνακας γειτνίασης",
      badge: "Αποθήκευση",
      body: [
        `Ο άλλος τρόπος: ένα πλέγμα με μία γραμμή και μία στήλη για κάθε κόμβο, και **1** όπου δύο κόμβοι ενώνονται. Είναι ο **πίνακας γειτνίασης** (adjacency matrix).`,
        `«Ενώνεται ο C με τον F;» Μία ματιά: γραμμή C, στήλη F, **1**. «Ο C με τον D;» Γραμμή C, στήλη D, 0. ${c.counters.reads} ερωτήσεις, ${c.counters.reads} αναγνώσεις.`,
      ],
      what: "Πάτα **Εκτέλεση**: κάθε ερώτηση διαβάζει ακριβώς ένα κελί, εκεί που διασταυρώνονται η γραμμή και η στήλη.",
      why: "Η θέση του κελιού υπολογίζεται από τους δύο αριθμούς, όπως σε κάθε πίνακα. Δεν χρειάζεται να ψάξουμε τίποτα.",
      observe: `Χωρίς κατεύθυνση ο πίνακας είναι **συμμετρικός**: το κελί (C, F) και το (F, C) έχουν πάντα την ίδια τιμή. Τα ${CELLS.entries} ένα είναι οι ${CELLS.entries} εγγραφές της λίστας.`,
    }),
  },
  {
    id: "row",
    title: "Γείτονες στον πίνακα: όλη η γραμμή",
    kind: "row",
    run: "row",
    view: (c) => ({
      title: "Γείτονες στον πίνακα: όλη η γραμμή",
      badge: "Σύγκριση",
      body: [
        `Το πλέγμα όμως έχει ένα κελί για **κάθε** ζεύγος, είτε χρησιμοποιείται είτε όχι: ${G.nodes.length} × ${G.nodes.length} = **${CELLS.matrix} κελιά**, για ${CELLS.entries} ένα.`,
        `Και για τους γείτονες του E πρέπει να διαβάσουμε όλη τη γραμμή του: **${c.counters.reads} αναγνώσεις** για ${c.idle.found.length} γείτονες. Η λίστα έκανε ${reads(RUNS.list)}.`,
      ],
      what: "Πάτα **Εκτέλεση**: η γραμμή E διαβάζεται κελί κελί. Τα μηδενικά σβήνουν, τα ένα ανάβουν τους γείτονες.",
      why: "Ο πίνακας δεν ξέρει πού είναι τα ένα μιας γραμμής. Για να τα βρει, κοιτά όλα τα κελιά της, V κάθε φορά.",
      callout: {
        title: "Κόστος",
        text: "Χώρος O(V²). Καλός για μικρούς ή πυκνούς γράφους· σπάταλος για μεγάλους αραιούς.",
      },
    }),
  },
  {
    id: "ask",
    title: "Και η λίστα, για μία ακμή",
    kind: "ask",
    run: "ask",
    view: (c) => ({
      title: "Και η λίστα, για μία ακμή",
      badge: "Σύγκριση",
      body: [
        `Ανάποδα τώρα: «ενώνεται ο B με τον C;» στη λίστα. Δεν υπάρχει κελί (B, C) να το κοιτάξουμε· ψάχνουμε το C μέσα στη λίστα του B, θέση θέση.`,
        `Η απάντηση είναι όχι, αλλά για να το πούμε διαβάσαμε όλη τη λίστα: **${c.counters.reads} αναγνώσεις**. Ο πίνακας θα έκανε ${READS.BC.has.matrix}.`,
      ],
      what: "Πάτα **Εκτέλεση**: τα A, D και E δεν είναι C. Ο C μένει κόκκινος: δεν βρέθηκε.",
      why: "Η λίστα γρήγορα απαριθμεί, αργά απαντά για ένα ζεύγος: το «όχι» θέλει όλη τη λίστα, O(βαθμός).",
      observe:
        "Αν χρειάζεσαι και τα δύο γρήγορα, κράτα τους γείτονες σε **σύνολο** (HashSet) αντί για λίστα: ερώτηση ακμής σε O(1) κατά μέσο όρο, με περισσότερη μνήμη ανά εγγραφή.",
    }),
  },
  {
    id: "trap",
    title: "Παγίδα: η ακμή γράφτηκε μία φορά",
    kind: "trap",
    run: "trap",
    view: (c) => ({
      title: "Παγίδα: η ακμή γράφτηκε μία φορά",
      badge: "Παγίδα",
      body: [
        "Το πιο συχνό λάθος: το `addEdge` γράφει μόνο το `adj[u].add(v)` και ξεχνά το `adj[v].add(u)`. Ο γράφος στο πάτωμα είναι ίδιος· η αποθήκευση όχι.",
        `Οι ${G.edges.length} ακμές δίνουν μόνο ${c.counters.entries} εγγραφές αντί για ${CELLS.entries}. Ο D ενώνεται με τον B, αλλά η λίστα του είναι **άδεια**: από τον D δεν φτάνεις πουθενά.`,
      ],
      what: "Πάτα **Εκτέλεση**: κάθε ακμή γράφεται μία φορά, και η θέση που λείπει μένει κόκκινη με διακεκομμένη γραμμή. Στο τέλος ο κώδικας ζητά τους γείτονες του D.",
      why: "Ο κώδικας δεν κοιτά ποτέ τον γράφο στο πάτωμα, μόνο τις λίστες. Ό,τι λείπει από αυτές, για τον αλγόριθμο δεν υπάρχει.",
      observe: `Ένας BFS από τον D θα έβρισκε μόνο τον D. Τα tests με αφετηρία τον A θα περνούσαν, γιατί από τον A οι ακμές γράφτηκαν προς τα έξω.`,
    }),
  },
  {
    id: "directed",
    title: "Κατεύθυνση",
    kind: "directed",
    run: "directed",
    view: (c) => ({
      title: "Κατεύθυνση",
      badge: "Παραλλαγή",
      body: [
        "Μια ακμή μπορεί να έχει **κατεύθυνση**: μονόδρομος, ή «ακολουθεί» σε ένα κοινωνικό δίκτυο. Τότε ο γράφος λέγεται κατευθυνόμενος (directed) και το u → v γράφεται μόνο στη λίστα του u.",
        `Ο ίδιος κώδικας με την παγίδα είναι εδώ σωστός: ${GD.edges.length} ακμές, ${c.counters.entries} εγγραφές. Οι γείτονες του B είναι ${names(c.idle.found)}· ο A δείχνει στον B, αλλά ο B δεν τον βλέπει.`,
      ],
      what: "Πάτα **Εκτέλεση**: κάθε βέλος γράφει μία εγγραφή, στη λίστα από όπου ξεκινά. Μετά διαβάζεται η λίστα του B.",
      why: "Σε κατευθυνόμενο γράφο η λίστα του u κρατά τις **εξερχόμενες** ακμές του. Για τις εισερχόμενες («ποιος δείχνει στον B;») χρειάζεται δεύτερη λίστα, ή διάβασμα όλων.",
      observe: "Ο πίνακας παύει να είναι συμμετρικός: m[A][B] = 1 αλλά m[B][A] = 0.",
    }),
  },
  {
    id: "weights",
    title: "Βάρη",
    kind: "weights",
    run: "weights",
    view: (c) => ({
      title: "Βάρη",
      badge: "Παραλλαγή",
      body: [
        "Μια ακμή μπορεί να έχει και **βάρος**: έναν αριθμό για το πόσο κοστίζει να τη χρησιμοποιήσεις, π.χ. απόσταση ή χρόνο.",
        `Και οι δύο τρόποι αποθήκευσης επεκτείνονται εύκολα. Η λίστα κρατά το βάρος δίπλα σε κάθε γείτονα· ο πίνακας γράφει το βάρος εκεί που ήταν το 1. Η φθηνότερη ακμή του B πάει στον **${c.idle.best?.to}**, με βάρος ${c.idle.best?.w}.`,
      ],
      what: "Πάτα **Εκτέλεση**: η λίστα του B διαβάζεται και κρατάμε το μικρότερο βάρος ως τώρα.",
      why: "Το βάρος είναι στην ίδια εγγραφή με τον γείτονα, άρα δεν κοστίζει καμία επιπλέον ανάγνωση.",
      observe:
        "Με βάρη, ο πίνακας χρειάζεται μια τιμή για «καμία ακμή» που να μην είναι πιθανό βάρος: συνήθως ∞ ή null, όχι 0, γιατί μια ακμή μπορεί να έχει βάρος 0.",
    }),
  },
  {
    id: "cost",
    title: "Πόσο χώρο πιάνει ο καθένας",
    kind: "cost",
    run: "list",
    line: "nb-end",
    view: () => ({
      title: "Πόσο χώρο πιάνει ο καθένας",
      badge: "Σύνοψη",
      body: [
        `Κελιά ανά κόμβο, μετρημένα σε τυχαίους γράφους ως ${BIG.v} κόμβους: ο πίνακας θέλει **${decimal(BIG.matrix)}**, όσοι οι κόμβοι. Η λίστα αραιού γράφου (2 ακμές ανά κόμβο) θέλει **${decimal(BIG.sparse)}**, όσο κι αν μεγαλώσει.`,
        `Σε πυκνό γράφο, με τα μισά ζεύγη ενωμένα, η λίστα θέλει **${decimal(BIG.dense)}** ανά κόμβο: η λίστα παύει να κερδίζει, και ο πίνακας απαντά πιο γρήγορα.`,
      ],
      what: "Μία στήλη ανά 4 κόμβους. Πίσω ο πίνακας, στη μέση η λίστα πυκνού γράφου, μπροστά η λίστα αραιού γράφου, που μένει χαμηλή.",
      why: `Ο πίνακας μεγαλώνει με το V², η λίστα με το V + E. Για ${thousands(HUGE.v)} κόμβους με 10 γείτονες τον καθένα: λίστα ${thousands(HUGE.cells.list)} κελιά, πίνακας ${thousands(HUGE.v)} × ${thousands(HUGE.v)}, δηλαδή 10¹².`,
      observe:
        "Κανόνας: λίστα, εκτός αν ο γράφος είναι μικρός ή πυκνός, ή αν οι ερωτήσεις «υπάρχει η ακμή u–v;» είναι η κύρια δουλειά.",
    }),
  },
];

/** Execution context of step `k`. */
export function repCtx(k: number): RepCtx {
  const { kind, run, line } = REP_STEPS[k];
  const { trace, after } = RUNS[run];
  const end = trace[trace.length - 1];
  return {
    kind,
    micro: line ? [] : trace,
    idle: after,
    counters: end.counters ?? {},
    line: line ?? end.line!,
    note: line ? undefined : end.message,
  };
}
/** prefix of a full code label (nb-visit → nb) */
export const prefixOf = (line: string) => line.split("-")[0];

export function repSearchText(): { title: string; text: string }[] {
  return REP_STEPS.map((s, k) => {
    const v = s.view(repCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}
