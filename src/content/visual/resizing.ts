/**
 * Visual story of "Resizing & Rehashing": a table of four buckets takes fig,
 * tea and egg, and must grow before ham fits. Steps 3, 5, 6 and 7 are slices of
 * one run that grows twice (4 → 8 → 16); step 4 grows by plain copying and
 * loses a key; step 9 grows the same table one bucket per request.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import { randomKeys } from "@/lib/algorithms/collision-handling/collisions";
import { distribute, hash, spread } from "@/lib/algorithms/hash-tables/table";
import {
  empty,
  movesPerPut,
  sizeOf,
  total,
  traceSlowGrowth,
  traceTable,
  type RSOp,
  type RSState,
} from "@/lib/algorithms/resizing/resize";
import type { Trace } from "@/lib/trace/types";

export type RSKind =
  "fill" | "fixed" | "limit" | "copy" | "rehash" | "room" | "split" | "cost" | "slow" | "recap";

const put = (key: string): RSOp => ({ kind: "put", key });
const FIRST = ["fig", "tea", "egg"];
export const MORE = ["ham", "rye", "nut", "oat"];
export const CROWD = ["ham", "oat", "rye", "jam", "nut", "leek", "rice", "milk", "lime"];

const fill = traceTable(FIRST.map(put));
const START = { table: fill.after.table, order: fill.after.order };
const main = traceTable(MORE.map(put), START);
/** table of eight buckets just before oat makes it grow again */
const AT_EIGHT = (() => {
  const run = traceTable(MORE.slice(0, 3).map(put), START).after;
  return run.table;
})();
export const RUNS = {
  fill,
  fixed: traceTable(CROWD.map(put), { ...START, grow: "never" }),
  main,
  copy: traceTable([put("ham"), { kind: "get", key: "fig" }], { ...START, grow: "copy" }),
  slow: traceSlowGrowth(AT_EIGHT, "oat", ["nut", "ham", "rye", "pie"]),
};
type RunName = keyof typeof RUNS;

const at = (line: string, n: number) =>
  RUNS.main.trace.findIndex((t) => t.line === line && t.state.n === n);
const ALLOC = at("gr-new", 0);
const DONE = at("gr-done", 0);
const CHECK2 = at("pt-check", 3);

export const PUTS = 32;
export const MOVES = { double: movesPerPut(PUTS, "double"), plus4: movesPerPut(PUTS, "plus4") };
export const TOTALS = [100, 1000, 10000].map((n) => ({
  n,
  double: total(movesPerPut(n, "double")),
  plus4: total(movesPerPut(n, "plus4")),
}));
/** just before growing at each limit: nodes to find a key, and buckets per key */
export const LIMITS = [0.5, 0.75, 1, 2].map((limit) => {
  const m = 1024;
  const n = Math.round(limit * m);
  return {
    limit,
    hit: spread(distribute(randomKeys(n, 30), "poly", m)).mean,
    space: m / n,
  };
});
export const num = (x: number, d = 1) => x.toLocaleString("el-GR", { maximumFractionDigits: d });
const tallest = Math.max(...RUNS.fixed.after.table.map((c) => c.length));
const FIXED_N = sizeOf(RUNS.fixed.after.table);

export interface RSCtx {
  kind: RSKind;
  idle: RSState;
  micro: Trace<RSState>;
  counters: Record<string, number>;
  line: string;
  note?: string;
}

export interface RSStep {
  id: string;
  title: string;
  kind: RSKind;
  run: RunName;
  from?: number;
  to?: number;
  view(ctx: RSCtx): StepView;
}

