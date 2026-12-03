/**
 * Visual story of "Recursion". Steps 1–6 walk through one real execution of
 * fact(n) (each step ends at a milestone of the trace); 7 runs the version
 * without a base case, 8 the loop, 9 Fibonacci's call tree. All numbers in the
 * text come from the traces, so they follow the learner's choice of n.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  CAPACITY,
  factorial,
  fibCalls,
  fibonacci,
  traceBroken,
  traceFactorial,
  traceFib,
  traceLoop,
  type FactMilestone,
  type StackState,
} from "@/lib/algorithms/recursion/calls";
import type { Trace } from "@/lib/trace/types";

export type RecKind = "fact" | "broken" | "loop" | "fib";

export interface RecCtx {
  n: number;
  kind: RecKind;
  /** micro-steps played by this step */
  micro: Trace<StackState>;
  /** what the stage shows when idle (end of this step) */
  idle: StackState;
  /** counters at the end of this step */
  counters: Record<string, number>;
  /** full trace (fib: the complete call tree lives in its last step) */
  full: Trace<StackState>;
}

export interface RecursionStep {
  id: string;
  title: string;
  kind: RecKind;
  milestone?: FactMilestone;
  view(ctx: RecCtx): StepView;
}

export const N_RANGE: Record<RecKind, { min: number; max: number; def: number }> = {
  fact: { min: 2, max: 7, def: 4 },
  broken: { min: 2, max: 7, def: 4 },
  loop: { min: 2, max: 7, def: 4 },
  fib: { min: 2, max: 6, def: 5 },
};

const prod = (n: number) => Array.from({ length: n }, (_, i) => n - i).join(" × ");

