/**
 * Visual story of "Queues": 10, 20, 30 wait, 40 arrives. One linked queue runs
 * through steps 1–6 (enqueue, peek, two dequeues, empty, error); then the same
 * dequeue on a plain array, a printer whose jobs pile up, and the costs.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  arrayMoves,
  makeQueue,
  traceArrayDequeue,
  traceQueue,
  type QRun,
  type QState,
} from "@/lib/algorithms/queues/queue";
import { makeStack, traceStack } from "@/lib/algorithms/stacks/stack";
import type { Trace } from "@/lib/trace/types";

export type QKind =
  "intro" | "enqueue" | "peek" | "dequeue" | "fifo" | "empty" | "array" | "jobs" | "recap";

export const ARRIVALS = ["10", "20", "30", "40"];
export const START = makeQueue(ARRIVALS.slice(0, 3), [ARRIVALS[3]]);
const ENQ = traceQueue(START, [{ kind: "enqueue", label: "40" }]);
const PEEK = traceQueue(ENQ.after, [{ kind: "peek" }]);
const DEQ1 = traceQueue(PEEK.after, [{ kind: "dequeue" }]);
const DEQ2 = traceQueue(DEQ1.after, [{ kind: "dequeue" }]);
const EMPTY = traceQueue(DEQ2.after, [
  { kind: "dequeue" },
  { kind: "dequeue" },
  { kind: "dequeue" },
]);
const ARRAY = traceArrayDequeue(ARRIVALS);
const JOBS = traceQueue(makeQueue([]), [
  { kind: "enqueue", label: "doc" },
  { kind: "enqueue", label: "img" },
  { kind: "dequeue" },
  { kind: "enqueue", label: "pdf" },
  { kind: "enqueue", label: "zip" },
  { kind: "dequeue" },
]);
export const RUNS = {
  enqueue: ENQ,
  peek: PEEK,
  dequeue1: DEQ1,
  dequeue2: DEQ2,
  empty: EMPTY,
  array: ARRAY,
  jobs: JOBS,
};

/** The same arrivals through a real stack: the order they come out. */
export const STACK_ORDER = traceStack(makeStack([], 4), [
  ...ARRIVALS.map((label) => ({ kind: "push" as const, label })),
  ...ARRIVALS.map(() => ({ kind: "pop" as const })),
]).after.output.map((i) => i.label);
export const QUEUE_ORDER = EMPTY.after.output.map((i) => i.label);

/** Real cost of one dequeue with n waiting: array moves and linked pointer writes. */
export const dequeueCost = (n: number) => {
  const labels = Array.from({ length: n }, (_, i) => String(i));
  return {
    n,
    moves: arrayMoves([{ kind: "dequeue" }], labels),
    writes: traceQueue(makeQueue(labels), [{ kind: "dequeue" }]).trace.at(-1)!.counters!.writes,
  };
};

export interface QCtx {
  kind: QKind;
  idle: QState;
  micro: Trace<QState>;
  counters: Record<string, number>;
  line: string;
  note?: string;
}

export interface QStep {
  id: string;
  title: string;
  kind: QKind;
  view(ctx: QCtx): StepView;
}

const last = (r: QRun) => r.trace.at(-1)!.counters!;

