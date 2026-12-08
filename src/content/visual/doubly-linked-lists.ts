/**
 * Visual story of "Doubly Linked Lists": 5 ⇄ 18 ⇄ 26 ⇄ 40 at scattered heap
 * addresses. Walk it backwards, hold 18 and unhook it (two steps, one per
 * write), push 47 at the tail and pop it again, then insert 31 after 26 with
 * four writes. Each operation starts from the list the previous one left.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  hex,
  makeDList,
  traceInsertAfter,
  tracePopBack,
  tracePushBack,
  traceRemove,
  traceWalkBack,
  valuesBack,
  valuesFwd,
  type DListState,
} from "@/lib/algorithms/doubly-linked-lists/dlist";
import type { Trace } from "@/lib/trace/types";

export type DLKind = "intro" | "back" | "hold" | "remove" | "push" | "pop" | "insert" | "recap";

export const START = makeDList([5, 18, 26, 40], [0x2c, 0x14, 0x24, 0x18]);
export const HOLD = "n18";
export const PUSH = { value: 47, addr: 0x20 };
export const INSERT = { after: "n26", value: 31, addr: 0x10 };

const BACK = traceWalkBack(START);
const REM = traceRemove(START, HOLD);
const PB = tracePushBack(REM.after, PUSH.value, PUSH.addr);
const PO = tracePopBack(PB.after);
const INS = traceInsertAfter(PO.after, INSERT.after, INSERT.value, INSERT.addr);

export interface DLCtx {
  kind: DLKind;
  idle: DListState;
  micro: Trace<DListState>;
  counters: Record<string, number>;
  /** code label of the idle state */
  line: string;
  note?: string;
}

export interface DLStep {
  id: string;
  title: string;
  kind: DLKind;
  /** remove steps: index into the remove trace */
  at?: number;
  view(ctx: DLCtx): StepView;
}

const fwd = (s: DListState) => valuesFwd(s).join(" ⇄ ");
const addrOf = (s: DListState, v: number) => hex(s.nodes.find((n) => n.v === v)!.addr);

