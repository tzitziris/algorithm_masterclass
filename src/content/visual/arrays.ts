/**
 * Visual story of "Arrays". One array of 7 cells (base address 100, 4 bytes
 * per int) goes through the lesson: every step runs one real operation on the
 * contents left by the previous steps (with their default choices), so the
 * stage, the counters, the code line and the text all come from one trace.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  addrOf,
  BASE,
  CAPACITY,
  CELL_BYTES,
  idleState,
  runOp,
  START,
  type ArrOp,
  type ArrState,
} from "@/lib/algorithms/arrays/array";
import type { Trace } from "@/lib/trace/types";

export type ArrKind = "layout" | "read" | "search" | "insert" | "remove" | "append" | "full";

/** What the step's selector chooses (an index, or a search target by position). */
export type ParamKind = "index" | "slot" | "target";

export interface ArrCtx {
  kind: ArrKind;
  before: number[];
  after: number[];
  /** the step's choice: index (read/remove), slot 0…size (insert), target position 0…size (search; size = missing) */
  param: number;
  op?: ArrOp;
  idle: ArrState;
  micro: Trace<ArrState>;
  counters: Record<string, number>;
  ok: boolean;
  /** search target value */
  target?: number;
  found?: number;
  readValue?: number;
}

export interface ArrStep {
  id: string;
  title: string;
  kind: ArrKind;
  param?: { kind: ParamKind; def: number };
  view(ctx: ArrCtx): StepView;
}

const INSERT_X = 15;
const APPEND_X = 40;
const FILL_X = 52;
const OVER_X = 60;

const plural = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;