export const QUEUE_STEPS: QStep[] = [
  {
    id: "what",
    title: "Τι είναι ουρά",
    kind: "intro",
    view: () => ({
      title: "Τι είναι ουρά",
      badge: "Έννοια",
      body: [
        "Μια ουρά (queue) είναι μια σειρά αναμονής: μπαίνεις από πίσω, φεύγεις από μπροστά, και κανείς δεν προσπερνά.",
        "Άρα όποιος μπήκε **πρώτος** βγαίνει **πρώτος**: FIFO, first in, first out.",
      ],
      what: "Τρία ράφια. Πίσω η **είσοδος**: το 40 μόλις ήρθε. Στη μέση η **ουρά**, με τα 10, 20, 30. Μπροστά η **έξοδος**, ακόμη άδεια. Ο αριθμός κάθε στήλης είναι η σειρά άφιξης.",
      why: "Όταν η δουλειά έρχεται πιο γρήγορα απ' όσο προλαβαίνεις να την κάνεις, κάπου πρέπει να περιμένει, και με δίκαιη σειρά.",
      observe:
        "Δύο δείκτες αρκούν: ο **front** σε αυτόν που φεύγει πρώτος και ο **rear** σε αυτόν που ήρθε τελευταίος.",
      callout: {
        title: "Εικόνα",
        text: "Η ουρά στο ταμείο: εξυπηρετείται όποιος περιμένει περισσότερη ώρα.",
      },
    }),
  },
  {
    id: "enqueue",
    title: "enqueue",
    kind: "enqueue",
    view: () => ({
      title: "enqueue",
      badge: "Πράξη",
      body: [
        "Η **enqueue(x)** βάζει ένα νέο στοιχείο στο τέλος της ουράς. Το 40 μπαίνει πίσω από το 30.",
        "Δύο εγγραφές: ο παλιός τελευταίος δείχνει στον νέο, και ο rear μετακινείται στον νέο.",
      ],
      what: "Πάτα **Εκτέλεση**: το 40 κατεβαίνει στη στήλη του, εμφανίζεται το βέλος 30 → 40 (μπλε), και μετά ο rear πάει στο 40.",
      why: "Επειδή κρατάς τον rear, δεν χρειάζεται να διασχίσεις την ουρά για να βρεις το τέλος της.",
      observe:
        "Η σειρά των δύο εγγραφών έχει σημασία. Αν αλλάξεις πρώτα τον rear, χάνεις τον παλιό τελευταίο και δεν μπορείς να τον συνδέσεις.",
      callout: {
        title: "Κόστος",
        text: "O(1): δύο εγγραφές δεικτών, όση κι αν είναι η ουρά.",
      },
    }),
  },
  {
    id: "peek",
    title: "peek",
    kind: "peek",
    view: () => ({
      title: "peek",
      badge: "Πράξη",
      body: [
        "Η **peek()** σου λέει ποιος είναι επόμενος, χωρίς να τον βγάλει. Θα τη δεις και ως front().",
        "Μετά, η ουρά είναι ακριβώς όπως ήταν.",
      ],
      what: "Το 10 γίνεται πορτοκαλί και η ετικέτα γράφει front → 10. Τίποτα δεν μετακινείται.",
      why: "Ο πρώτος είναι πάντα εκεί που δείχνει ο front: O(1).",
      observe: "Στη στοίβα, το peek θα έδινε το 40: αυτόν που ήρθε τελευταίος.",
    }),
  },
  {
    id: "dequeue",
    title: "dequeue",
    kind: "dequeue",
    view: () => ({
      title: "dequeue",
      badge: "Πράξη",
      body: [
        "Η **dequeue()** βγάζει τον πρώτο και τον επιστρέφει. Το 10 περίμενε περισσότερο απ' όλους, άρα φεύγει το 10.",
        "Στο ταμείο όλοι θα έκαναν ένα βήμα μπροστά. Εδώ κανείς δεν κουνιέται: προχωρά μόνο ο **front**.",
      ],
      what: "Πάτα **Εκτέλεση**: το 10 πηγαίνει στο ράφι της εξόδου (κόκκινο) και ο front περνά στο 20.",
      why: "Ο κόμβος 10 ήξερε ήδη ποιος είναι πίσω του, οπότε αρκεί front = front.next. Μία εγγραφή.",
      observe: "Η στήλη 1 έμεινε κενή. Η ουρά δεν ξεκινά πια από την αρχή του ραφιού.",
    }),
  },
  {
    id: "fifo",
    title: "Πρώτο μέσα, πρώτο έξω",
    kind: "fifo",
    view: () => ({
      title: "Πρώτο μέσα, πρώτο έξω",
      badge: "Ιδέα",
      body: [
        "Άλλο ένα dequeue και βγαίνει το 20. Μπήκαν 10, 20, 30, 40 και βγαίνουν 10, 20, …",
        "Η ουρά δίνει τα πράγματα με τη **σειρά που ήρθαν**. Η στοίβα τα δίνει ανάποδα.",
      ],
      what: "Κάθε κύβος κατέβηκε ίσια κάτω, στην ίδια στήλη. Η έξοδος είναι αντίγραφο της εισόδου: έτσι μοιάζει το FIFO.",
      why: "Στην ουρά προσθέτεις στη μία άκρη και αφαιρείς από την άλλη. Στη στοίβα γίνονται και τα δύο στην ίδια άκρη, και γι' αυτό η σειρά αντιστρέφεται.",
      observe: `Στο πάνελ, οι ίδιες αφίξεις μέσα από μια στοίβα: ${STACK_ORDER.join(", ")}.`,
    }),
  },
  {
    id: "empty",
    title: "Άδεια ουρά",
    kind: "empty",
    view: () => ({
      title: "Άδεια ουρά",
      badge: "Ακραία περίπτωση",
      body: [
        "Φεύγουν και τα 30 και 40. Όταν βγει ο τελευταίος, ο front γίνεται null, και τότε πρέπει να γίνει null **και ο rear**.",
        "Ένα ακόμη dequeue δεν έχει ποιον να βγάλει: **σφάλμα**.",
      ],
      what: "Πάτα **Εκτέλεση**: δύο dequeue αδειάζουν την ουρά, οι δύο δείκτες γίνονται null, και το τρίτο dequeue δίνει κόκκινο σφάλμα.",
      why: "Αν ο rear έμενε στο 40, η επόμενη enqueue θα έγραφε 40.next = νέος, ο front θα έμενε null, και το νέο στοιχείο θα χανόταν.",
      observe: "Το ίδιο ισχύει ανάποδα: η πρώτη enqueue σε άδεια ουρά γράφει και τον front.",
      callout: {
        title: "Στη Java",
        text: "remove() και element() πετούν εξαίρεση σε άδεια ουρά. poll() και peek() επιστρέφουν null.",
      },
    }),
  },
  {
    id: "array",
    title: "Γιατί όχι ένας πίνακας;",
    kind: "array",
    view: () => ({
      title: "Γιατί όχι ένας πίνακας;",
      badge: "Υλοποίηση",
      body: [
        "Η πρώτη ιδέα είναι ένας πίνακας με τον πρώτο πάντα στη θέση [0]. Η enqueue είναι εύκολη, αλλά όταν φύγει ο πρώτος, **όλοι** πρέπει να κάνουν ένα βήμα.",
        `Εδώ, για να φύγει το 10, έγιναν ${last(ARRAY).moves} μετακινήσεις. Με χίλιους στην ουρά θα γίνονταν 999.`,
      ],
      what: "Πάτα **Εκτέλεση**: το 10 φεύγει, και τα 20, 30, 40 μετακινούνται ένα-ένα (μωβ) μία θέση αριστερά.",
      why: "Η dequeue γίνεται O(n). Για να αδειάσεις ουρά με n στοιχεία χρειάζονται n(n − 1)/2 μετακινήσεις: O(n²).",
      observe:
        "Αυτό ακριβώς κάνει το list.pop(0) στην Python και το remove(0) του ArrayList στη Java.",
      callout: {
        title: "Επόμενο μάθημα",
        text: "Ένας πίνακας μπορεί να γίνει πολύ καλή ουρά, αν αντί για τα στοιχεία μετακινείς τον front. Αυτό είναι το Circular Buffer.",
      },
    }),
  },
  {
    id: "jobs",
    title: "Πού τις συναντάς",
    kind: "jobs",
    view: () => ({
      title: "Πού τις συναντάς",
      badge: "Στην πράξη",
      body: [
        "Στέλνεις αρχεία στον εκτυπωτή. Έρχονται πιο γρήγορα απ' όσο τυπώνονται, άρα περιμένουν, και βγαίνουν με τη σειρά που τα έστειλες.",
        "Το ίδιο γίνεται με τα requests σε έναν web server, τα πλήκτρα που πατάς, και τα μηνύματα ανάμεσα σε υπηρεσίες (Kafka, RabbitMQ).",
      ],
      what: "Πάτα **Εκτέλεση**: αφίξεις και εκτυπώσεις ανακατεμένες. Στο τέλος έχουν τυπωθεί δύο και περιμένουν άλλα δύο.",
      why: "Η ουρά απορροφά τις απότομες αυξήσεις. Όποιος στέλνει δεν χρειάζεται να περιμένει όποιον δουλεύει.",
      observe: `Μπήκαν ${JOBS.after.items.length + JOBS.after.output.length}, βγήκαν ${JOBS.after.output.length}. Αν οι αφίξεις είναι μόνιμα περισσότερες, η ουρά μεγαλώνει χωρίς όριο, γι' αυτό στην πράξη βάζεις ανώτατο μέγεθος.`,
      callout: {
        title: "Και στους αλγορίθμους",
        text: "Η αναζήτηση κατά πλάτος (BFS) εξερευνά έναν γράφο επίπεδο-επίπεδο με μια ουρά.",
      },
    }),
  },
  {
    id: "recap",
    title: "Τι κοστίζει",
    kind: "recap",
    view: () => ({
      title: "Τι κοστίζει",
      badge: "Σύνοψη",
      body: [
        "enqueue, dequeue, peek, isEmpty: όλα **O(1)**, αρκεί να κρατάς και τους δύο δείκτες και να μη μετακινείς στοιχεία.",
        "Στη Java γράψε `Queue<T> q = new ArrayDeque<>()` με offer, poll, peek. Η LinkedList δουλεύει κι αυτή, αλλά με έναν κόμβο στη μνήμη ανά στοιχείο.",
      ],
      what: "Στο πάνελ, το κόστος κάθε πράξης και η σωστή κλάση της Java για κάθε περίπτωση.",
      why: "Κάθε πράξη αγγίζει μόνο μία άκρη. Το μέγεθος της ουράς δεν παίζει ρόλο.",
      observe:
        "Το PriorityQueue, παρά το όνομά του, δεν είναι FIFO: βγάζει πρώτο το μικρότερο στοιχείο, όχι το παλιότερο.",
      callout: {
        title: "Στις συνεντεύξεις",
        text: "Ουρά χρειάζεσαι όταν η σειρά άφιξης μετρά: BFS, επίπεδα δέντρου, τελευταία k γεγονότα, παραγωγός–καταναλωτής.",
      },
    }),
  },
];