export const DL_STEPS: DLStep[] = [
  {
    id: "both-ways",
    title: "Ένας δείκτης προς κάθε μεριά",
    kind: "intro",
    view: () => ({
      title: "Ένας δείκτης προς κάθε μεριά",
      badge: "Έννοια",
      body: [
        "Στην απλά συνδεδεμένη λίστα ο κόμβος ξέρει μόνο ποιος ακολουθεί. Στη **διπλά συνδεδεμένη** κρατά και δεύτερο δείκτη, το **prev**: τη διεύθυνση του κόμβου πριν από αυτόν.",
        `Η λίστα θυμάται και τις δύο άκρες: το **head** (${addrOf(START, 5)}) και το **tail** (${addrOf(START, 40)}). Διαβάζεται και προς τις δύο κατευθύνσεις: ${fwd(START)}.`,
      ],
      what: "Κάθε κόμβος έχει τρία κομμάτια: prev, τιμή, next. Τα γκρι βέλη (next) περνούν ψηλά προς τα δεξιά, τα τιρκουάζ (prev) χαμηλά προς τα αριστερά.",
      why: "Με δύο δείκτες, κάθε κόμβος ξέρει και τους δύο γείτονές του. Αυτό κάνει δυνατές πράξεις που η απλή λίστα δεν μπορεί να κάνει γρήγορα.",
      observe: `Οι άκρες δείχνουν στο null και από τις δύο μεριές: το prev του ${valuesFwd(START)[0]} και το next του ${valuesFwd(START).at(-1)}.`,
      callout: {
        title: "Εικόνα",
        text: "Ένα τρένο όπου κάθε βαγόνι είναι δεμένο και με το μπροστινό και με το πίσω.",
      },
    }),
  },
  {
    id: "walk-back",
    title: "Διάσχιση προς τα πίσω",
    kind: "back",
    view: () => ({
      title: "Διάσχιση προς τα πίσω",
      badge: "Διάσχιση",
      body: [
        `Ξεκίνα από το tail και ακολούθησε τους δείκτες prev: ${valuesBack(START).join(", ")}.`,
        "Η απλά συνδεδεμένη λίστα δεν μπορεί να το κάνει καθόλου: οι δείκτες της πηγαίνουν μόνο μπροστά. Θα έπρεπε να την αντιγράψεις ή να την αντιστρέψεις πρώτα.",
      ],
      what: "Πάτα **Εκτέλεση**: ο cur ξεκινά από το tail και πηγαίνει αριστερά, ακολουθώντας τα τιρκουάζ βέλη. Οι κόμβοι που πέρασε γίνονται πράσινοι.",
      why: `Κάθε άλμα διαβάζει έναν δείκτη prev. ${valuesFwd(START).length} κόμβοι, ${BACK.trace.at(-1)!.counters!.hops} άλματα ως το null: O(n), όπως και προς τα μπρος.`,
      observe: "Στη μνήμη οι κόμβοι είναι πάλι σκόρπιοι: το πίσω δεν έχει σχέση με τις διευθύνσεις, μόνο με τους δείκτες.",
    }),
  },
  {
    id: "hold",
    title: "Κρατάς έναν κόμβο",
    kind: "hold",
    view: () => ({
      title: "Κρατάς έναν κόμβο",
      badge: "Πρόβλημα",
      body: [
        "Έχεις ήδη στο χέρι τον κόμβο 18 (για παράδειγμα, τον βρήκες μέσω ενός hash map) και θέλεις να τον βγάλεις από τη λίστα.",
        "Με έναν δείκτη ανά κόμβο θα κολλούσες: για να τον βγάλεις, πρέπει να αλλάξεις τον κόμβο **πριν** από αυτόν, και ο μόνος τρόπος να τον βρεις είναι να περπατήσεις από το head.",
      ],
      what: "Ο 18 είναι ο κόμβος που κρατάς. Οι δύο γείτονές του (πράσινοι) βρίσκονται με ένα διάβασμα: node.prev και node.next.",
      why: "Εδώ ο προηγούμενος είναι γραμμένος μέσα στον ίδιο τον κόμβο. Δεν χρειάζεται ψάξιμο.",
      observe: "Σε απλά συνδεδεμένη λίστα n κόμβων, η εύρεση του προηγούμενου κοστίζει έως n − 1 άλματα.",
      callout: {
        title: "Στην πράξη",
        text: "Αυτό ακριβώς κάνει μια LRU cache: ο hash map δίνει τον κόμβο, η διπλά συνδεδεμένη λίστα τον βγάζει σε O(1).",
      },
    }),
  },
  {
    id: "skip-forward",
    title: "Παράκαμψη μπροστά",
    kind: "remove",
    at: 0,
    view: () => ({
      title: "Παράκαμψη μπροστά",
      badge: "Αφαίρεση · 1 από 2",
      body: [
        "Πες στον προηγούμενο να πηδήξει τον 18: **node.prev.next = node.next**. Ο 5 δείχνει πια μπροστά στον 26.",
        `Μπροστά η λίστα διαβάζεται ${valuesFwd(REM.trace[0].state).join(" → ")}. Πίσω όμως διαβάζεται ακόμη ${valuesBack(REM.trace[0].state).join(" ← ")}: ο δείκτης prev του 26 δείχνει ακόμη στον 18.`,
      ],
      what: "Ο δείκτης next του 5 γράφτηκε (κίτρινος). Ο 18 πήγε πίσω από τη λίστα, αλλά ένα τιρκουάζ βέλος από τον 26 καταλήγει ακόμη σε αυτόν.",
      why: "Ένας κόμβος ανήκει σε διπλά συνδεδεμένη λίστα μέσω **δύο** δεικτών. Η μία εγγραφή τον βγάζει μόνο από τη μία κατεύθυνση.",
      observe: "Στο πάνελ, η ανάγνωση μπροστά και πίσω διαφέρει. Αν σταματούσες εδώ, η λίστα θα ήταν χαλασμένη.",
      callout: {
        title: "Προσοχή",
        text: "Αυτή η ενδιάμεση στιγμή είναι το συνηθισμένο bug: ξεχνάς τη μία από τις δύο εγγραφές και η λίστα διαβάζεται διαφορετικά προς κάθε μεριά.",
      },
    }),
  },
  {
    id: "skip-back",
    title: "Παράκαμψη πίσω",
    kind: "remove",
    at: 1,
    view: () => ({
      title: "Παράκαμψη πίσω",
      badge: "Αφαίρεση · 2 από 2",
      body: [
        "Τώρα πες στον επόμενο να πηδήξει πίσω τον 18: **node.next.prev = node.prev**. Ο 26 δείχνει πίσω στον 5.",
        `Κανείς δεν δείχνει πια στον 18, και η λίστα κλείνει: **${fwd(REM.after)}**. Δύο εγγραφές δεικτών, καμία διάσχιση.`,
      ],
      what: "Ο δείκτης prev του 26 γράφτηκε. Κανένα βέλος δεν καταλήγει στον κόκκινο κόμβο, και οι δύο αναγνώσεις στο πάνελ συμφωνούν ξανά.",
      why: "Ο κόμβος ήξερε και τους δύο γείτονες, άρα δεν χρειάστηκε να τους ψάξουμε.",
      observe: "Οι δείκτες του ίδιου του 18 δείχνουν ακόμη στον 5 και στον 26. Δεν πειράζει: κανείς δεν τον φτάνει πια.",
      callout: {
        title: "Κόστος",
        text: "O(1), όπου κι αν είναι ο κόμβος. Στις άκρες αλλάζει το head ή το tail αντί για τον γείτονα.",
      },
    }),
  },
  {
    id: "push-back",
    title: "Προσθήκη στο τέλος",
    kind: "push",
    view: () => ({
      title: "Προσθήκη στο τέλος",
      badge: "Εισαγωγή",
      body: [
        `Ο δείκτης tail κάνει το μακρινό άκρο εξίσου κοντινό με το κοντινό. Για να προσθέσεις το ${PUSH.value}: δέσ' το με το παλιό tail και προς τις δύο μεριές, και μετακίνησε το tail.`,
        `Τρεις εγγραφές, όσο μεγάλη κι αν είναι η λίστα: **${fwd(PB.after)}**.`,
      ],
      what: "Πάτα **Εκτέλεση**: ο νέος κόμβος εμφανίζεται στο τέλος, δείχνει πίσω στον 40, ο 40 δείχνει μπροστά σε αυτόν, και το chip tail μετακινείται.",
      why: "Το tail είναι ήδη πάνω στον τελευταίο κόμβο: δεν χρειάζεται διάσχιση για να τον βρεις.",
      observe: `Ο νέος κόμβος πήρε την ελεύθερη διεύθυνση ${hex(PUSH.addr)}. Κανένας άλλος κόμβος δεν μετακινήθηκε στη μνήμη.`,
    }),
  },
  {
    id: "pop-back",
    title: "Αφαίρεση από το τέλος",
    kind: "pop",
    view: () => ({
      title: "Αφαίρεση από το τέλος",
      badge: "Το κέρδος",
      body: [
        "Η αφαίρεση του τελευταίου είναι εξίσου γρήγορη, γιατί το tail ξέρει τι υπάρχει πριν από αυτό: **tail = tail.prev**, και μετά **tail.next = null**.",
        `Η λίστα επιστρέφει στο ${fwd(PO.after)}. Στην απλά συνδεδεμένη λίστα αυτή η πράξη θέλει διάσχιση ως τον προτελευταίο: O(n).`,
      ],
      what: "Πάτα **Εκτέλεση**: το tail πηγαίνει πίσω στον 40 μέσω του prev, μετά ο 40 κόβει τον δείκτη next του, και ο 47 μένει χωρίς κανέναν να δείχνει σε αυτόν.",
      why: "Το tail.prev δίνει τον προτελευταίο με ένα διάβασμα.",
      observe: "Στο ενδιάμεσο βήμα, ο 47 είναι ακόμη προσβάσιμος μόνο προς τα μπροστά: ο 40 δείχνει ακόμη σε αυτόν.",
      callout: {
        title: "Στην πράξη",
        text: "Γι' αυτό μια deque (ουρά με δύο άκρα) πάνω σε λίστα θέλει διπλά συνδεδεμένη: push και pop και στις δύο άκρες σε O(1).",
      },
    }),
  },
  {
    id: "insert-mid",
    title: "Εισαγωγή στη μέση",
    kind: "insert",
    view: () => ({
      title: "Εισαγωγή στη μέση",
      badge: "Τέσσερις εγγραφές",
      body: [
        `Για να βάλεις το ${INSERT.value} μετά το 26, χρειάζονται **τέσσερις** εγγραφές αντί για δύο: οι δύο δείκτες του νέου κόμβου, και ένας δείκτης σε κάθε γείτονα.`,
        `Γράψε πρώτα τους δείκτες του νέου κόμβου, μετά τον prev του επόμενου, και τελευταίο τον next του προηγούμενου: **${fwd(INS.after)}**.`,
      ],
      what: "Πάτα **Εκτέλεση** και παρακολούθησε τις τέσσερις κίτρινες εγγραφές. Μετά την τρίτη, ο 31 φαίνεται μόνο προς τα πίσω.",
      why: "Όσο ο νέος κόμβος δεν είναι συνδεδεμένος, μπορείς να γράψεις τους δείκτες του με οποιαδήποτε σειρά. Οι γείτονες γράφονται στο τέλος, και το prev.next τελευταίο, ώστε να μη χάσεις τον επόμενο.",
      observe: `Ο 31 πήρε την ελεύθερη διεύθυνση ${hex(INSERT.addr)}. Σε απλά συνδεδεμένη λίστα θα έφταναν δύο εγγραφές.`,
      callout: {
        title: "Η σειρά μετράει",
        text: "Αν γράψεις πρώτα prev.next = node, το node.next = prev.next θα δείξει στον εαυτό του. Γράφε το prev.next τελευταίο.",
      },
    }),
  },
  {
    id: "trade",
    title: "Τι κοστίζει",
    kind: "recap",
    view: () => ({
      title: "Τι κοστίζει",
      badge: "Ανταλλαγή",
      body: [
        "Τίποτα από αυτά δεν είναι δωρεάν. Κάθε κόμβος κουβαλά δεύτερο δείκτη, και κάθε αλλαγή έχει περισσότερους δείκτες να κρατήσεις σωστούς: ξέχνα έναν, και η λίστα διαβάζεται διαφορετικά μπροστά και πίσω.",
        "Χρησιμοποίησέ τη όταν χρειάζεται να κινείσαι και προς τις δύο μεριές ή να αφαιρείς από τη μέση: ιστορικό browser, undo/redo, caches που πετούν το παλιότερο στοιχείο.",
      ],
      what: "Στο πάνελ, ο πίνακας συγκρίνει απλά και διπλά συνδεδεμένη λίστα για κάθε πράξη.",
      why: "Δεύτερος δείκτης σημαίνει περισσότερη μνήμη ανά κόμβο και περισσότερες εγγραφές σε κάθε εισαγωγή και διαγραφή.",
      observe: `Η λίστα κατέληξε ${fwd(INS.after)}, και οι αναγνώσεις μπροστά και πίσω συμφωνούν.`,
      callout: {
        title: "Κανόνας",
        text: "Απλά συνδεδεμένη όταν πηγαίνεις μόνο μπροστά. Διπλά συνδεδεμένη όταν όχι.",
      },
    }),
  },
];