export const RS_STEPS: RSStep[] = [
  {
    id: "fill",
    title: "Ο πίνακας γεμίζει",
    kind: "fill",
    run: "fill",
    view: () => ({
      title: "Ο πίνακας γεμίζει",
      badge: "Load factor",
      body: [
        "Ξεκινάμε μικρά, με 4 κάδους. Μπαίνουν τα «fig», «tea» και «egg». Τα δύο πρώτα έχουν τον ίδιο κάδο, οπότε κάνουν αλυσίδα.",
        "Κλειδιά δια κάδους: 3 / 4 = **0,75**. Αυτός ο αριθμός λέγεται **load factor**, και λέει πόσο γεμάτος είναι ο πίνακας.",
      ],
      what: "Πάτα **Εκτέλεση**: κάθε κλειδί περιμένει δεξιά και μετά πηγαίνει στον κάδο του. Η αλυσίδα ενός κάδου φαίνεται ως στοίβα.",
      why: "Στο προηγούμενο μάθημα είδαμε ότι το κόστος μιας αναζήτησης εξαρτάται από το load factor, όχι από το πλήθος των κλειδιών.",
      observe:
        "Αριστερά στον πίνακα γράφεται ο λόγος κλειδιά / κάδοι. Άλλαξε σε κάθε εισαγωγή, επειδή οι κάδοι έμειναν 4.",
    }),
  },
  {
    id: "fixed",
    title: "Αν δεν μεγαλώσει ποτέ",
    kind: "fixed",
    run: "fixed",
    view: () => ({
      title: "Αν δεν μεγαλώσει ποτέ",
      badge: "Πρόβλημα",
      body: [
        `Βάζουμε άλλα ${CROWD.length} κλειδιά στους ίδιους 4 κάδους. Έγιναν ${FIXED_N}, και το load factor ${num(FIXED_N / 4)}.`,
        `Η μεγαλύτερη αλυσίδα έχει ${tallest} κλειδιά. Με ένα εκατομμύριο κλειδιά, κάθε αλυσίδα θα είχε περίπου 250.000.`,
      ],
      what: "Πάτα **Εκτέλεση**: οι στοίβες ψηλώνουν, γιατί δεν έχουν πού αλλού να πάνε τα κλειδιά.",
      why: "Με σταθερό m, το μέσο μήκος αλυσίδας n / m μεγαλώνει ανάλογα με το n. Το O(1) ήταν υπόσχεση μόνο όσο το n / m έμενε μικρό.",
      observe:
        "Η hash function δεν φταίει, μοιράζει καλά. Απλώς δεν υπάρχουν αρκετοί κάδοι για να μοιράσει.",
    }),
  },
  {
    id: "limit",
    title: "Το όριο",
    kind: "limit",
    run: "main",
    from: 0,
    to: ALLOC,
    view: () => ({
      title: "Το όριο",
      badge: "Απόφαση",
      body: [
        "Επιστρέφουμε στα 3 κλειδιά. Έρχεται το «ham», και με αυτό θα γινόταν 4 / 4 = 1. Το όριό μας είναι **0,75**, άρα ο πίνακας μεγαλώνει **πριν** από την εισαγωγή.",
        "Ζητάμε νέο πίνακα με διπλάσιους κάδους: 8.",
      ],
      what: "Πάτα **Εκτέλεση**: πρώτα ο έλεγχος, μετά εμφανίζεται πίσω ο νέος, άδειος πίνακας. Το «ham» περιμένει.",
      why: "Ένας πίνακας δεν μεγαλώνει επί τόπου, όπως είδαμε στα dynamic arrays. Χρειάζεται νέο, συνεχόμενο κομμάτι μνήμης.",
      observe:
        "Το 0,75 δεν είναι νόμος, είναι συμβιβασμός. Χαμηλότερο όριο σημαίνει πιο κοντές αλυσίδες, και περισσότερους άδειους κάδους.",
    }),
  },
  {
    id: "copy",
    title: "Η παγίδα της αντιγραφής",
    kind: "copy",
    run: "copy",
    view: () => ({
      title: "Η παγίδα της αντιγραφής",
      badge: "Λάθος",
      body: [
        "Στα dynamic arrays αντιγράφαμε κάθε στοιχείο στην ίδια θέση. Ας κάνουμε το ίδιο: τα «fig» και «tea» μένουν στον 0, το «egg» στον 1.",
        `Μετά ψάχνουμε το «fig»: ${hash("fig")} mod **8** = 4. Ο κάδος 4 δεν το έχει. Χάθηκε, ενώ είναι ακόμη στον πίνακα.`,
      ],
      what: "Πάτα **Εκτέλεση**: ο πίνακας μεγαλώνει με απλή αντιγραφή, μπαίνει το «ham», και η αναζήτηση του «fig» αποτυγχάνει.",
      why: "Η θέση ενός κλειδιού βγαίνει από το hash **και** το πλήθος των κάδων. Άλλαξε το δεύτερο, άρα άλλαξε και η θέση.",
      observe:
        "Το «tea» θα βρισκόταν κανονικά, γιατί κατά τύχη ο νέος του κάδος είναι πάλι ο 0. Τέτοια λάθη ξεφεύγουν εύκολα από ένα βιαστικό test.",
    }),
  },
  {
    id: "rehash",
    title: "Νέο mod για κάθε κλειδί",
    kind: "rehash",
    run: "main",
    from: ALLOC,
    to: DONE,
    view: (c) => ({
      title: "Νέο mod για κάθε κλειδί",
      badge: "Rehashing",
      body: [
        "Κάθε κλειδί υπολογίζει ξανά τον κάδο του, με 8 αντί για 4. Το «fig» πάει στον 4, το «tea» μένει στον 0, το «egg» πάει στον 5.",
        `Η αλυσίδα των «fig» και «tea» **χώρισε**. Κόστος: ${c.counters.moves} μεταφορές, μία για κάθε κλειδί.`,
      ],
      what: "Πάτα **Εκτέλεση**: τα κλειδιά περνούν ένα ένα από τον μπροστινό πίνακα στον πίσω. Στο τέλος ο παλιός φεύγει.",
      why: "Το hash δεν αλλάζει, αλλάζει μόνο το mod. Γι' αυτό πολλές υλοποιήσεις, όπως το `HashMap`, αποθηκεύουν το hash μαζί με το κλειδί και δεν το ξαναϋπολογίζουν.",
      observe: "Τα στοιχεία δεν αντιγράφονται. Οι ίδιοι κόμβοι μετακινούνται σε άλλη αλυσίδα.",
    }),
  },
  {
    id: "room",
    title: "Χώρος ξανά",
    kind: "room",
    run: "main",
    from: DONE,
    to: CHECK2 - 1,
    view: () => ({
      title: "Χώρος ξανά",
      badge: "Αποτέλεσμα",
      body: [
        "Το load factor έπεσε στο 0,38. Μπαίνουν το «ham», το «rye» και το «nut» χωρίς άλλη μεταφορά, και φτάνουμε πάλι στο 0,75.",
        "Το «ham» συγκρούεται πάλι με το «fig». Το μεγάλωμα κάνει τις συγκρούσεις **σπανιότερες**, δεν τις εξαφανίζει.",
      ],
      what: "Πάτα **Εκτέλεση**: τρεις εισαγωγές, η καθεμία με έναν έλεγχο ορίου που περνά.",
      why: "Με διπλάσιους κάδους, το μέσο μήκος αλυσίδας πέφτει στο μισό. Μένει όμως πιθανό δύο κλειδιά να έχουν τον ίδιο κάδο.",
      observe:
        "Μετά το πρώτο μεγάλωμα χώρεσαν 3 κλειδιά ως το όριο. Μετά το επόμενο θα χωρέσουν 6, μετά 12.",
    }),
  },
  {
    id: "split",
    title: "Μένει, ή πάει m πιο πέρα",
    kind: "split",
    run: "main",
    from: CHECK2,
    to: RUNS.main.trace.length - 1,
    view: () => ({
      title: "Μένει, ή πάει m πιο πέρα",
      badge: "8 → 16",
      body: [
        "Το «oat» προκαλεί δεύτερο μεγάλωμα. Κοίτα πού πάει κάθε κλειδί: ή μένει στον **ίδιο** κάδο, ή πηγαίνει ακριβώς **8** πιο πέρα. Ποτέ αλλού.",
        "Με 8 κάδους μετρούν τα τρία τελευταία bit του hash. Με 16 μετρούν τέσσερα. Το ένα νέο bit αποφασίζει: 0 μένει, 1 μετακινείται.",
      ],
      what: "Πάτα **Εκτέλεση**: κάθε κλειδί πηγαίνει ευθεία πίσω ή λοξά δεξιά. Στο πάνελ, τα τελευταία bit κάθε hash.",
      why: "Αν h mod 8 = b, τότε το h mod 16 είναι b ή b + 8. Ισχύει για κάθε διπλασιασμό, όποιο κι αν είναι το m.",
      observe:
        "Τα «egg» και «nut» ήταν μαζί στον 5. Το bit τους διαφέρει, και χώρισαν: 5 και 13. Τα «fig» και «ham» έχουν ίδιο bit, και έμειναν μαζί.",
      callout: {
        title: "Στο HashMap",
        text: "Κάθε αλυσίδα χωρίζεται σε δύο, χωρίς νέο mod: ένας έλεγχος (hash & oldCapacity) == 0 αρκεί. Γι' αυτό οι κάδοι είναι πάντα δύναμη του 2.",
      },
    }),
  },
  {
    id: "cost",
    title: "Ακριβό, αλλά σπάνιο",
    kind: "cost",
    run: "main",
    view: () => ({
      title: "Ακριβό, αλλά σπάνιο",
      badge: "Amortized O(1)",
      body: [
        `Μία εισαγωγή που μεγαλώνει τον πίνακα μεταφέρει **όλα** τα κλειδιά: O(n). Σε ${PUTS} εισαγωγές αυτό έγινε ${MOVES.double.filter(Boolean).length} φορές, με ${total(MOVES.double)} μεταφορές συνολικά, ${num(total(MOVES.double) / PUTS)} ανά εισαγωγή.`,
        `Αν ο πίνακας μεγάλωνε κατά 4 κάδους κάθε φορά, οι μεταφορές θα ήταν ${total(MOVES.plus4)}.`,
      ],
      what: "Μια στήλη για κάθε εισαγωγή, με ύψος τα κλειδιά που μετέφερε. Πίσω: +4 κάδοι. Μπροστά: διπλασιασμός.",
      why: "Με διπλασιασμό, κάθε μεγάλωμα απέχει διπλάσιο από το προηγούμενο, όσο διπλασιάζεται και το κόστος του. Το άθροισμα 3 + 6 + 12 + … μένει ανάλογο του n.",
      observe:
        "Είναι ο ίδιος λογαριασμός με τα dynamic arrays. Στο πάνελ, οι συνολικές μεταφορές για μεγαλύτερα n: η μία στήλη γίνεται επί 10, η άλλη επί 100.",
    }),
  },
  {
    id: "slow",
    title: "Χωρίς τη μεγάλη παύση",
    kind: "slow",
    run: "slow",
    view: () => ({
      title: "Χωρίς τη μεγάλη παύση",
      badge: "Σταδιακή μεταφορά",
      body: [
        "Ο μέσος όρος είναι καλός, αλλά **μία** εισαγωγή μπορεί να περιμένει πολύ. Σε έναν server με εκατομμύρια κλειδιά, αυτό φαίνεται ως απότομη καθυστέρηση.",
        "Η λύση: κράτα και τους δύο πίνακες, και σε κάθε επόμενη πράξη μετέφερε **έναν** κάδο. Μέχρι να αδειάσει ο παλιός, η αναζήτηση κοιτά και στους δύο.",
      ],
      what: "Πάτα **Εκτέλεση**: το «oat» μπαίνει χωρίς καμία μεταφορά. Μετά, κάθε get μετακινεί έναν κάδο πριν απαντήσει.",
      why: "Η συνολική δουλειά είναι η ίδια. Αλλάζει μόνο το ποιος την πληρώνει: πολλές πράξεις από λίγο, αντί για μία όλο.",
      observe:
        "Νέα κλειδιά μπαίνουν μόνο στον νέο πίνακα, αλλιώς ο παλιός δεν θα άδειαζε ποτέ. Έτσι δουλεύει το κύριο λεξικό του Redis.",
    }),
  },
  {
    id: "recap",
    title: "Πότε, πόσο, και τι να θυμάσαι",
    kind: "recap",
    run: "main",
    view: () => ({
      title: "Πότε, πόσο, και τι να θυμάσαι",
      badge: "Σύνοψη",
      body: [
        "**Πότε**: πριν το load factor περάσει το όριο. **Πόσο**: διπλάσιοι κάδοι. **Πώς**: νέο mod για κάθε κλειδί.",
        "Αν ξέρεις από πριν πόσα κλειδιά θα βάλεις, ζήτα από την αρχή αρκετούς κάδους, και δεν θα γίνει καμία μεταφορά.",
      ],
      what: "Στο πάνελ, τι κερδίζεις και τι πληρώνεις με κάθε όριο, λίγο πριν μεγαλώσει ο πίνακας.",
      why: "Χαμηλό όριο: γρήγορη αναζήτηση, πολλοί άδειοι κάδοι. Ψηλό όριο: λίγη μνήμη, μακρύτερες αλυσίδες.",
      observe:
        "Οι περισσότεροι πίνακες δεν μικραίνουν ποτέ μόνοι τους. Αν διαγράψεις σχεδόν τα πάντα από ένα `HashMap`, οι κάδοι του μένουν.",
      callout: {
        title: "Στη Java",
        text: "Το new HashMap<>(1000) φτιάχνει 1.024 κάδους και μεγαλώνει στα 769 κλειδιά. Από τη Java 19, το HashMap.newHashMap(1000) υπολογίζει σωστά τους κάδους για 1.000 κλειδιά.",
      },
    }),
  },
];

/** Execution context of step `k`. */
export function rsCtx(k: number): RSCtx {
  const def = RS_STEPS[k];
  const run = RUNS[def.run];
  if (def.kind === "cost" || def.kind === "recap")
    return {
      kind: def.kind,
      idle: { table: run.after.table, order: run.after.order },
      micro: [],
      counters: {},
      line: def.kind === "cost" ? "gr-move" : "pt-check",
    };
  const micro = run.trace.slice(def.from ?? 0, (def.to ?? run.trace.length - 1) + 1);
  const end = micro[micro.length - 1];
  return {
    kind: def.kind,
    idle: end.state,
    micro,
    counters: end.counters ?? {},
    line: end.line!,
    note: end.message,
  };
}

export const EMPTY_STATE: RSState = { table: empty(4), order: [] };

/** prefix of a full code label (gr-move → gr) */
export const prefixOf = (line: string) => line.split("-")[0];

export function rsSearchText(): { title: string; text: string }[] {
  return RS_STEPS.map((s, k) => {
    const v = s.view(rsCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}