export const ARR_STEPS: ArrStep[] = [
  {
    id: "cells",
    title: "Κελιά στη σειρά",
    kind: "layout",
    view: ({ before }) => ({
      title: "Κελιά στη σειρά",
      badge: "Έννοια",
      body: [
        `Ένας **πίνακας** (array) είναι ένα μπλοκ μνήμης κομμένο σε **ίσα** κελιά, αριθμημένα από το 0. Οι τιμές κάθονται η μία δίπλα στην άλλη, με τη σειρά, χωρίς κενά.`,
        `Αυτός έχει χώρο για **${CAPACITY}** τιμές και κρατά **${before.length}**. Τον λέμε \`a\`: size = ${before.length}, capacity = ${CAPACITY}.`,
      ],
      what: `Μπροστά σε κάθε κελί: το index (μεγάλο) και η διεύθυνσή του στη μνήμη (μικρό). Κάθε int πιάνει ${CELL_BYTES} bytes, άρα οι διευθύνσεις πάνε ${BASE}, ${addrOf(1)}, ${addrOf(2)}, …`,
      why: "Επειδή όλα τα κελιά έχουν το ίδιο μέγεθος και είναι συνεχόμενα, η θέση κάθε στοιχείου προκύπτει από έναν τύπο, χωρίς ψάξιμο.",
      observe: `Αμέσως μετά το τελευταίο κελί (${addrOf(CAPACITY)}) η μνήμη ανήκει σε **άλλα δεδομένα**. Θα μας χρειαστεί στο τέλος.`,
      callout: {
        title: "Φαντάσου το",
        text: "Μια σειρά από ίδια ντουλαπάκια με αριθμούς. Για να ανοίξεις το 5 δεν χρειάζεται να περάσεις από τα 0–4.",
      },
    }),
  },
  {
    id: "read",
    title: "Άλμα κατευθείαν",
    kind: "read",
    param: { kind: "index", def: 3 },
    view: ({ param: i, readValue, before }) => ({
      title: "Άλμα κατευθείαν",
      badge: "Ανάγνωση",
      body: [
        `Για το \`a[${i}]\` ο υπολογιστής δεν ψάχνει: υπολογίζει τη διεύθυνση, **αρχή + ${i} × ${CELL_BYTES} = ${BASE} + ${i * CELL_BYTES} = ${addrOf(i)}**, και πηγαίνει εκεί.`,
        `Η τιμή είναι **${readValue}**. Δεν πέρασε από κανένα άλλο κελί, όσο μεγάλος κι αν είναι ο πίνακας: ${plural(1, "ανάγνωση", "αναγνώσεις")} για κάθε i.`,
      ],
      what: `Πάτα **Εκτέλεση**: πρώτα ο υπολογισμός της διεύθυνσης, μετά το άλμα στο κελί ${i}. Άλλαξε το i από την μπάρα (0 έως ${before.length - 1}).`,
      why: "Το κόστος είναι ένας πολλαπλασιασμός και μια πρόσθεση, ανεξάρτητα από το n: **O(1)**.",
      observe:
        "Μια συνδεδεμένη λίστα (επόμενο κεφάλαιο) θα έπρεπε να περάσει κόμβο-κόμβο μέχρι εκεί: O(n).",
      callout: {
        title: "Κόστος",
        text: "O(1) για κάθε index. Αυτό είναι το μεγάλο προσόν του πίνακα: **τυχαία πρόσβαση** (random access).",
      },
    }),
  },
  {
    id: "search",
    title: "Ψάχνοντας μια τιμή",
    kind: "search",
    param: { kind: "target", def: 3 },
    view: ({ target, found, counters, before }) => ({
      title: "Ψάχνοντας μια τιμή",
      badge: "Αναζήτηση",
      body: [
        "Το index βοηθά μόνο όταν ξέρεις **πού** είναι κάτι. Αν ξέρεις μόνο **τι** ψάχνεις, ο τύπος της διεύθυνσης δεν σου λέει τίποτα: ελέγχεις τα κελιά ένα-ένα.",
        `Αναζήτηση του **${target}**: ${found! >= 0 ? `βρέθηκε στη θέση ${found}` : "δεν υπάρχει"}, με **${counters.comparisons}** ${counters.comparisons === 1 ? "σύγκριση" : "συγκρίσεις"}.`,
      ],
      what: `Πάτα **Εκτέλεση**: κάθε κελί που ελέγχθηκε και δεν ταίριαξε σβήνει. Άλλαξε το x από την μπάρα· δοκίμασε και τιμή που λείπει.`,
      why: `Στη χειρότερη περίπτωση (το x λείπει ή είναι τελευταίο) ελέγχονται και τα ${before.length}: **O(n)**.`,
      observe:
        "Αν ο πίνακας ήταν ταξινομημένος, η Binary Search του προηγούμενου κεφαλαίου θα έβρισκε το x σε O(log n).",
    }),
  },
  {
    id: "insert",
    title: "Εισαγωγή στη μέση",
    kind: "insert",
    param: { kind: "slot", def: 2 },
    view: ({ param: i, counters, before }) => ({
      title: "Εισαγωγή στη μέση",
      badge: "Εισαγωγή",
      body: [
        `Για να μπει το **${INSERT_X}** στη θέση ${i}, το κελί ${i} πρέπει πρώτα να αδειάσει. ${counters.moves > 0 ? `Οπότε ${before.slice(i).reverse().join(", ")} μετακινούνται μία θέση δεξιά, **ξεκινώντας από το τέλος**.` : "Εδώ είναι ήδη το πρώτο ελεύθερο κελί: δεν μετακινείται τίποτα."}`,
        `Μόνο τότε γράφεται το ${INSERT_X}. Σύνολο: **${plural(counters.moves, "μετακίνηση", "μετακινήσεις")}** για μία εισαγωγή.`,
      ],
      what: `Πάτα **Εκτέλεση** για να δεις κάθε μετακίνηση χωριστά. Άλλαξε τη θέση από την μπάρα: στο 0 μετακινούνται όλα, στο ${before.length} κανένα.`,
      why: "Από το τέλος, γιατί αν ξεκινούσαμε από τη θέση i θα πατούσαμε την επόμενη τιμή πριν τη σώσουμε.",
      observe: `Μετακινήσεις = size − i = ${before.length} − ${i} = ${before.length - i}. Όσο πιο μπροστά, τόσο ακριβότερο.`,
      callout: {
        title: "Κόστος",
        text: "O(n): στη χειρότερη (θέση 0) μετακινούνται όλα τα στοιχεία.",
      },
    }),
  },
  {
    id: "remove",
    title: "Διαγραφή από τη μέση",
    kind: "remove",
    param: { kind: "index", def: 1 },
    view: ({ param: i, counters, before }) => ({
      title: "Διαγραφή από τη μέση",
      badge: "Διαγραφή",
      body: [
        `Βγάζοντας το **${before[i]}** μένει τρύπα στη θέση ${i}, και ένας πίνακας δεν επιτρέπεται να έχει τρύπες: το \`a[k]\` πρέπει να είναι πάντα το k-οστό στοιχείο.`,
        `${counters.moves > 0 ? "Οπότε όλα όσα ακολουθούν μετακινούνται μία θέση **αριστερά** για να κλείσει το κενό" : "Ήταν το τελευταίο, οπότε δεν μετακινείται τίποτα"}: **${plural(counters.moves, "μετακίνηση", "μετακινήσεις")}** για να βγει μία τιμή.`,
      ],
      what: `Πάτα **Εκτέλεση**. Τώρα η σειρά είναι από αριστερά προς τα δεξιά. Δοκίμασε τη θέση ${before.length - 1} (το τελευταίο).`,
      why: "Από αριστερά, γιατί κάθε τιμή πάει στο κελί που μόλις άδειασε.",
      observe: `Μετακινήσεις = size − 1 − i = ${before.length - 1 - i}. Το τελευταίο κελί μένει ελεύθερο.`,
      callout: {
        title: "Κόστος",
        text: "O(n) ξανά: η διαγραφή στη θέση 0 μετακινεί όλα τα υπόλοιπα.",
      },
    }),
  },
  {
    id: "append",
    title: "Προσθήκη στο τέλος",
    kind: "append",
    view: ({ before, counters }) => ({
      title: "Προσθήκη στο τέλος",
      badge: "Append",
      body: [
        `Η προσθήκη στο τέλος είναι η φθηνή περίπτωση. Το **${APPEND_X}** μπαίνει στο πρώτο ελεύθερο κελί, \`a[size]\` = \`a[${before.length}]\`, και δεν μετακινείται τίποτα άλλο.`,
        `${plural(counters.writes, "εγγραφή", "εγγραφές")}, ${plural(counters.moves, "μετακίνηση", "μετακινήσεις")}. Το size γίνεται ${before.length + 1}.`,
      ],
      what: "Το νέο στοιχείο κάθεται στο κελί που έδειχνε το size. Ο δείκτης size προχωρά μία θέση.",
      why: "Δεν υπάρχει τίποτα μετά από αυτό που να χρειάζεται μετακίνηση.",
      observe: `Ελεύθερα κελιά: ${CAPACITY - before.length - 1}. Τι γίνεται όταν τελειώσουν;`,
      callout: { title: "Κόστος", text: "O(1), εφόσον υπάρχει ελεύθερο κελί." },
    }),
  },
  {
    id: "full",
    title: "Όταν γεμίσει",
    kind: "full",
    view: () => ({
      title: "Όταν γεμίσει",
      badge: "Όριο",
      body: [
        `Με το **${FILL_X}** πιάνονται και τα ${CAPACITY} κελιά. Το επόμενο, **${OVER_X}**, δεν έχει πού να πάει: το κελί ${addrOf(CAPACITY)} ανήκει ήδη σε **άλλα δεδομένα**. Ο πίνακας δεν μπορεί να μεγαλώσει εκεί που βρίσκεται.`,
        "Για περισσότερο χώρο χρειάζεται **νέος, μεγαλύτερος** πίνακας και αντιγραφή όλων των στοιχείων. Αυτό το κάνει αυτόματα ο **δυναμικός πίνακας** (ArrayList): το επόμενο μάθημα.",
      ],
      what: `Πάτα **Εκτέλεση**: το ${FILL_X} γεμίζει το τελευταίο κελί, και το ${OVER_X} συναντά τον γείτονα.`,
      why: "Η μνήμη μοιράζεται σε μπλοκ. Το μπλοκ του πίνακα κλείστηκε με συγκεκριμένο μέγεθος όταν δημιουργήθηκε.",
      observe:
        "Στη Java: `new int[7]` κλειδώνει τη χωρητικότητα για πάντα· το `length` δεν αλλάζει.",
      callout: {
        title: "Κανόνας",
        text: "Πολλά «δώσε μου το στοιχείο i» → πίνακας. Πολλές εισαγωγές στη μέση → συνδεδεμένη λίστα.",
      },
    }),
  },
];

