/**
 * Visual story of "Memory & Pointers". Each step executes a slice of the
 * lesson program on the memory machine; every address and value quoted in
 * the text is read from the machine's state, so text, board, code and
 * counters always agree (also when the learner changes the index i).
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  emptyMemory,
  lessonProgram,
  traceProgram,
  WORD,
  type MemState,
} from "@/lib/algorithms/memory/machine";
import type { Trace } from "@/lib/trace/types";

export interface MemCtx {
  /** index read by a[i] */
  i: number;
  before: MemState;
  after: MemState;
  /** micro-steps executed by this step */
  micro: Trace<MemState>;
  /** addresses whose content changed in this step */
  changed: number[];
  /** the program stopped with an error inside this step */
  error?: string;
  /** value produced by the last read of this step */
  result?: string;
  /** program counters before this step started (traces count from the start) */
  baseCounters: Record<string, number>;
  /** address of a variable's cell (after the step) */
  at(name: string): number;
  /** what a variable's cell holds, as text */
  holds(name: string): string;
}

export interface MemoryStep {
  id: string;
  title: string;
  /** number of program instructions executed after this step */
  upTo: number;
  /** shows the index control (a[i]) */
  usesIndex?: boolean;
  view(ctx: MemCtx): StepView;
}

export const DEFAULT_INDEX = 2;
export const INDEX_MIN = 0;
export const INDEX_MAX = 4;

