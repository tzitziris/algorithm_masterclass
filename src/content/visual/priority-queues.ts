/**
 * Visual story of "Priority Queues": the most urgent first, a routine arrival,
 * an emergency that goes to the front, serving, ties with and without the
 * order of arrival, a change of priority through the map of places, the lazy
 * way, serving everyone (old entries thrown away), events in order of time,
 * and what a day of pushes, pops and changes costs.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  label,
  mixedCosts,
  still,
  traceChange,
  traceEvents,
  traceLazyChange,
  tracePop,
  tracePush,
  type Entry,
  type Event,
  type PQRun,
  type PQState,
} from "@/lib/algorithms/priority-queues/pq";
import type { Trace } from "@/lib/trace/types";

export type PQKind =
  | "concept"
  | "routine"
  | "urgent"
  | "pop"
  | "unfair"
  | "fair"
  | "change"
  | "lazy"
  | "drain"
  | "events"
  | "cost";

const entry = (name: string, pri: number, seq: number): Entry => ({ id: name, name, pri, seq });
export const FIRST = [entry("Α", 5, 1), entry("Β", 3, 2), entry("Γ", 4, 3)];
export const ROUTINE = entry("Δ", 6, 4);
export const URGENT = entry("Ε", 1, 5);
export const TIES = [entry("Α", 3, 1), entry("Β", 1, 2), entry("Γ", 3, 3)];
export const CHANGE = { name: "Δ", pri: 2 };
export const EVENTS: Event[] = [
  { name: "Α", time: 3 },
  { name: "Β", time: 1, then: { name: "Δ", delay: 3 } },
  { name: "Γ", time: 5 },
];

const empty = (fair: boolean) => still({ entries: [], fair });
const concept = tracePush(empty(true), FIRST);
const routine = tracePush(concept.after, [ROUTINE]);
const urgent = tracePush(routine.after, [URGENT]);
const pop = tracePop(urgent.after);
const unfairQueue = tracePush(empty(false), TIES).after;
const fairQueue = tracePush(empty(true), TIES).after;
const lazy = traceLazyChange(pop.after, CHANGE.name, CHANGE.pri, `${CHANGE.name}'`);

export const RUNS = {
  concept,
  routine,
  urgent,
  pop,
  unfair: tracePop(unfairQueue, 2),
  fair: tracePop(fairQueue, 2),
  change: traceChange(pop.after, CHANGE.name, CHANGE.pri),
  lazy,
  drain: tracePop(lazy.after, 99),
  events: traceEvents(EVENTS),
} satisfies Record<string, PQRun>;
type RunName = keyof typeof RUNS;
/** runs that empty the queue: before pressing run, show the queue they start from */
const BEFORE: Partial<Record<RunName, PQState>> = {
  drain: { ...lazy.after, path: [] },
  events: { ...RUNS.events.trace[0].state, current: undefined, say: undefined, now: 0 },
};

/** places on the shelves for a run: the most it ever holds */
export const roomFor = (run: PQRun, before?: PQState) => {
  const states = [...run.trace.map((t) => t.state), ...(before ? [before] : [])];
  return {
    waiting: Math.max(...states.map((s) => s.waiting.length), 1),
    served: Math.max(...states.map((s) => s.served.length), 1),
  };
};

/** a day of pushes, pops and changes, on queues of 100 to 3.000 */
export const COSTS = mixedCosts(30, 100);
export const BIG = COSTS[COSTS.length - 1];
export const count = (run: PQRun, name: "compares" | "swaps") =>
  run.trace.at(-1)?.counters?.[name] ?? 0;
/** thousands with a Greek point */
export const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ".");

export interface PQCtx {
  kind: PQKind;
  micro: Trace<PQState>;
  idle: PQState;
  counters: Record<string, number>;
  line: string;
  note?: string;
}
export interface PQStep {
  id: string;
  title: string;
  kind: PQKind;
  run: RunName;
  /** no run: show this line */
  line?: string;
  view(ctx: PQCtx): StepView;
}