/** Contents at the start of step k (every earlier step applied with its default choice). */
export function contentsAt(k: number): number[] {
  let a = [...START];
  for (let j = 0; j < k; j++) {
    const s = ARR_STEPS[j];
    const op = opOf(s, a, s.param?.def ?? 0);
    if (op && s.kind !== "full") a = runOp(a, op).after;
  }
  return a;
}

/** Allowed range of the step's choice for contents of length `size`. */
export function paramRange(kind: ParamKind, size: number): [number, number] {
  return kind === "index" ? [0, size - 1] : [0, size];
}

function opOf(step: ArrStep, a: number[], p: number): ArrOp | undefined {
  switch (step.kind) {
    case "read":
      return { kind: "read", i: p };
    case "search":
      return { kind: "search", x: targetValue(a, p) };
    case "insert":
      return { kind: "insert", i: p, x: INSERT_X };
    case "remove":
      return { kind: "remove", i: p };
    case "append":
      return { kind: "append", x: APPEND_X };
    case "full":
      return { kind: "append", x: FILL_X };
    default:
      return undefined;
  }
}

/** Search target by position: an element of `a`, or (p = size) a value that is missing. */
export function targetValue(a: number[], p: number): number {
  return p >= a.length ? Math.max(...a) + 2 : a[p];
}