/** Execution context of step `k`. */
export function dlCtx(k: number): DLCtx {
  const def = DL_STEPS[k];
  const one = (t: Trace<DListState>[number]): DLCtx => ({
    kind: def.kind,
    idle: t.state,
    micro: [],
    counters: t.counters ?? {},
    line: t.line ?? "begin",
    note: t.message,
  });
  const full = (t: Trace<DListState>): DLCtx => ({ ...one(t[t.length - 1]), micro: t });
  switch (def.kind) {
    case "intro":
      return { kind: "intro", idle: START, micro: [], counters: {}, line: "begin" };
    case "back":
      return full(BACK.trace);
    case "hold":
      return {
        kind: "hold",
        idle: { ...START, cur: HOLD },
        micro: [],
        counters: {},
        line: "begin",
        note: "node.prev = 5 και node.next = 26: και οι δύο γείτονες με ένα διάβασμα ο καθένας.",
      };
    case "remove":
      return one(REM.trace[def.at!]);
    case "push":
      return full(PB.trace);
    case "pop":
      return full(PO.trace);
    case "insert":
      return full(INS.trace);
    case "recap":
      return { kind: "recap", idle: INS.after, micro: [], counters: {}, line: "begin" };
  }
}

export function dlSearchText(): { title: string; text: string }[] {
  return DL_STEPS.map((s, k) => {
    const v = s.view(dlCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}

export const CODE_PREFIX: Record<DLKind, string> = {
  intro: "nd",
  back: "wb",
  hold: "rm",
  remove: "rm",
  push: "pb",
  pop: "po",
  insert: "ia",
  recap: "nd",
};
export const RUNS = { back: BACK, remove: REM, push: PB, pop: PO, insert: INS };