export const MEMORY_STEPS: MemoryStep[] = [
  {
    id: "cells",
    title: "Αριθμημένα κελιά",
    upTo: 0,
    view: () => ({
      title: "Αριθμημένα κελιά",
      badge: "Έννοια",
      body: [
        "Η μνήμη του υπολογιστή είναι μια **μακριά σειρά από κελιά**. Κάθε κελί έχει έναν αριθμό, τη **διεύθυνσή** του, και χωράει μία τιμή.",
        `Εδώ βλέπεις 12 κελιά των ${WORD} bytes, στις διευθύνσεις 100, 104, …, 144. Η πραγματική μνήμη έχει δισεκατομμύρια.`,
      ],
      what: "Ένα ισομετρικό «ράφι» με 12 άδειες θέσεις. Στην μπροστινή πλευρά είναι γραμμένη η διεύθυνση κάθε κελιού.",
      why: `Οι διευθύνσεις μετρούν **bytes**. Ένας \`int\` της Java πιάνει ${WORD} bytes, γι' αυτό τα διαδοχικά κελιά απέχουν κατά ${WORD}.`,
      observe: "Δεν υπάρχουν ακόμη ονόματα: ο υπολογιστής ξέρει μόνο αριθμούς διευθύνσεων.",
      callout: {
        title: "Εικόνα",
        text: "Ένας δρόμος με σπίτια: ο αριθμός λέει **πού**, το σπίτι κρατά **τι**.",
      },
    }),
  },
  {
    id: "variable",
    title: "Μεταβλητή: κελί με όνομα",
    upTo: 1,
    view: (c) => ({
      title: "Μεταβλητή: κελί με όνομα",
      badge: "Αποθήκευση",
      body: [
        `Η εντολή \`x ← 42\` διαλέγει ένα ελεύθερο κελί, γράφει μέσα το 42 και θυμάται ότι το **x** σημαίνει «το κελί ${c.at("x")}».`,
        `Εσύ γράφεις \`x\`· ο υπολογιστής πηγαίνει στη διεύθυνση ${c.at("x")}.`,
      ],
      what: `Ένας κύβος με την τιμή 42 μπαίνει στο κελί ${c.at("x")} και από κάτω κρέμεται η ετικέτα \`x\`.`,
      why: "Τα ονόματα υπάρχουν για τους ανθρώπους. Μετά τη μεταγλώττιση μένουν μόνο διευθύνσεις.",
      observe: "Η τιμή (42) και η διεύθυνση (το κελί) είναι δύο εντελώς διαφορετικά πράγματα.",
    }),
  },
  {
    id: "pointer",
    title: "Ο δείκτης κρατά διεύθυνση",
    upTo: 2,
    view: (c) => ({
      title: "Ο δείκτης κρατά διεύθυνση",
      badge: "Δείκτης",
      body: [
        "Ένα κελί χωράει οποιονδήποτε αριθμό, και μια διεύθυνση είναι αριθμός. Άρα ένα κελί μπορεί να κρατά **τη διεύθυνση άλλου κελιού**. Αυτό είναι ο **δείκτης** (pointer).",
        `Το \`p\` ζει στο κελί ${c.at("p")} και κρατά το ${c.at("x")}: **δείχνει** στο \`x\`.`,
      ],
      what: `Ένας μπλε κύβος (διεύθυνση) στο κελί ${c.at("p")} και ένα βέλος προς το κελί ${c.at("x")}.`,
      why: "Με μια διεύθυνση μπορείς να βρεις δεδομένα χωρίς να τα αντιγράψεις: μόνο ένας αριθμός μετακινείται.",
      observe: "Το βέλος δεν είναι «μαγεία»: είναι απλώς ο αριθμός που γράφει πάνω στον μπλε κύβο.",
      callout: { title: "Διάβασέ το", text: "«Το p ξέρει πού είναι το x», όχι «το p είναι 42»." },
    }),
  },
  {
    id: "follow",
    title: "Ακολούθησε τον δείκτη",
    upTo: 3,
    view: (c) => ({
      title: "Ακολούθησε τον δείκτη",
      badge: "Ανάγνωση",
      body: [
        "Για να χρησιμοποιήσεις έναν δείκτη τον **ακολουθείς** (dereference): διαβάζεις τη διεύθυνση που κρατά, πηγαίνεις σε εκείνο το κελί και παίρνεις ό,τι βρίσκεται εκεί.",
        `Πάτα **Εκτέλεση**: το \`p\` δίνει ${c.at("x")}, ένα άλμα, και στο κελί ${c.at("x")} βρίσκουμε **${c.result ?? "42"}**.`,
      ],
      what: "Πρώτα φωτίζεται το κελί του `p` (ανάγνωση), μετά μια κουκκίδα ταξιδεύει πάνω στο βέλος (άλμα), και τέλος φωτίζεται το κελί του `x`.",
      why: "Κάθε αποαναφορά κοστίζει μία επιπλέον ανάγνωση μνήμης. Είναι O(1), αλλά δεν είναι δωρεάν.",
      observe:
        "Δύο αναγνώσεις και ένα άλμα για μία τιμή. Μια linked list κάνει ένα τέτοιο άλμα για **κάθε** κόμβο.",
    }),
  },
  {
    id: "write",
    title: "Γράψε μέσω του δείκτη",
    upTo: 4,
    view: (c) => ({
      title: "Γράψε μέσω του δείκτη",
      badge: "Εγγραφή",
      body: [
        `Μπορείς και να **γράψεις** μέσω δείκτη. Το «βάλε 7 εκεί που δείχνει το p» πηγαίνει στο κελί ${c.at("x")} και αντικαθιστά ό,τι υπάρχει.`,
        `Κανείς δεν ανέφερε το \`x\`, όμως τώρα το \`x\` είναι **${c.holds("x")}**. Είναι το ίδιο κελί.`,
      ],
      what: `Το βέλος φωτίζεται και ο κύβος στο ${c.at("x")} ξαναγράφεται από 42 σε 7.`,
      why: "Ο δείκτης δίνει πρόσβαση σε **ξένα** δεδομένα: όποιος έχει τη διεύθυνση μπορεί να τα αλλάξει.",
      observe: "Η ετικέτα `x` δεν κουνήθηκε· άλλαξε μόνο το περιεχόμενο του κελιού της.",
      callout: {
        title: "Προσοχή",
        text: "Έτσι ένα κομμάτι του προγράμματος αλλάζει δεδομένα που ένα άλλο θεωρούσε δικά του.",
      },
    }),
  },
  {
    id: "alias",
    title: "Δύο δείκτες, ένα κελί",
    upTo: 5,
    view: (c) => ({
      title: "Δύο δείκτες, ένα κελί",
      badge: "Αντιγραφή",
      body: [
        `Η αντιγραφή ενός δείκτη αντιγράφει τη **διεύθυνση**, όχι αυτό που δείχνει. Το \`q ← p\` δίνει και στο \`q\` τον αριθμό ${c.at("x")}.`,
        "Τώρα το `p` και το `q` οδηγούν στο ίδιο κελί. Αλλαγή μέσω οποιουδήποτε τη βλέπουν και οι δύο. Αυτό λέγεται **aliasing**.",
      ],
      what: `Ένας δεύτερος μπλε κύβος στο κελί ${c.at("q")} και ένα δεύτερο βέλος προς το ${c.at("x")}.`,
      why: "Αντιγράφηκαν μόνο 4 bytes (η διεύθυνση), όσο μεγάλα κι αν είναι τα δεδομένα. Γι' αυτό η ανάθεση αναφοράς είναι O(1).",
      observe: "Υπάρχει ακόμη **ένας** κύβος με τιμή 7. Δεν δημιουργήθηκε αντίγραφο του x.",
    }),
  },
  {
    id: "null",
    title: "Δείχνει στο πουθενά: null",
    upTo: 6,
    view: (c) => ({
      title: "Δείχνει στο πουθενά: null",
      badge: "Null",
      body: [
        "Ένας δείκτης δεν είναι υποχρεωτικό να δείχνει κάπου. Η ειδική τιμή **null** σημαίνει «πουθενά».",
        `Το \`p\` είναι τώρα null. Το \`q\` δείχνει ακόμη στο \`x\`, και το \`x\` (${c.holds("x")}) δεν πειράχτηκε.`,
      ],
      what: `Ο κύβος του \`p\` γίνεται διακεκομμένος με την ένδειξη null και το βέλος του εξαφανίζεται. Το βέλος του \`q\` μένει.`,
      why: "Το null είναι τρόπος να πεις «δεν υπάρχει (ακόμη) τιμή». Το τέλος μιας linked list σημαδεύεται με null.",
      observe: "Η αλλαγή του `p` δεν επηρεάζει ούτε το `q` ούτε το κελί που έδειχνε.",
      callout: {
        title: "Προσοχή",
        text: "Η ακολούθηση ενός null δείκτη είναι σφάλμα: στη Java, **NullPointerException** (θα το δεις στο βήμα 9).",
      },
    }),
  },
  {
    id: "array",
    title: "Πίνακας: συνεχόμενα κελιά",
    upTo: 8,
    usesIndex: true,
    view: (c) => {
      const base = c.after.cells.find((x) => x.owner === "a[0]")?.addr ?? 128;
      const target = base + c.i * WORD;
      return {
        title: "Πίνακας: συνεχόμενα κελιά",
        badge: "Πίνακας",
        body: [
          `Ένας πίνακας είναι **συνεχόμενα κελιά**. Το \`a\` (κελί ${c.at("a")}) κρατά μόνο τη διεύθυνση αρχής ${base}.`,
          c.error
            ? `Για i = ${c.i}: ${base} + ${c.i} × ${WORD} = ${target}, εκτός του πίνακα (μήκος 4). Η Java σταματά με **ArrayIndexOutOfBoundsException**.`
            : `Για το \`a[${c.i}]\`: ${base} + ${c.i} × ${WORD} = **${target}**, ένα άλμα, τιμή **${c.result}**. Ίδιο κόστος για κάθε i και κάθε μέγεθος: **O(1)**.`,
        ],
        what: "Τέσσερις κύβοι καταλαμβάνουν τα κελιά 128–140. Στην Εκτέλεση εμφανίζεται ο υπολογισμός της διεύθυνσης και μετά το άλμα κατευθείαν στο σωστό κελί.",
        why: "Αφού τα στοιχεία είναι διαδοχικά και ίδιου μεγέθους, η θέση του i-οστού υπολογίζεται με μια πράξη: αρχή + i × μέγεθος. Δεν χρειάζεται να «περπατήσεις» τα προηγούμενα.",
        observe:
          "Άλλαξε το **i** από την μπάρα (0–4). Με i = 4 δες τι κάνει η Java όταν ζητάς κελί έξω από τον πίνακα.",
      };
    },
  },
  {
    id: "java-references",
    title: "Java: αναφορές και NullPointerException",
    upTo: 11,
    view: (c) => ({
      title: "Java: αναφορές και NullPointerException",
      badge: "Java",
      body: [
        "Στη Java δεν γράφεις διευθύνσεις, αλλά κάθε μεταβλητή πίνακα ή αντικειμένου είναι **αναφορά** (reference): κρατά τη θέση του αντικειμένου, ακριβώς όπως ο δείκτης.",
        `\`b = a\` αντιγράφει την αναφορά· το \`b[0] = 99\` αλλάζει και το \`a[0]\` (τώρα **${c.after.cells.find((x) => x.owner === "a[0]")?.value}**). Και η ανάγνωση μέσω του null \`p\` σταματά με **NullPointerException**.`,
      ],
      what: "Ένα δεύτερο βέλος (`b`) προς τον ίδιο πίνακα, εγγραφή στο κελί 128, και στο τέλος κόκκινο σφάλμα στο κελί του `p`.",
      why: "Η Java δεν επιτρέπει αριθμητική με διευθύνσεις και ελέγχει όρια και null. Τα λάθη γίνονται εξαιρέσεις αντί για σιωπηλή αλλοίωση μνήμης.",
      observe: "Το πρόγραμμα σταματά στη γραμμή του σφάλματος: ό,τι ακολουθεί δεν εκτελείται.",
      callout: {
        title: "Σύνοψη",
        text: "Διεύθυνση ≠ τιμή. Αντιγραφή αναφοράς = O(1) και aliasing. null = «πουθενά». `a[i]` = αρχή + i × μέγεθος = O(1).",
      },
    }),
  },
];