export const RECURSION_STEPS: RecursionStep[] = [
  {
    id: "self-call",
    title: "Συνάρτηση που καλεί τον εαυτό της",
    kind: "fact",
    milestone: "first",
    view: ({ n }) => ({
      title: "Συνάρτηση που καλεί τον εαυτό της",
      badge: "Έννοια",
      body: [
        `Το ${n}! είναι ${prod(n)}. Όμως το ${prod(n - 1)} είναι το ${n - 1}!, άρα \`fact(${n}) = ${n} × fact(${n - 1})\`: το πρόβλημα περιέχει ένα **μικρότερο αντίγραφο του εαυτού του**. Μια συνάρτηση γραμμένη έτσι λέγεται **αναδρομική**.`,
        `Κάθε κλήση βάζει ένα **frame** στη στοίβα κλήσεων (call stack): τις «σημειώσεις» της όσο τρέχει.`,
      ],
      what: `Ο δίσκος CALL STACK και πάνω του το πρώτο frame, \`fact(${n})\`, που τρέχει.`,
      why: "Ένα frame κρατά τις παραμέτρους, τις τοπικές μεταβλητές και το σημείο όπου πρέπει να επιστρέψει η εκτέλεση.",
      observe: `Η διακεκομμένη στήλη δείχνει πόσα frames χωρούν (${CAPACITY} εδώ, μερικές χιλιάδες σε ένα πραγματικό thread).`,
      callout: {
        title: "Εικόνα",
        text: "Μια ερώτηση που, για να απαντηθεί, χρειάζεται την ίδια ερώτηση για κάτι μικρότερο.",
      },
    }),
  },
  {
    id: "pile-up",
    title: "Οι κλήσεις στοιβάζονται",
    kind: "fact",
    milestone: "piled",
    view: ({ n, idle }) => ({
      title: "Οι κλήσεις στοιβάζονται",
      badge: "Κλήση",
      body: [
        `Το \`fact(${n})\` δεν μπορεί να τελειώσει πριν μάθει το \`fact(${n - 1})\`, οπότε το καλεί και **περιμένει**. Αυτό χρειάζεται το επόμενο, κ.ο.κ. Κάθε κλήση προσθέτει ένα frame στην κορυφή.`,
        `Τώρα υπάρχουν **${idle.frames.length}** frames και δεν έχει γίνει ακόμη **κανένας** πολλαπλασιασμός: η στοίβα θυμάται μόνο ποιος περιμένει ποιον.`,
      ],
      what: "Νέα frames πέφτουν το ένα πάνω στο άλλο. Δίπλα σε καθένα γράφει ποια κλήση περιμένει.",
      why: "Η εκτέλεση μιας συνάρτησης σταματά στη γραμμή της κλήσης και συνεχίζει μόνο όταν η κλήση επιστρέψει.",
      observe:
        "Μόνο το frame της κορυφής τρέχει· όλα τα υπόλοιπα είναι παγωμένα στη μέση της γραμμής `n * fact(n - 1)`.",
    }),
  },
  {
    id: "base",
    title: "Η βάση (base case)",
    kind: "fact",
    milestone: "base",
    view: ({ idle }) => ({
      title: "Η βάση (base case)",
      badge: "Base case",
      body: [
        "Το `fact(1)` είναι διαφορετικό: δεν χρειάζεται νέα κλήση, η απάντηση είναι απλώς 1.",
        `Αυτό είναι το **base case**: μια είσοδος αρκετά μικρή για να απαντηθεί κατευθείαν. Εδώ η στοίβα σταματά να μεγαλώνει, στα **${idle.frames.length}** frames.`,
      ],
      what: "Το πάνω frame γίνεται μπλε: επιστρέφει τιμή χωρίς να καλέσει κανέναν.",
      why: "Χωρίς βάση οι κλήσεις δεν θα σταματούσαν ποτέ (βήμα 7).",
      observe: "Κάθε αναδρομική κλήση μικραίνει το n κατά 1, άρα πλησιάζει τη βάση.",
      callout: {
        title: "Θυμήσου",
        text: "Κάθε αναδρομή χρειάζεται base case, και κάθε κλήση πρέπει να κινείται **προς** αυτό.",
      },
    }),
  },
  {
    id: "return",
    title: "Η απάντηση επιστρέφει",
    kind: "fact",
    milestone: "firstReturn",
    view: () => ({
      title: "Η απάντηση επιστρέφει",
      badge: "Επιστροφή",
      body: [
        "Το `fact(1)` επιστρέφει 1 και το frame του **φεύγει** από τη στοίβα. Αυτό το 1 ήταν ακριβώς ό,τι περίμενε το `fact(2)`.",
        "Τώρα το `fact(2)` κάνει τη δική του μικρή δουλειά: **2 × 1 = 2**.",
      ],
      what: "Η στοίβα κονταίνει κατά ένα. Το νέο πάνω frame ξυπνά και δείχνει τον πολλαπλασιασμό του.",
      why: "Το frame που επιστρέφει δεν χρειάζεται πια· η μνήμη του ελευθερώνεται αμέσως.",
      observe:
        "Η τιμή επιστροφής πηγαίνει **μόνο** στο frame ακριβώς από κάτω, αυτό που την περίμενε.",
    }),
  },
  {
    id: "unwind",
    title: "Το ξετύλιγμα",
    kind: "fact",
    milestone: "unwound",
    view: ({ n }) => ({
      title: "Το ξετύλιγμα",
      badge: "Επιστροφή",
      body: [
        `Το ίδιο επαναλαμβάνεται ένα frame πιο κάτω κάθε φορά, μέχρι το \`fact(${n - 1})\` να επιστρέψει **${factorial(n - 1)}**.`,
        "Οι κλήσεις ανέβηκαν τη στοίβα· οι απαντήσεις την κατεβαίνουν, με την **αντίστροφη** σειρά.",
      ],
      what: "Τα frames φεύγουν ένα-ένα από πάνω προς τα κάτω, και καθένα δείχνει τον πολλαπλασιασμό που έκανε.",
      why: "Αυτό που κλήθηκε τελευταίο πρέπει να τελειώσει πρώτο, γιατί όλα τα άλλα το περιμένουν.",
      observe: "Last In, First Out: η στοίβα κλήσεων είναι κυριολεκτικά μια **stack**.",
    }),
  },
  {
    id: "result",
    title: "Το αποτέλεσμα",
    kind: "fact",
    milestone: "result",
    view: ({ n, counters }) => ({
      title: "Το αποτέλεσμα",
      badge: "Αποτέλεσμα",
      body: [
        `Η πρώτη κλήση, που περίμενε όλη αυτή την ώρα, παίρνει ${factorial(n - 1)}: ${n} × ${factorial(n - 1)} = **${factorial(n)}**.`,
        `${counters.calls} κλήσεις, μέγιστο βάθος **${counters.maxDepth}** frames. Η αναδρομή χρησιμοποιεί μνήμη ανάλογη με το **βάθος** της: εδώ O(n).`,
      ],
      what: `Ένα μόνο frame απομένει, με το τελικό αποτέλεσμα fact(${n}) = ${factorial(n)}.`,
      why: "Χρόνος O(n): n κλήσεις, η καθεμία κάνει O(1) δουλειά. Χώρος O(n): n frames ταυτόχρονα στη στοίβα.",
      observe: "Άλλαξε το n από την μπάρα: το βάθος της στοίβας ακολουθεί το n.",
    }),
  },
  {
    id: "overflow",
    title: "Χωρίς base case: stack overflow",
    kind: "broken",
    view: ({ counters }) => ({
      title: "Χωρίς base case: stack overflow",
      badge: "Προσοχή",
      body: [
        "Αφαίρεσε τη βάση: το `fact(1)` καλεί το `fact(0)`, αυτό το `fact(-1)`, και πάει λέγοντας. **Καμία** κλήση δεν επιστρέφει.",
        `Κάθε κλήση χρειάζεται frame, και η στοίβα έχει πεπερασμένο χώρο. Στο frame **${counters.maxDepth}** ο χώρος τελειώνει: **StackOverflowError**.`,
      ],
      what: "Τα frames γεμίζουν τη διακεκομμένη στήλη και το επόμενο βγαίνει έξω, κόκκινο.",
      why: "Χωρίς έλεγχο τερματισμού δεν υπάρχει βάση, άρα κανένα frame δεν ελευθερώνεται ποτέ.",
      observe:
        "Η Java δεν «κολλάει» για πάντα: σταματά με σφάλμα μόλις γεμίσει η στοίβα του thread.",
      callout: {
        title: "Προσοχή",
        text: "Βαθιά αναδρομή μπορεί να υπερχειλίσει **ακόμη και με** βάση (π.χ. fact(100000)). Ένας βρόχος χρησιμοποιεί ένα frame, όσο κι αν τρέξει.",
      },
    }),
  },
  {
    id: "loop",
    title: "Το ίδιο με βρόχο",
    kind: "loop",
    view: ({ n, counters }) => ({
      title: "Το ίδιο με βρόχο",
      badge: "Επανάληψη",
      body: [
        `Το ίδιο \`fact(${n})\` = ${factorial(n)} με ένα \`for\`: **ένα** frame, δύο τοπικές μεταβλητές (\`i\`, \`acc\`) που αλλάζουν τιμή.`,
        `${counters.iterations} επαναλήψεις, μέγιστο βάθος στοίβας **1**. Χρόνος O(n), αλλά χώρος **O(1)** αντί για O(n).`,
      ],
      what: "Ένα frame που μένει στη θέση του· δίπλα του αλλάζουν οι τιμές i και acc.",
      why: "Ο βρόχος ξαναχρησιμοποιεί τις ίδιες μεταβλητές αντί να ανοίγει νέα frames.",
      observe:
        "Η Java δεν μετατρέπει αυτόματα την αναδρομή σε βρόχο (δεν έχει tail-call optimization), άρα για μεγάλα n προτίμησε τον βρόχο.",
    }),
  },
  {
    id: "tree",
    title: "Όταν η αναδρομή διακλαδώνεται",
    kind: "fib",
    view: ({ n, counters }) => ({
      title: "Όταν η αναδρομή διακλαδώνεται",
      badge: "Δέντρο",
      body: [
        `Το \`fib(n) = fib(n−1) + fib(n−2)\` κάνει **δύο** κλήσεις. Οι κλήσεις σχηματίζουν **δέντρο**: για fib(${n}) = ${fibonacci(n)} χρειάζονται **${fibCalls(n)}** κλήσεις.`,
        `${counters.repeats} από αυτές ξαναϋπολογίζουν κάτι γνωστό (κόκκινο διακεκομμένο πλαίσιο). Το πλήθος μεγαλώνει εκθετικά, περίπου ×1,6 για κάθε +1 στο n.`,
      ],
      what: "Ο κόμβος που τρέχει και ο δρόμος του προς τη ρίζα είναι κίτρινοι: αυτός ο δρόμος **είναι** η στοίβα κλήσεων (δεξιά). Οι κόμβοι που τελείωσαν δείχνουν την τιμή τους.",
      why: `Χρόνος εκθετικός, O(φⁿ) με φ ≈ 1,618, αλλά χώρος μόνο O(n): το βάθος του δέντρου, εδώ ${counters.maxDepth}.`,
      observe:
        "Το ίδιο υποπρόβλημα λύνεται ξανά και ξανά. Αν το θυμόμαστε (memoization), κάθε fib(k) υπολογίζεται μία φορά: αυτή είναι η ιδέα του Dynamic Programming.",
      callout: {
        title: "Σύνοψη",
        text: "Αναδρομή = βάση + μικρότερο αντίγραφο. Χώρος = βάθος. Πρόσεχε τις διακλαδώσεις που ξαναλύνουν τα ίδια υποπροβλήματα.",
      },
    }),
  },
];