/** Execution context of step `k` with choice `p` (defaults to the step's default). */
export function arrCtx(k: number, p?: number): ArrCtx {
  const step = ARR_STEPS[k];
  const before = contentsAt(k);
  const [lo, hi] = step.param ? paramRange(step.param.kind, before.length) : [0, 0];
  const param = Math.min(hi, Math.max(lo, p ?? step.param?.def ?? 0));
  const op = opOf(step, before, param);
  if (!op) {
    return {
      kind: step.kind,
      before,
      after: before,
      param,
      idle: idleState(before),
      micro: [],
      counters: {},
      ok: true,
    };
  }
  const run = runOp(before, op);
  let micro = run.trace;
  let after = run.after;
  let ok = run.ok;
  if (step.kind === "full") {
    // fill the last cell, then try one more: counters continue across both operations
    const over = runOp(run.after, { kind: "append", x: OVER_X });
    const end = run.trace[run.trace.length - 1].counters ?? {};
    micro = [
      ...run.trace,
      ...over.trace.map((s) => ({
        ...s,
        counters: Object.fromEntries(
          Object.entries(s.counters ?? {}).map(([c, v]) => [c, v + (end[c] ?? 0)]),
        ),
      })),
    ];
    after = over.after;
    ok = over.ok;
  }
  const last = micro[micro.length - 1];
  return {
    kind: step.kind,
    before,
    after,
    param,
    op,
    idle: last.state,
    micro,
    counters: last.counters ?? {},
    ok,
    target: op.kind === "search" ? op.x : undefined,
    found: op.kind === "search" ? (last.state.result ?? -1) : undefined,
    readValue: op.kind === "read" ? last.state.result : undefined,
  };
}

export function arraysSearchText(): { title: string; text: string }[] {
  return ARR_STEPS.map((s, k) => {
    const v = s.view(arrCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}

export const CODE_PREFIX: Record<ArrKind, string> = {
  layout: "rd",
  read: "rd",
  search: "sr",
  insert: "in",
  remove: "rm",
  append: "ap",
  full: "ap",
};

export { INSERT_X, APPEND_X, FILL_X, OVER_X };
