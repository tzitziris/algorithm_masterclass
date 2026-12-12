/**
 * Visual story of "Deques": 20, 30, 40 on a rail open at both ends. 50 joins at
 * the back, 10 at the front, both leave again; the same structure as a stack
 * and as a queue; the circular array underneath, whose head steps backwards;
 * and two words checked for being palindromes from both ends inwards.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  makeDeque,
  traceDeque,
  tracePalindrome,
  type DequeState,
  type DOp,
  type DRun,
} from "@/lib/algorithms/deques/deque";
import type { Trace } from "@/lib/trace/types";

export type DKind =
  | "intro"
  | "addLast"
  | "addFirst"
  | "removeFirst"
  | "removeLast"
  | "both"
  | "ring"
  | "yes"
  | "no"
  | "recap";

const add = (side: "first" | "last", ...xs: string[]): DOp[] =>
  xs.map((label) => ({ kind: "add", side, label }));
const rem = (...sides: ("first" | "last")[]): DOp[] =>
  sides.map((side) => ({ kind: "remove", side }));

export const START = makeDeque(["20", "30", "40"], 6, { lo: -1, hi: 3 });
const AL = traceDeque(START, add("last", "50"));
const AF = traceDeque(AL.after, add("first", "10"));
const RF = traceDeque(AF.after, rem("first"));
const RL = traceDeque(RF.after, rem("last"));
const BOTH = traceDeque(makeDeque([], 6, { lo: -2, hi: 2 }), [
  ...add("last", "1", "2", "3"),
  ...rem("last", "first"),
]);
const RING = traceDeque(START, [...add("first", "10"), ...add("last", "50")]);
export const WORD_YES = "ΡΑΔΑΡ";
export const WORD_NO = "ΣΑΛΟΣ";
const YES = tracePalindrome(WORD_YES);
const NO = tracePalindrome(WORD_NO);
export const RUNS = {
  addLast: AL,
  addFirst: AF,
  removeFirst: RF,
  removeLast: RL,
  both: BOTH,
  ring: RING,
  yes: YES,
  no: NO,
};

export interface DCtx {
  kind: DKind;
  idle: DequeState;
  micro: Trace<DequeState>;
  counters: Record<string, number>;
  line: string;
  note?: string;
}

export interface DStep {
  id: string;
  title: string;
  kind: DKind;
  view(ctx: DCtx): StepView;
}

export const DEQUE_STEPS: DStep[] = [
  {
    id: "what",
    title: "Ανοιχτό και στις δύο άκρες",
    kind: "intro",
    view: () => ({
      title: "Ανοιχτό και στις δύο άκρες",
      badge: "Έννοια",
      body: [
        "Στη στοίβα μπαίνεις και βγαίνεις από την ίδια άκρη. Στην ουρά μπαίνεις από τη μία και βγαίνεις από την άλλη.",
        "Ένα **deque** (προφέρεται «ντεκ», από το double-ended queue) τα επιτρέπει όλα: πρόσθεση και αφαίρεση και από τις **δύο** άκρες.",
      ],
      what: "Στη μέση, η ράγα με τα 20, 30, 40. Πίσω, μια αποβάθρα άφιξης σε κάθε άκρη. Μπροστά, ένας δίσκος αναχώρησης για κάθε άκρη.",
      why: "Τέσσερις πράξεις αντί για δύο, με το ίδιο κόστος: αγγίζουν μόνο τις άκρες, ποτέ τη μέση.",
      observe:
        "Η αριστερή άκρη λέγεται **first** (μπροστά) και η δεξιά **last** (πίσω), όπως στη Java.",
      callout: {
        title: "Εικόνα",
        text: "Ένα τρένο: βαγόνια προστίθενται ή αφαιρούνται στην αρχή ή στο τέλος, ποτέ από τη μέση.",
      },
    }),
  },
  {
    id: "add-last",
    title: "addLast",
    kind: "addLast",
    view: () => ({
      title: "addLast",
      badge: "Πράξη",
      body: [
        "Η **addLast(x)** (αλλού: push_back, append) προσθέτει στο πίσω άκρο. Το 50 γίνεται το νέο τελευταίο.",
        "Μέχρι εδώ, είναι η enqueue μιας ουράς.",
      ],
      what: "Πάτα **Εκτέλεση**: το 50 φτάνει στη δεξιά αποβάθρα και μετά κουμπώνει πίσω από το 40.",
      why: "Το επόμενο ελεύθερο κελί βρίσκεται με έναν υπολογισμό, (head + size) mod cap. Δεν ψάχνεις τίποτα.",
      observe: "Κανένα από τα 20, 30, 40 δεν κουνήθηκε.",
    }),
  },
  {
    id: "add-first",
    title: "addFirst",
    kind: "addFirst",
    view: () => ({
      title: "addFirst",
      badge: "Πράξη",
      body: [
        "Η **addFirst(x)** (αλλού: push_front, appendleft) προσθέτει στην άλλη άκρη, μπροστά από όλους.",
        "Μια ουρά δεν το επιτρέπει: κανείς δεν μπαίνει στην αρχή της σειράς. Ένας απλός πίνακας το επιτρέπει, αλλά πρέπει να μετακινήσει τους πάντες.",
      ],
      what: "Πάτα **Εκτέλεση**: το 10 φτάνει στην αριστερή αποβάθρα και κουμπώνει μπροστά από το 20.",
      why: "Ο head κάνει ένα βήμα **πίσω** και γράφεις εκεί. Πώς γίνεται αυτό όταν είναι ήδη στο κελί 0, θα το δεις στο βήμα 7.",
      observe: "Η σειρά είναι τώρα 10, 20, 30, 40, 50, αν και το 10 ήρθε τελευταίο.",
    }),
  },
  {
    id: "remove-first",
    title: "removeFirst",
    kind: "removeFirst",
    view: () => ({
      title: "removeFirst",
      badge: "Πράξη",
      body: [
        "Η **removeFirst()** βγάζει και επιστρέφει το πρώτο στοιχείο: το 10.",
        "Το 10 μπήκε τελευταίο, από μπροστά, και βγήκε πρώτο, από μπροστά. Αν χρησιμοποιείς μόνο μία άκρη, το deque είναι **στοίβα**.",
      ],
      what: "Πάτα **Εκτέλεση**: το 10 διαβάζεται (πορτοκαλί) και φεύγει στον αριστερό δίσκο (κόκκινο).",
      why: "Ο head προχωρά ένα κελί και το size μικραίνει. O(1).",
      observe:
        "Στη Java, η push() και η pop() ενός ArrayDeque είναι άλλα ονόματα για τις addFirst() και removeFirst().",
    }),
  },
  {
    id: "remove-last",
    title: "removeLast",
    kind: "removeLast",
    view: () => ({
      title: "removeLast",
      badge: "Πράξη",
      body: [
        "Η **removeLast()** βγάζει από το πίσω άκρο: φεύγει το 50.",
        "Αυτό δεν το κάνει ούτε η ουρά. Και μια μονά συνδεδεμένη λίστα θα έπρεπε να βρει τον προτελευταίο κόμβο, σε O(n).",
      ],
      what: "Πάτα **Εκτέλεση**: το 50 φεύγει στον δεξί δίσκο. Μένουν ξανά τα 20, 30, 40.",
      why: "Το τελευταίο είναι πάντα στο κελί (head + size − 1) mod cap. Αρκεί να μικρύνει το size.",
      observe:
        "Κάθε πράξη έχει τη συμμετρική της. Ό,τι γίνεται στη μία άκρη, γίνεται και στην άλλη με το ίδιο κόστος.",
      callout: {
        title: "Κόστος",
        text: "Και οι τέσσερις πράξεις: O(1), όσο μακρύ κι αν είναι το deque.",
      },
    }),
  },
  {
    id: "both",
    title: "Στοίβα και ουρά μαζί",
    kind: "both",
    view: () => ({
      title: "Στοίβα και ουρά μαζί",
      badge: "Ιδέα",
      body: [
        "Μπαίνουν με addLast τα 1, 2, 3. Από πίσω βγαίνει το **3**: το τελευταίο που μπήκε, όπως σε στοίβα. Από μπροστά βγαίνει το **1**: το πρώτο που μπήκε, όπως σε ουρά.",
        "Η δομή είναι ίδια. Η άκρη από την οποία αφαιρείς αποφασίζει αν είναι LIFO ή FIFO.",
      ],
      what: "Πάτα **Εκτέλεση** και πρόσεξε τους δύο δίσκους: το 3 δεξιά, το 1 αριστερά.",
      why: "Γι' αυτό η Java δεν έχει ξεχωριστή σύγχρονη κλάση για στοίβα: το ArrayDeque κάνει και τις δύο δουλειές.",
      observe: "Στο πάνελ, οι συνδυασμοί: ίδια άκρη σημαίνει στοίβα, αντίθετη άκρη σημαίνει ουρά.",
      callout: {
        title: "Προσοχή",
        text: "Διάλεξε ονόματα και μείνε σε αυτά. Η push() προσθέτει μπροστά, η add() πίσω: αν τα ανακατέψεις, η σειρά χαλάει χωρίς σφάλμα.",
      },
    }),
  },
  {
    id: "ring",
    title: "Από μέσα: κυκλικός πίνακας",
    kind: "ring",
    view: () => ({
      title: "Από μέσα: κυκλικός πίνακας",
      badge: "Υλοποίηση",
      body: [
        "Είναι ο Circular Buffer του προηγούμενου μαθήματος, με μία προσθήκη: ο head μπορεί να κινηθεί και **προς τα πίσω**.",
        "Ο head είναι στο κελί 0, και η addFirst(10) τον θέλει ένα πίσω. Το κελί −1 δεν υπάρχει, άρα πάει στο τελευταίο: (0 − 1 + 6) mod 6 = **5**.",
      ],
      what: "Πάτα **Εκτέλεση**: στον κύκλο, ο head γυρίζει ένα κλικ αριστερόστροφα. Στη μνήμη, το 10 γράφεται στην **άλλη άκρη** του πίνακα.",
      why: "Το «+ 6» χρειάζεται επειδή στη Java το −1 % 6 είναι −1, όχι 5.",
      observe:
        "Στη μνήμη το πρώτο στοιχείο είναι στο τελευταίο κελί. Το τόξο στον κύκλο δείχνει ότι η σειρά είναι σωστή: 10, 20, 30, 40, 50.",
      callout: {
        title: "Όταν γεμίσει",
        text: "Το ArrayDeque φτιάχνει μεγαλύτερο πίνακα και αντιγράφει τα στοιχεία με τη σειρά. Άρα οι προσθέσεις είναι O(1) επιμερισμένο. Δοκίμασέ το στο Εργαστήριο.",
      },
    }),
  },
  {
    id: "palindrome",
    title: "Από τις άκρες προς τη μέση",
    kind: "yes",
    view: () => ({
      title: "Από τις άκρες προς τη μέση",
      badge: "Παράδειγμα",
      body: [
        `Είναι το **${WORD_YES}** παλίνδρομο, δηλαδή διαβάζεται το ίδιο και ανάποδα; Βάζεις τα γράμματα σε deque, και βγάζεις ένα από κάθε άκρη.`,
        "Αν είναι παλίνδρομο, τα δύο γράμματα είναι πάντα ίδια. Στο τέλος μένει το πολύ ένα, που δεν έχει με ποιο να συγκριθεί.",
      ],
      what: "Πάτα **Εκτέλεση**: οι δύο δίσκοι γεμίζουν συμμετρικά, σαν καθρέφτης. Δύο συγκρίσεις αρκούν για πέντε γράμματα.",
      why: "Το πρώτο γράμμα πρέπει να ταιριάζει με το τελευταίο, το δεύτερο με το προτελευταίο. Το deque δίνει ακριβώς αυτά τα ζευγάρια, με τη σειρά.",
      observe:
        "Εδώ θα αρκούσαν και δύο δείκτες πάνω στο κείμενο (Two Pointers). Το deque χρειάζεται όταν δεν έχεις πίνακα, ή όταν προσθέτεις κι άλλα ενώ αφαιρείς.",
    }),
  },
  {
    id: "mismatch",
    title: "Σταματάς στην πρώτη διαφορά",
    kind: "no",
    view: () => ({
      title: "Σταματάς στην πρώτη διαφορά",
      badge: "Παράδειγμα",
      body: [
        `Το **${WORD_NO}** ξεκινά καλά: Σ και Σ. Στον δεύτερο γύρο όμως βγαίνουν Α και Ο.`,
        "Μία διαφορά αρκεί: **false**. Το Λ στη μέση δεν το κοίταξε κανείς.",
      ],
      what: "Πάτα **Εκτέλεση**: το πρώτο ζευγάρι γίνεται πράσινο, το δεύτερο κόκκινο.",
      why: "Ο αλγόριθμος κάνει το πολύ n/2 συγκρίσεις, και λιγότερες όταν η διαφορά είναι κοντά στις άκρες.",
      observe:
        "Στα ελληνικά, το τελικό «ς» και οι τόνοι θα χαλούσαν τη σύγκριση. Σε πραγματικό κώδικα, κανονικοποίησε πρώτα το κείμενο.",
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
        "Πρόσθεση, αφαίρεση και peek σε **οποιαδήποτε** άκρη: O(1) (οι προσθέσεις επιμερισμένα, λόγω μεγαλώματος).",
        "Αναζήτηση ή αφαίρεση από τη μέση: O(n). Αν τη χρειάζεσαι συχνά, το deque δεν είναι η σωστή δομή.",
      ],
      what: "Στο πάνελ, κάθε πράξη με τα δύο ονόματα της Java: αυτό που πετά εξαίρεση και αυτό που επιστρέφει null ή false.",
      why: "Το deque είναι γενίκευση: όποιος το έχει, έχει και στοίβα και ουρά.",
      observe:
        "Γράψε `Deque<T> d = new ArrayDeque<>()`. Η LinkedList υλοποιεί κι αυτή το Deque, αλλά με έναν κόμβο ανά στοιχείο.",
      callout: {
        title: "Πού το συναντάς",
        text: "Undo με όριο (τα παλιότερα φεύγουν από την άλλη άκρη), μέγιστο κυλιόμενου παραθύρου, και work stealing στο ForkJoinPool.",
      },
    }),
  },
];

function withBefore(run: DRun, beforeLine: string): Trace<DequeState> {
  return [
    {
      state: run.before,
      line: beforeLine,
      message: "Πριν από την πράξη.",
      counters: { ops: 0, copies: 0 },
    },
    ...run.trace,
  ];
}

/** Execution context of step `k`. */
export function dequeCtx(k: number): DCtx {
  const { kind } = DEQUE_STEPS[k];
  if (kind === "intro" || kind === "recap")
    return { kind, idle: START, micro: [], counters: {}, line: "dk-begin" };
  const run = RUNS[kind];
  const micro =
    kind === "yes" || kind === "no"
      ? run.trace
      : withBefore(run, `${run.trace[0].line!.split("-")[0]}-begin`);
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

/** prefix of a full code label (af-head → af) */
export const prefixOf = (line: string) => line.split("-")[0];

export function dequeSearchText(): { title: string; text: string }[] {
  return DEQUE_STEPS.map((s, k) => {
    const v = s.view(dequeCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}