/** Execution context of step `k` for input size `n`. */
export function recursionCtx(k: number, n?: number): RecCtx {
  const step = RECURSION_STEPS[k];
  const size = n ?? N_RANGE[step.kind].def;
  if (step.kind === "fact") {
    const { trace, at } = traceFactorial(size);
    const prevFact = RECURSION_STEPS.slice(0, k)
      .reverse()
      .find((s) => s.kind === "fact");
    const from = prevFact ? at[prevFact.milestone!] : -1;
    const to = at[step.milestone!];
    const micro = trace.slice(from + 1, to + 1);
    return {
      n: size,
      kind: "fact",
      micro,
      idle: trace[to].state,
      counters: trace[to].counters ?? {},
      full: trace,
    };
  }
  const trace =
    step.kind === "broken"
      ? traceBroken(size)
      : step.kind === "loop"
        ? traceLoop(size)
        : traceFib(size);
  const last = trace[trace.length - 1];
  return {
    n: size,
    kind: step.kind,
    micro: trace,
    idle: last.state,
    counters: last.counters ?? {},
    full: trace,
  };
}

export function recursionSearchText(): { title: string; text: string }[] {
  return RECURSION_STEPS.map((s, k) => {
    const v = s.view(recursionCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}

export const CODE_PREFIX: Record<RecKind, string> = { fact: "f", broken: "x", loop: "l", fib: "b" };