/** The state before the first operation, as a first frame to play from. */
function withBefore(run: QRun, beforeLine: string): Trace<QState> {
  const counters = Object.fromEntries(Object.keys(last(run)).map((k) => [k, 0]));
  return [
    { state: run.before, line: beforeLine, message: "Πριν από την πράξη.", counters },
    ...run.trace,
  ];
}

/** Execution context of step `k`. */
export function queueCtx(k: number): QCtx {
  const { kind } = QUEUE_STEPS[k];
  const of = (micro: Trace<QState>): QCtx => {
    const end = micro[micro.length - 1];
    return {
      kind,
      idle: end.state,
      micro,
      counters: end.counters ?? {},
      line: end.line!,
      note: end.message,
    };
  };
  switch (kind) {
    case "intro":
      return { kind, idle: START, micro: [], counters: {}, line: "qu-begin" };
    case "enqueue":
      return of(withBefore(ENQ, "en-begin"));
    case "peek":
      return { ...of(PEEK.trace), micro: [] };
    case "dequeue":
      return of(withBefore(DEQ1, "dq-begin"));
    case "fifo":
      return of(withBefore(DEQ2, "dq-begin"));
    case "empty":
      return of(withBefore(EMPTY, "dq-begin"));
    case "array":
      return of(withBefore(ARRAY, "ar-begin"));
    case "jobs":
      return of(withBefore(JOBS, "en-begin"));
    case "recap":
      return {
        kind,
        idle: { ...ENQ.after, hot: undefined, wrote: undefined },
        micro: [],
        counters: {},
        line: "qu-begin",
      };
  }
}

/** prefix of a full code label (en-link → en) */
export const prefixOf = (line: string) => line.split("-")[0];

export function queueSearchText(): { title: string; text: string }[] {
  return QUEUE_STEPS.map((s, k) => {
    const v = s.view(queueCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}
