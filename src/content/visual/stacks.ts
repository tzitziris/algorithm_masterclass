/**
 * Visual story of "Stacks": 7, 15, 22 in an array of 4 slots, 31 waiting on
 * the input tray. push, peek, two pops (31 then 22: reverse order), pop until
 * empty and once more (error), a push into a full array (it grows), and the
 * call stack of main() → render() → draw().
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  makeStack,
  traceStack,
  type StackRun,
  type StackState,
} from "@/lib/algorithms/stacks/stack";
import type { Trace } from "@/lib/trace/types";

export type StackKind = "intro" | "push" | "peek" | "pop" | "empty" | "grow" | "calls" | "recap";

export const START = makeStack(["7", "15", "22"], 4, "31");
const PUSH = traceStack(START, [{ kind: "push", label: "31" }]);
const PEEK = traceStack(PUSH.after, [{ kind: "peek" }]);
const POP1 = traceStack(PEEK.after, [{ kind: "pop" }]);
const POP2 = traceStack(POP1.after, [{ kind: "pop" }]);
const EMPTY = traceStack(POP2.after, [{ kind: "pop" }, { kind: "pop" }, { kind: "pop" }]);
export const FULL = makeStack(["7", "15", "22", "31"], 4, "40");
const GROW = traceStack(FULL, [{ kind: "push", label: "40" }]);
const CALLS = traceStack(makeStack([], 4), [
  { kind: "push", label: "main()" },
  { kind: "push", label: "render()" },
  { kind: "push", label: "draw()" },
  { kind: "pop" },
]);

export interface StackCtx {
  kind: StackKind;
  idle: StackState;
  micro: Trace<StackState>;
  counters: Record<string, number>;
  line: string;
  note?: string;
}

export interface StackStep {
  id: string;
  title: string;
  kind: StackKind;
  view(ctx: StackCtx): StepView;
}

const labels = (s: StackState) => s.items.map((i) => i.label).join(", ") || "τίποτα";

export const STACK_STEPS: StackStep[] = [
  {
    id: "what",
    title: "Τι είναι στοίβα",
    kind: "intro",
    view: () => ({
      title: "Τι είναι στοίβα",
      badge: "Έννοια",
      body: [
        "Μια στοίβα (stack) είναι ένας σωρός: προσθέτεις μόνο από πάνω και παίρνεις μόνο από πάνω. Τίποτε άλλο.",
        "Άρα αυτό που μπήκε **τελευταίο** βγαίνει **πρώτο**: LIFO, last in, first out.",
      ],
      what: `Η στοίβα έχει ${labels(START)} (από κάτω προς τα πάνω). Το 31 περιμένει στον δίσκο εισόδου. Το διακεκομμένο πλαίσιο είναι ο πίνακας από κάτω: ${START.cap} θέσεις, με τον αριθμό κάθε θέσης.`,
      why: "Η στοίβα περιορίζει τι μπορείς να κάνεις, και αυτός ο περιορισμός είναι το πλεονέκτημά της: κάθε πράξη αγγίζει μόνο την κορυφή, άρα κοστίζει O(1).",
      observe: "Η κορυφή είναι πάντα στη θέση [size − 1]. Δεν χρειάζεται ψάξιμο.",
      callout: {
        title: "Εικόνα",
        text: "Ένας σωρός με πιάτα: κανείς δεν τραβάει ένα από τη μέση.",
      },
    }),
  },
  {
    id: "push",
    title: "push",
    kind: "push",
    view: () => ({
      title: "push",
      badge: "Πράξη",
      body: [
        "Η **push(x)** βάζει ένα νέο στοιχείο στην κορυφή. Εδώ το 31 φεύγει από τον δίσκο εισόδου και κάθεται πάνω στον σωρό.",
        "Κανένα από τα στοιχεία από κάτω δεν μετακινείται, άρα η push κοστίζει το ίδιο είτε η στοίβα έχει τρία στοιχεία είτε τρία εκατομμύρια.",
      ],
      what: "Πάτα **Εκτέλεση**: ο κύβος 31 ανεβαίνει στη θέση [3] (κίτρινος) και η ετικέτα top τον ακολουθεί.",
      why: "Στον πίνακα: data[size] = x και size++. Δύο εντολές, όσο μεγάλη κι αν είναι η στοίβα.",
      observe: `Ο πίνακας γέμισε: ${PUSH.after.items.length} από ${PUSH.after.cap}.`,
      callout: {
        title: "Κόστος",
        text: "O(1): ένα βήμα, όσο ψηλή κι αν είναι η στοίβα (όσο υπάρχει χώρος στον πίνακα).",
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
        "Η **peek()** σου λέει τι είναι στην κορυφή χωρίς να το βγάλει. Θα τη δεις και ως top().",
        "Μετά, η στοίβα είναι ακριβώς όπως ήταν.",
      ],
      what: "Ο κύβος της κορυφής γίνεται πορτοκαλί και η ετικέτα γράφει peek() → 31. Τίποτα δεν μετακινείται.",
      why: "Η κορυφή είναι πάντα στο ίδιο σημείο, data[size − 1]: O(1).",
      observe:
        "Πολλοί αλγόριθμοι κοιτούν πρώτα την κορυφή για να αποφασίσουν αν θα κάνουν pop (θα το δεις στο Balanced Brackets).",
    }),
  },
  {
    id: "pop",
    title: "pop",
    kind: "pop",
    view: () => ({
      title: "pop",
      badge: "Πράξη",
      body: [
        "Η **pop()** βγάζει το στοιχείο της κορυφής και το επιστρέφει. Είναι ο μόνος τρόπος να βγάλεις κάτι από στοίβα.",
        "Το 31 μπήκε τελευταίο, άρα βγαίνει πρώτο.",
      ],
      what: "Πάτα **Εκτέλεση**: ο κύβος 31 φεύγει από την κορυφή και κάθεται στον δίσκο εξόδου (κόκκινος).",
      why: "Στον πίνακα: size-- και επιστροφή του data[size]. Πάλι O(1).",
      observe: `Η στοίβα είναι ξανά ${labels(POP1.after)}, και η θέση [3] άδειασε.`,
    }),
  },
  {
    id: "lifo",
    title: "Τελευταίο μέσα, πρώτο έξω",
    kind: "pop",
    view: () => ({
      title: "Τελευταίο μέσα, πρώτο έξω",
      badge: "Ιδέα",
      body: [
        "Άλλο ένα pop και βγαίνει το 22. Τα στοιχεία μπήκαν 7, 15, 22, 31 και βγαίνουν 31, 22, …",
        "Μια στοίβα δίνει τα πράγματα πάντα με την **ανάποδη** σειρά από αυτήν που ήρθαν.",
      ],
      what: "Στον δίσκο εξόδου, τα στοιχεία κάθονται με τη σειρά που βγήκαν: 31 και μετά 22.",
      why: "Αυτή η αντιστροφή είναι ο λόγος που η στοίβα χρησιμοποιείται για undo, για τη διάσχιση «βάθος πρώτα» και για να αντιστρέψεις μια ακολουθία.",
      observe: "Για να φτάσεις στο 7 στον πάτο, πρέπει πρώτα να βγει ό,τι είναι από πάνω του.",
    }),
  },
  {
    id: "empty",
    title: "Άδεια στοίβα",
    kind: "empty",
    view: () => ({
      title: "Άδεια στοίβα",
      badge: "Ακραία περίπτωση",
      body: [
        "Βγάζουμε και τα 15 και 7: η στοίβα άδειασε. Ένα ακόμη pop δεν έχει τι να επιστρέψει.",
        "Το pop (και το peek) σε άδεια στοίβα είναι **σφάλμα**. Στη Java, το `ArrayDeque.pop()` πετά NoSuchElementException. Γι' αυτό ελέγχεις πρώτα `isEmpty()`.",
      ],
      what: "Πάτα **Εκτέλεση**: δύο pop αδειάζουν τη στοίβα, και το τρίτο εμφανίζει την κόκκινη ετικέτα σφάλματος.",
      why: "Στον πίνακα το size θα γινόταν −1 και το data[−1] δεν υπάρχει. Ο έλεγχος size == 0 προστατεύει από αυτό.",
      observe: `Στον δίσκο εξόδου φαίνονται τα τρία τελευταία που βγήκαν. Συνολικά βγήκαν ${EMPTY.after.output.map((i) => i.label).join(", ")}: ακριβώς ανάποδα από τη σειρά εισόδου.`,
      callout: {
        title: "Προσοχή",
        text: "Η poll() του ArrayDeque δεν πετά εξαίρεση: επιστρέφει null σε άδεια στοίβα. Διάλεξε ρητά ποια συμπεριφορά θέλεις.",
      },
    }),
  },
  {
    id: "grow",
    title: "Από μέσα: ένας πίνακας",
    kind: "grow",
    view: () => ({
      title: "Από μέσα: ένας πίνακας",
      badge: "Υλοποίηση",
      body: [
        "Η στοίβα από κάτω είναι συνήθως ένας πίνακας και ένας μετρητής size. Όταν ο πίνακας γεμίσει, η επόμενη push φτιάχνει νέο πίνακα με διπλάσιες θέσεις και αντιγράφει τα παλιά στοιχεία, όπως στους Dynamic Arrays.",
        `Εδώ ο πίνακας έχει ${FULL.cap} θέσεις, όλες γεμάτες, και έρχεται το 40.`,
      ],
      what: "Πάτα **Εκτέλεση**: πρώτα το πλαίσιο διπλασιάζεται (8 θέσεις, μπλε), μετά το 40 μπαίνει στη θέση [4].",
      why: `Αυτή η push κόστισε ${GROW.trace.at(-1)!.counters!.copies} αντιγραφές. Όμως συμβαίνει όλο και πιο σπάνια (στις 4, 8, 16, …), οπότε κατά μέσο όρο η push μένει O(1) (επιμερισμένο).`,
      observe: "Η pop δεν μικραίνει τον πίνακα: οι θέσεις μένουν διαθέσιμες για τις επόμενες push.",
    }),
  },
  {
    id: "calls",
    title: "Πού τις συναντάς",
    kind: "calls",
    view: () => ({
      title: "Πού τις συναντάς",
      badge: "Στην πράξη",
      body: [
        "Κάθε φορά που μια συνάρτηση καλεί άλλη, ο υπολογιστής κάνει push ένα **frame** στη στοίβα κλήσεων (call stack). Όταν η συνάρτηση επιστρέψει, το frame της γίνεται pop και συνεχίζει αυτή που την κάλεσε.",
        "Το ίδιο κάνει το ιστορικό undo ενός editor και το κουμπί «Πίσω» του browser.",
      ],
      what: "Πάτα **Εκτέλεση**: main() καλεί render(), που καλεί draw(). Όταν η draw() τελειώνει, βγαίνει πρώτη, και η render() είναι ξανά στην κορυφή.",
      why: "Η συνάρτηση που ξεκίνησε τελευταία τελειώνει πρώτη: LIFO. Γι' αυτό η στοίβα είναι η φυσική δομή για κλήσεις.",
      observe:
        "Το «stack overflow» είναι αυτή η στοίβα όταν ξεμένει από χώρο, συνήθως από αναδρομή που δεν σταματά (το είδες στο μάθημα Recursion).",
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
        "push, pop, peek, isEmpty: όλα O(1). Η push είναι O(1) επιμερισμένο, γιατί σπάνια ο πίνακας μεγαλώνει.",
        "Στη Java, χρησιμοποίησε `ArrayDeque` ως στοίβα (push, pop, peek). Η παλιά κλάση `Stack` είναι synchronized και κληρονομεί από το Vector, οπότε επιτρέπει πρόσβαση στη μέση: σπάει την ιδέα της στοίβας.",
      ],
      what: "Στο πάνελ, ο πίνακας δείχνει το κόστος κάθε πράξης και τις επιλογές της Java.",
      why: "Ό,τι μπορείς να κάνεις μόνο στην κορυφή, μπορείς να το κάνεις σε σταθερό χρόνο.",
      observe:
        "Μια στοίβα μπορεί να υλοποιηθεί και με συνδεδεμένη λίστα (push/pop στο head). Είναι O(1) χωρίς επιμερισμό, αλλά με έναν κόμβο ανά στοιχείο και χειρότερη χρήση της cache.",
      callout: {
        title: "Στις συνεντεύξεις",
        text: "Στοίβα χρειάζεσαι όποτε η τελευταία ανοιχτή «υπόθεση» πρέπει να κλείσει πρώτη: παρενθέσεις, undo, DFS, υπολογισμός εκφράσεων, «επόμενο μεγαλύτερο στοιχείο».",
      },
    }),
  },
];

/** A one-operation run gets a first frame with the state before it, so it can be played. */
function withBefore(run: StackRun, beforeLine: string): Trace<StackState> {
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
export function stackCtx(k: number): StackCtx {
  const def = STACK_STEPS[k];
  const of = (micro: Trace<StackState>): StackCtx => {
    const last = micro[micro.length - 1];
    return {
      kind: def.kind,
      idle: last.state,
      micro,
      counters: last.counters ?? {},
      line: last.line ?? "st-begin",
      note: last.message,
    };
  };
  switch (def.kind) {
    case "intro":
      return { kind: "intro", idle: START, micro: [], counters: {}, line: "st-begin" };
    case "push":
      return of(withBefore(PUSH, "ps-begin"));
    case "peek":
      return { ...of(PEEK.trace), micro: [] };
    case "pop":
      return def.id === "pop" ? of(withBefore(POP1, "pp-begin")) : of(withBefore(POP2, "pp-begin"));
    case "empty":
      return of(withBefore(EMPTY, "pp-begin"));
    case "grow":
      return of(withBefore(GROW, "ps-begin"));
    case "calls":
      return of(withBefore(CALLS, "ps-begin"));
    case "recap":
      return { kind: "recap", idle: POP1.after, micro: [], counters: {}, line: "st-begin" };
  }
}

export function stackSearchText(): { title: string; text: string }[] {
  return STACK_STEPS.map((s, k) => {
    const v = s.view(stackCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}

/** prefix of a full code label (ps-push → ps) */
export const prefixOf = (line: string) => line.split("-")[0];
export const RUNS = {
  push: PUSH,
  peek: PEEK,
  pop1: POP1,
  pop2: POP2,
  empty: EMPTY,
  grow: GROW,
  calls: CALLS,
};