/** Execution context of step `k` (with array index `i`). */
export function memoryCtx(k: number, i = DEFAULT_INDEX): MemCtx {
  const step = MEMORY_STEPS[k];
  const from = k === 0 ? 0 : MEMORY_STEPS[k - 1].upTo;
  const pt = traceProgram(lessonProgram(i));
  const executed = pt.after.length; // fewer than the program length if it stopped
  const stateAt = (n: number): MemState =>
    n <= 0 ? emptyMemory() : (pt.after[Math.min(n, executed) - 1] ?? emptyMemory());
  const before = stateAt(from);
  const after = stateAt(step.upTo);
  const lo = from < pt.starts.length - 1 ? pt.starts[from] : pt.trace.length;
  const hi = pt.starts[Math.min(step.upTo, pt.starts.length - 1)];
  const micro = pt.trace.slice(lo, hi);
  const changed = after.cells
    .filter((c, j) => {
      const b = before.cells[j];
      return b.kind !== c.kind || b.value !== c.value;
    })
    .map((c) => c.addr);
  const last = micro[micro.length - 1];
  const error = last?.state.focus.error?.text;
  const result = [...micro].reverse().find((s) => s.state.result !== undefined)?.state.result;
  const show = (name: string) => {
    const a = after.vars[name];
    const c = a === undefined ? undefined : after.cells.find((x) => x.addr === a);
    if (!c) return "—";
    return c.kind === "int"
      ? String(c.value)
      : c.kind === "ref"
        ? `→ ${c.value}`
        : c.kind === "null"
          ? "null"
          : "—";
  };
  const baseCounters = (lo > 0 ? pt.trace[lo - 1]?.counters : undefined) ?? {
    reads: 0,
    writes: 0,
    hops: 0,
  };
  return {
    i,
    before,
    after,
    micro,
    changed,
    error,
    result,
    baseCounters,
    at: (n) => after.vars[n] ?? before.vars[n] ?? NaN,
    holds: show,
  };
}

/** Plain text of every step (default i), for the offline search index. */
export function memorySearchText(): { title: string; text: string }[] {
  return MEMORY_STEPS.map((s, k) => {
    const v = s.view(memoryCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}