const names = (xs: readonly Entry[]) => xs.map((e) => e.name).join(", ");
const labels = (xs: readonly Entry[]) => xs.map(label).join(", ");

export const PQ_STEPS: PQStep[] = [
  {
    id: "concept",
    title: "Ο πιο επείγων πρώτα",
    kind: "concept",
    run: "concept",
    view: (c) => ({
      title: "Ο πιο επείγων πρώτα",
      badge: "Έννοια",
      body: [
        "Μια απλή ουρά εξυπηρετεί όποιον περιμένει περισσότερο. Ένα τμήμα επειγόντων όχι: πρώτος περνά ο **πιο επείγων**, όποτε κι αν ήρθε.",
        `Μια **ουρά προτεραιότητας** (priority queue) κάνει το ίδιο. Κάθε στοιχείο έχει μια προτεραιότητα, εδώ ένα νούμερο: όσο μικρότερο, τόσο πιο επείγον. Φτάνουν ${labels(FIRST)}, και επόμενος είναι ο **${c.idle.entries[0].name}**.`,
      ],
      what: "Πάτα **Εκτέλεση**: το νούμερο του κόμβου είναι η προτεραιότητα, το γράμμα στη γωνία το όνομα. Μπροστά, οι ασθενείς με σειρά άφιξης.",
      why: "Η ουρά προτεραιότητας λέει **τι** κάνει: push, pop, peek. Ο binary heap είναι ο συνηθισμένος τρόπος να γίνει γρήγορα.",
      observe:
        "Η σειρά άφιξης, Α, Β, Γ, δεν έχει καμία σχέση με τη θέση στον heap. Σημασία έχει μόνο η προτεραιότητα.",
    }),
  },
  {
    id: "routine",
    title: "Μια συνηθισμένη άφιξη",
    kind: "routine",
    run: "routine",
    view: (c) => ({
      title: "Μια συνηθισμένη άφιξη",
      badge: "Push",
      body: [
        `Φτάνει ο ${ROUTINE.name} με προτεραιότητα ${ROUTINE.pri}: λιγότερο επείγων από όλους. Μπαίνει στην επόμενη ελεύθερη θέση.`,
        `Μία σύγκριση με τον γονιό του, και μένει εκεί. Τίποτε άλλο δεν κουνήθηκε. Επόμενος παραμένει ο ${c.idle.entries[0].name}.`,
      ],
      what: "Πάτα **Εκτέλεση**: ο νέος κόμβος εμφανίζεται κάτω, και στο ράφι της αναμονής στο τέλος.",
      why: "Το push είναι εισαγωγή στον heap: τελευταία θέση και sift up, όσο χρειάζεται. Εδώ δεν χρειάζεται καθόλου.",
      observe: `${c.counters.compares} σύγκριση. Όσοι λιγότεροι επείγοντες έρχονται, τόσο φθηνότερο το push.`,
    }),
  },
  {
    id: "urgent",
    title: "Ένα επείγον περιστατικό",
    kind: "urgent",
    run: "urgent",
    view: (c) => ({
      title: "Ένα επείγον περιστατικό",
      badge: "Push",
      body: [
        `Τελευταίος φτάνει ο ${URGENT.name}, με προτεραιότητα ${URGENT.pri}. Ξεκινά κάτω, όπως όλοι, αλλά είναι πιο επείγων από τον γονιό του: ανεβαίνει.`,
        `Ανεβαίνει ξανά, ως την κορυφή. Ο τελευταίος που ήρθε είναι ο επόμενος που θα εξυπηρετηθεί.`,
      ],
      what: "Πάτα **Εκτέλεση**: δύο ανταλλαγές, μόνο στον δρόμο του προς τη ρίζα.",
      why: "Δεν προσπέρασε όλους έναν έναν. Συγκρίθηκε μόνο με όσους ήταν πάνω από αυτόν, έναν ανά επίπεδο: O(log n).",
      observe: `${c.counters.swaps} ανταλλαγές για ${c.idle.entries.length} ασθενείς. Με ένα εκατομμύριο ασθενείς θα ήταν το πολύ 19.`,
    }),
  },
  {
    id: "pop",
    title: "Εξυπηρέτηση",
    kind: "pop",
    run: "pop",
    view: (c) => ({
      title: "Εξυπηρέτηση",
      badge: "Pop",
      body: [
        `Το pop() βγάζει τη ρίζα: εξυπηρετείται ο ${c.idle.served[0].name}. Ο τελευταίος της σειράς γεμίζει την κορυφή και κατεβαίνει.`,
        `Μόνος του, ο heap έφερε τον επόμενο πιο επείγοντα στην κορυφή: τον **${c.idle.entries[0].name}**, που είχε έρθει δεύτερος.`,
      ],
      what: "Πάτα **Εκτέλεση**: ο ασθενής που βγαίνει μεταφέρεται στο ράφι των εξυπηρετημένων.",
      why: "Το peek() κοιτάζει μόνο τη ρίζα, σε O(1). Το pop() τη βγάζει και επισκευάζει τον heap, σε O(log n).",
      observe:
        "Η σειρά εξυπηρέτησης φτιάχνεται την ώρα που ζητείται, ένα στοιχείο τη φορά. Δεν ταξινομείται ποτέ ολόκληρη η ουρά.",
    }),
  },
  {
    id: "unfair",
    title: "Ισοπαλία: ποιος πρώτος;",
    kind: "unfair",
    run: "unfair",
    view: (c) => ({
      title: "Ισοπαλία: ποιος πρώτος;",
      badge: "Παγίδα",
      body: [
        `Νέα ουρά: φτάνουν ${labels(TIES)}. Ο Α και ο Γ έχουν την ίδια προτεραιότητα, 3, και ο Α ήρθε πρώτος.`,
        `Βγάζουμε δύο. Μετά τον Β εξυπηρετείται ο **${c.idle.served[1].name}**, όχι ο Α. Η σύγκριση έλεγε μόνο «ίσοι», και ο heap δεν θυμάται ποιος ήρθε πρώτος.`,
      ],
      what: "Πάτα **Εκτέλεση**: ο Γ ανεβαίνει από το τέλος στην κορυφή, και ο Α δεν τον περνά, γιατί δεν είναι μικρότερος.",
      why: "Ο heap **δεν** είναι σταθερός (stable): για ίσες προτεραιότητες δεν κρατά τη σειρά άφιξης. Το ίδιο ισχύει για την `PriorityQueue` της Java.",
      observe:
        "Σε ένα νοσοκομείο, ή σε μια ουρά εργασιών με προθεσμίες, αυτό είναι bug: κάποιος μπορεί να περιμένει όσο ακόμη ίσοι του έρχονται μετά από αυτόν.",
    }),
  },
  {
    id: "fair",
    title: "Η σειρά άφιξης ως δεύτερο κριτήριο",
    kind: "fair",
    run: "fair",
    view: (c) => ({
      title: "Η σειρά άφιξης ως δεύτερο κριτήριο",
      badge: "Διόρθωση",
      body: [
        "Ίδιοι ασθενείς, αλλά τώρα κάθε εγγραφή κρατά και τον **αύξοντα αριθμό άφιξης**. Η σύγκριση κοιτά πρώτα την προτεραιότητα, και σε ισοπαλία τον αριθμό.",
        `Εξυπηρετούνται ${names(c.idle.served)}: ο Α πριν από τον Γ, όπως πρέπει.`,
      ],
      what: "Πάτα **Εκτέλεση**: τώρα ο Α ανεβαίνει πάνω από τον Γ, γιατί ήρθε πρώτος.",
      why: "Δύο εγγραφές δεν είναι πια ποτέ «ίσες», άρα η σειρά εξυπηρέτησης είναι μία και μοναδική.",
      observe:
        "Στη Java: `Comparator.comparingInt(Patient::priority).thenComparingLong(Patient::seq)`. Ο μετρητής άφιξης είναι ένα `long` που μόνο αυξάνεται.",
    }),
  },
  {
    id: "change",
    title: "Αλλαγή προτεραιότητας",
    kind: "change",
    run: "change",
    view: (c) => ({
      title: "Αλλαγή προτεραιότητας",
      badge: "Πράξη",
      body: [
        `Ο ${CHANGE.name} περιμένει με προτεραιότητα ${ROUTINE.pri}, αλλά η κατάστασή του χειροτερεύει: γίνεται ${CHANGE.pri}. Πού είναι μέσα στον heap;`,
        "Η ουρά κρατά δίπλα έναν **χάρτη θέσεων**, όνομα → θέση, που ενημερώνεται σε κάθε ανταλλαγή. Βρίσκει τη θέση σε O(1), αλλάζει την τιμή, και ο κόμβος ανεβαίνει.",
      ],
      what: `Πάτα **Εκτέλεση**: ο ${CHANGE.name} ανεβαίνει ως την κορυφή.`,
      why: "Χωρίς τον χάρτη θα έπρεπε να ψάξουμε όλο τον πίνακα, O(n), γιατί ο heap δεν δείχνει πού είναι ένα στοιχείο. Με τον χάρτη, η αλλαγή κοστίζει O(log n).",
      observe: `Επόμενος τώρα: ο ${c.idle.entries[0].name}. Αυτή η πράξη λέγεται **decrease-key**, και τη χρειάζεται ο αλγόριθμος του Dijkstra.`,
    }),
  },
  {
    id: "lazy",
    title: "Νέα εγγραφή αντί για αλλαγή",
    kind: "lazy",
    run: "lazy",
    view: (c) => ({
      title: "Νέα εγγραφή αντί για αλλαγή",
      badge: "Lazy",
      body: [
        "Η `PriorityQueue` της Java δεν έχει χάρτη θέσεων, άρα δεν μπορεί να αλλάξει μια προτεραιότητα γρήγορα. Το `remove(x)` κοστίζει O(n).",
        `Ο συνηθισμένος τρόπος: προσθέτουμε **νέα εγγραφή** ${CHANGE.name}${CHANGE.pri}, και την παλιά ${ROUTINE.name}${ROUTINE.pri} την αφήνουμε μέσα, σημειωμένη ως παλιά.`,
      ],
      what: "Πάτα **Εκτέλεση**: η παλιά εγγραφή γίνεται γκρι, η νέα ανεβαίνει κανονικά.",
      why: "Κανείς δεν ψάχνει την παλιά. Θα τη βρούμε μόνοι μας όταν φτάσει στην κορυφή, και τότε θα την πετάξουμε.",
      observe: `Η ουρά έχει τώρα ${c.idle.entries.length} εγγραφές για ${c.idle.waiting.length} ανθρώπους. Το κόστος είναι λίγη μνήμη, με κάθε push σε O(log n).`,
    }),
  },
  {
    id: "drain",
    title: "Όλοι εξυπηρετούνται",
    kind: "drain",
    run: "drain",
    view: () => ({
      title: "Όλοι εξυπηρετούνται",
      badge: "Pop",
      body: [
        `Βγάζουμε όλους, έναν έναν. Η σειρά εξυπηρέτησης είναι ${names(RUNS.drain.after.served.slice(1))}, ενώ η σειρά άφιξης ήταν ${names(FIRST)}, ${ROUTINE.name}.`,
        `Στο τέλος βγαίνει και η παλιά εγγραφή ${ROUTINE.name}${ROUTINE.pri}. Ο ${ROUTINE.name} έχει ήδη εξυπηρετηθεί, άρα την πετάμε χωρίς να την εξυπηρετήσουμε ξανά.`,
      ],
      what: "Πάτα **Εκτέλεση**: σε κάθε pop ο επόμενος πιο επείγων ανεβαίνει μόνος του στην κορυφή.",
      why: "Το pop της lazy ουράς επαναλαμβάνεται όσο βγαίνουν παλιές εγγραφές. Κάθε παλιά εγγραφή πετιέται μία φορά, άρα το συνολικό κόστος μένει O(log n) ανά πράξη, κατά μέσο όρο.",
      observe:
        "Αν οι αλλαγές είναι πολύ περισσότερες από τα pop, οι παλιές εγγραφές συσσωρεύονται. Τότε αξίζει ο χάρτης θέσεων, ή μια περιοδική ανακατασκευή.",
    }),
  },
  {
    id: "events",
    title: "Γεγονότα στον χρόνο",
    kind: "events",
    run: "events",
    view: () => ({
      title: "Γεγονότα στον χρόνο",
      badge: "Εφαρμογή",
      body: [
        "Σε μια προσομοίωση, η προτεραιότητα είναι ο **χρόνος**. Βγάζουμε πάντα το νωρίτερο γεγονός, και το ρολόι πηγαίνει κατευθείαν εκεί.",
        `Ένα γεγονός μπορεί να προκαλέσει άλλο, αργότερα: εδώ το Β φέρνει το Δ, 3 μονάδες μετά. Τα γεγονότα έγιναν με τη σειρά ${RUNS.events.after.served.map((e) => `${e.name}@${e.pri}`).join(", ")}.`,
      ],
      what: "Πάτα **Εκτέλεση**: το Δ μπαίνει στην ουρά ενώ η προσομοίωση τρέχει, και βγαίνει στη σωστή του στιγμή.",
      why: "Το ρολόι δεν προχωρά μονάδα μονάδα. Πηδά από γεγονός σε γεγονός, όσο αραιά κι αν είναι.",
      observe:
        "Έτσι δουλεύουν και οι χρονοπρογραμματιστές: ο `ScheduledThreadPoolExecutor` πίσω από το `@Scheduled` κρατά τις εργασίες σε heap, με προτεραιότητα την ώρα εκτέλεσης.",
    }),
  },
  {
    id: "cost",
    title: "Μια μέρα στα επείγοντα",
    kind: "cost",
    run: "pop",
    line: "po-take",
    view: () => ({
      title: "Μια μέρα στα επείγοντα",
      badge: "Σύνοψη",
      body: [
        `Πράξεις push, pop και αλλαγή προτεραιότητας εναλλάξ, σε ουρές ως ${thousands(BIG.n)} ασθενών. Κατά μέσο όρο ανά πράξη: αταξινόμητη λίστα **${thousands(BIG.unsorted)}**, ταξινομημένη **${thousands(BIG.sorted)}**, heap με χάρτη θέσεων **${BIG.heap}** βήματα.`,
        "Push, pop και αλλαγή: O(log n). Peek: O(1).",
      ],
      what: "Μία στήλη για κάθε εκατό ασθενείς: η στήλη 30 είναι οι 3.000. Πίσω η αταξινόμητη, στη μέση η ταξινομημένη, μπροστά ο heap, στην ίδια κλίμακα.",
      why: "Στην αλλαγή προτεραιότητας και οι δύο λίστες πρέπει πρώτα να **βρουν** τον ασθενή, και η ταξινομημένη να τον ξαναβάλει στη θέση του. Ο heap τον βρίσκει μέσω του χάρτη.",
      observe:
        "Τα βήματα είναι συγκρίσεις και μετακινήσεις από πραγματική εκτέλεση. Τα ίδια δεδομένα, η ίδια σειρά πράξεων, για τις τρεις υλοποιήσεις.",
    }),
  },
];

/** Execution context of step `k`. */
export function pqCtx(k: number): PQCtx {
  const { kind, run, line } = PQ_STEPS[k];
  const { trace, after } = RUNS[run];
  const end = trace[trace.length - 1];
  return {
    kind,
    micro: line ? [] : trace,
    idle: line ? after : (BEFORE[run] ?? after),
    counters: end.counters ?? {},
    line: line ?? end.line!,
    note: line ? undefined : end.message,
  };
}
/** prefix of a full code label (up-swap → up) */
export const prefixOf = (line: string) => line.split("-")[0];

export function pqSearchText(): { title: string; text: string }[] {
  return PQ_STEPS.map((s, k) => {
    const v = s.view(pqCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}
