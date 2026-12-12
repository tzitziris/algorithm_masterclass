/**
 * Visual story of "Circular Buffer": one buffer of 6 cells, shown twice: bent
 * into a ring (the idea) and flat (what is in memory). The values 11, 22, 33…
 * arrive in order, so the order of the queue can be read off at a glance.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  liveValues,
  makeRing,
  traceRing,
  type RingOp,
  type RingRun,
  type RingState,
} from "@/lib/algorithms/circular-buffer/ring";
import type { Trace } from "@/lib/trace/types";

export type RBKind =
  "intro" | "enqueue" | "dequeue" | "wrap" | "reuse" | "full" | "drain" | "put" | "recap";

const enq = (...xs: number[]): RingOp[] => xs.map((x) => ({ kind: "enqueue", label: String(x) }));
const deq = (n: number): RingOp[] => Array.from({ length: n }, () => ({ kind: "dequeue" }));

export const CAP = 6;
export const START = makeRing(CAP);
const ENQ = traceRing(START, enq(11, 22, 33, 44));
const DEQ = traceRing(ENQ.after, deq(2));
const WRAP = traceRing(DEQ.after, enq(55, 66));
const REUSE = traceRing(WRAP.after, enq(77));
const FULL = traceRing(REUSE.after, enq(88, 99));
const DRAIN = traceRing(FULL.after, deq(CAP));
const PUT = traceRing(FULL.after, [{ kind: "put", label: "99" }]);
export const RUNS = {
  enqueue: ENQ,
  dequeue: DEQ,
  wrap: WRAP,
  reuse: REUSE,
  full: FULL,
  drain: DRAIN,
  put: PUT,
};

export interface RBCtx {
  kind: RBKind;
  idle: RingState;
  micro: Trace<RingState>;
  counters: Record<string, number>;
  line: string;
  note?: string;
}

export interface RBStep {
  id: string;
  title: string;
  kind: RBKind;
  view(ctx: RBCtx): StepView;
}

const list = (s: RingState) => liveValues(s).join(", ");

export const RB_STEPS: RBStep[] = [
  {
    id: "idea",
    title: "Ένας πίνακας, ένας κύκλος",
    kind: "intro",
    view: () => ({
      title: "Ένας πίνακας, ένας κύκλος",
      badge: "Ιδέα",
      body: [
        "Στο προηγούμενο μάθημα, η ουρά σε απλό πίνακα μετακινούσε όλους σε κάθε dequeue: O(n). Η λύση είναι να **μην κουνιούνται τα στοιχεία, αλλά οι δείκτες**.",
        "Ο **head** δείχνει από πού φεύγει το παλιότερο, ο **tail** πού θα γραφτεί το επόμενο. Και όταν κάποιος φτάσει στο τέλος, συνεχίζει από την αρχή.",
      ],
      what: `Ο ίδιος πίνακας ${CAP} κελιών, δύο φορές. Πάνω λυγισμένος σε **κύκλο**, με τον head και τον tail σαν δείκτες ρολογιού. Κάτω όπως είναι πραγματικά στη **μνήμη**, σε ευθεία.`,
      why: "Στη μνήμη δεν υπάρχουν κύκλοι. Ο κύκλος είναι μόνο ένας κανόνας για το ποιο κελί έρχεται μετά το τελευταίο: το κελί 0.",
      observe: "Η ουρά είναι άδεια, άρα head και tail ξεκινούν στο ίδιο κελί.",
      callout: {
        title: "Εικόνα",
        text: "Ένα ρολόι με δύο δείκτες που γυρίζουν προς την ίδια κατεύθυνση. Η ουρά είναι το τόξο ανάμεσά τους.",
      },
    }),
  },
  {
    id: "enqueue",
    title: "enqueue: γράφεις στον tail",
    kind: "enqueue",
    view: () => ({
      title: "enqueue: γράφεις στον tail",
      badge: "Πράξη",
      body: [
        "Κάθε νέο στοιχείο γράφεται στο κελί που δείχνει ο **tail**, και μετά ο tail προχωρά ένα κελί.",
        `Μετά από τέσσερα enqueue (${list(ENQ.after)}), ο tail είναι στο ${ENQ.after.tail}.`,
      ],
      what: "Πάτα **Εκτέλεση**: κάθε τιμή εμφανίζεται ταυτόχρονα στον κύκλο και στη μνήμη, και ο πορτοκαλί δείκτης προχωρά.",
      why: "Μία εγγραφή στον πίνακα και μία πρόσθεση. Δεν δεσμεύεται μνήμη, ούτε αντιγράφεται τίποτα: O(1).",
      observe:
        "Ο tail δείχνει πάντα το πρώτο **ελεύθερο** κελί, όχι το τελευταίο στοιχείο. Εύκολο να μπερδευτεί.",
    }),
  },
  {
    id: "dequeue",
    title: "dequeue: διαβάζεις από τον head",
    kind: "dequeue",
    view: () => ({
      title: "dequeue: διαβάζεις από τον head",
      badge: "Πράξη",
      body: [
        "Διαβάζεις το κελί που δείχνει ο **head**, και ο head προχωρά. Φεύγουν τα 11 και 22.",
        `Κανένα άλλο στοιχείο δεν κουνήθηκε: η ουρά απλώς ξεκινά τώρα από το κελί ${DEQ.after.head}.`,
      ],
      what: "Πάτα **Εκτέλεση**: ο τιρκουάζ δείκτης προχωρά δύο κελιά. Στη μνήμη, οι παλιές τιμές μένουν ξεθωριασμένες.",
      why: "Δεν χρειάζεται να σβήσεις την παλιά τιμή: το κελί είναι έξω από το διάστημα head … tail, άρα κανείς δεν θα την ξαναδιαβάσει.",
      observe: "Τα κελιά 0 και 1 είναι ελεύθερα, αλλά βρίσκονται στην αρχή, πίσω από την ουρά.",
      callout: {
        title: "Με αντικείμενα",
        text: "Στη Java, γράψε data[head] = null πριν προχωρήσεις. Αλλιώς ο πίνακας κρατά ζωντανό ένα αντικείμενο που δεν χρειάζεται κανείς.",
      },
    }),
  },
  {
    id: "wrap",
    title: "Το τέλος ενώνεται με την αρχή",
    kind: "wrap",
    view: () => ({
      title: "Το τέλος ενώνεται με την αρχή",
      badge: "Αναδίπλωση",
      body: [
        "Μπαίνουν τα 55 και 66, στα κελιά 4 και 5. Ο tail θα πήγαινε στο 6, αλλά κελί 6 δεν υπάρχει.",
        "Αντί γι' αυτό: tail = (5 + 1) mod 6 = **0**. Το «mod χωρητικότητα» είναι όλη η ιδέα του μαθήματος.",
      ],
      what: "Πάτα **Εκτέλεση**: στον κύκλο, ο tail κάνει ένα συνηθισμένο βήμα. Στη μνήμη, το ίδιο βήμα είναι άλμα από το κελί 5 στο κελί 0.",
      why: "Το υπόλοιπο της διαίρεσης με το 6 είναι πάντα 0 έως 5. Άρα ο δείκτης δεν μπορεί ποτέ να βγει έξω από τον πίνακα.",
      observe:
        "Ο tail είναι τώρα **αριστερά** από τον head. Δεν είναι λάθος: σημαίνει ότι η ουρά φτάνει ως το τέλος του πίνακα.",
    }),
  },
  {
    id: "reuse",
    title: "Ξαναχρησιμοποιείς τον χώρο",
    kind: "reuse",
    view: () => ({
      title: "Ξαναχρησιμοποιείς τον χώρο",
      badge: "Αναδίπλωση",
      body: [
        "Το 77 γράφεται στο κελί 0, πάνω από το παλιό 11. Ο χώρος που άδειασε στην αρχή δεν πήγε χαμένος.",
        `Στη μνήμη η σειρά φαίνεται λάθος: 77 πρώτο. Αν όμως ξεκινήσεις από τον head και ακολουθήσεις τον κύκλο, διαβάζεις **${list(REUSE.after)}**.`,
      ],
      what: "Το τόξο μέσα στον κύκλο δείχνει την ουρά από το παλιότερο προς το νεότερο. Ο μικρός αριθμός πάνω στους κύβους είναι η σειρά τους.",
      why: "Το i-οστό στοιχείο της ουράς βρίσκεται στο κελί (head + i) mod 6. Αυτός ο τύπος αρκεί για να τη διασχίσεις.",
      observe:
        "Στη μνήμη η ουρά είναι κομμένη στα δύο: κελιά 2 έως 5, και κελί 0. Στον κύκλο είναι ένα συνεχόμενο τόξο.",
    }),
  },
  {
    id: "full",
    title: "Γεμάτος",
    kind: "full",
    view: () => ({
      title: "Γεμάτος",
      badge: "Ακραία περίπτωση",
      body: [
        `Το 88 μπαίνει στο κελί 1 και ο buffer γεμίζει: ${CAP} από ${CAP}. Ο tail έφτασε τον head από πίσω.`,
        "Το 99 δεν χωρά. Αν γραφόταν, θα έσβηνε το 33, που περιμένει ακόμη. Άρα **σφάλμα**.",
      ],
      what: "Πάτα **Εκτέλεση**: οι δύο δείκτες καταλήγουν στο ίδιο κελί, και η επόμενη enqueue απορρίπτεται.",
      why: "Η χωρητικότητα είναι σταθερή από σχεδιασμό. Μια ουρά με όριο αναγκάζει τον παραγωγό να περιμένει, αντί να γεμίζει η μνήμη.",
      observe: "head = tail. Το ίδιο ακριβώς ίσχυε και στην αρχή, όταν η ουρά ήταν **άδεια**.",
    }),
  },
  {
    id: "drain",
    title: "head = tail: άδειος ή γεμάτος;",
    kind: "drain",
    view: () => ({
      title: "head = tail: άδειος ή γεμάτος;",
      badge: "Παγίδα",
      body: [
        "Βγάζουμε και τα έξι. Ο head κάνει έναν ολόκληρο γύρο και ξαναβρίσκει τον tail, στο ίδιο κελί όπου ήταν όταν ο buffer ήταν γεμάτος.",
        "Οι δείκτες είναι ίδιοι και στις δύο περιπτώσεις. Μόνο το **size** ξεχωρίζει το άδειο (0) από το γεμάτο (6).",
      ],
      what: "Πάτα **Εκτέλεση** και σύγκρινε με το προηγούμενο βήμα: ίδιοι δείκτες, άλλο size.",
      why: "Η απόσταση από τον head στον tail, mod 6, δίνει 0 έως 5: έξι τιμές. Τα πιθανά μεγέθη όμως είναι επτά, από 0 έως 6.",
      observe: `Βγήκαν ${DRAIN.after.out.slice(-CAP).join(", ")}: με τη σειρά άφιξης, παρότι στη μνήμη ήταν ανακατεμένα.`,
      callout: {
        title: "Εναλλακτικά",
        text: "Κρατάς πάντα ένα κελί κενό: άδειος όταν head = tail, γεμάτος όταν (tail + 1) mod cap = head. Χάνεις ένα κελί, γλιτώνεις τον μετρητή.",
      },
    }),
  },
  {
    id: "put",
    title: "Κράτα μόνο τα πρόσφατα",
    kind: "put",
    view: () => ({
      title: "Κράτα μόνο τα πρόσφατα",
      badge: "Στην πράξη",
      body: [
        "Μερικές φορές το παλιό δεν αξίζει να περιμένει: τα τελευταία 1.000 μηνύματα ενός log, τα τελευταία δευτερόλεπτα ήχου. Τότε, όταν γεμίσει, **γράφεις πάνω στο παλιότερο**.",
        "Το 99, που πριν απορρίφθηκε, παίρνει τώρα τη θέση του 33.",
      ],
      what: "Πάτα **Εκτέλεση**: το 99 γράφεται στο κελί 2, ο tail προχωρά, και ο head τον ακολουθεί στο 44, που είναι πια το παλιότερο.",
      why: "Όταν είναι γεμάτος, ο tail δείχνει ήδη το παλιότερο στοιχείο. Το κελί που πρέπει να θυσιαστεί είναι ακριβώς αυτό.",
      observe: `Μένουν ${list(PUT.after)}: πάντα τα ${CAP} πιο πρόσφατα, χωρίς καμία μετακίνηση.`,
      callout: {
        title: "Πού το συναντάς",
        text: "Logs, μετρήσεις, ήχος και βίντεο, κάρτες δικτύου, πληκτρολόγιο, Logback CyclicBufferAppender.",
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
        "enqueue και dequeue: **O(1)** πάντα, όχι κατά μέσο όρο. Μία ανάγνωση ή εγγραφή, μία πρόσθεση, ένα mod.",
        "Η μνήμη δεσμεύεται μία φορά και μένει σταθερή. Τα στοιχεία είναι δίπλα-δίπλα, άρα η cache δουλεύει καλά.",
      ],
      what: "Στο πάνελ, η σύγκριση με τις άλλες δύο υλοποιήσεις ουράς.",
      why: "Ο απλός πίνακας πλήρωνε μετακινήσεις, η λίστα πλήρωνε έναν κόμβο ανά στοιχείο. Εδώ δεν πληρώνεις τίποτα από τα δύο, με αντάλλαγμα ένα όριο μεγέθους.",
      observe:
        "Το ArrayDeque της Java είναι κυκλικός buffer που μεγαλώνει: όταν γεμίσει, φτιάχνει μεγαλύτερο πίνακα και αντιγράφει τα στοιχεία.",
      callout: {
        title: "Στις συνεντεύξεις",
        text: "«Design Circular Queue»: πες αμέσως πώς ξεχωρίζεις το άδειο από το γεμάτο. Είναι το πρώτο που θα σε ρωτήσουν.",
      },
    }),
  },
];

/** The state before the first operation, as a first frame to play from. */
function withBefore(run: RingRun, beforeLine: string): Trace<RingState> {
  return [
    {
      state: run.before,
      line: beforeLine,
      message: "Πριν από την πράξη.",
      counters: { ops: 0, writes: 0 },
    },
    ...run.trace,
  ];
}

/** Execution context of step `k`. */
export function rbCtx(k: number): RBCtx {
  const { kind } = RB_STEPS[k];
  if (kind === "intro") return { kind, idle: START, micro: [], counters: {}, line: "rb-begin" };
  if (kind === "recap")
    return {
      kind,
      idle: { ...REUSE.after, moved: undefined },
      micro: [],
      counters: {},
      line: "rb-begin",
    };
  const run = RUNS[kind];
  const micro = withBefore(run, `${run.trace[0].line!.split("-")[0]}-begin`);
  const end = micro[micro.length - 1];
  return {
    kind,
    idle: end.state,
    micro,
    counters: end.counters ?? {},
    line: end.line!,
    note: end.message,
  };
}

/** prefix of a full code label (en-tail → en) */
export const prefixOf = (line: string) => line.split("-")[0];

export function rbSearchText(): { title: string; text: string }[] {
  return RB_STEPS.map((s, k) => {
    const v = s.view(rbCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}
