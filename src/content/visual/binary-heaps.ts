/**
 * Visual story of "Binary Heaps": the rule, what it does not promise, the
 * array, insertion and sifting up, a climb to the root, taking the top and
 * sifting down, the wrong child, removal from the middle, the max-heap, the
 * worst arrival order, and what a mix of pushes and pops costs.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  itemsOf,
  levelsFor,
  mixedCosts,
  still,
  traceExtract,
  traceFind,
  traceInsert,
  traceInserts,
  traceRemove,
  traceRule,
  traceSlots,
  valuesOf,
  type HeapRun,
  type HeapState,
  type Item,
} from "@/lib/algorithms/binary-heaps/heap";
import type { Trace } from "@/lib/trace/types";

export type HeapKind =
  | "rule"
  | "loose"
  | "array"
  | "insert"
  | "root"
  | "extract"
  | "wrong"
  | "remove"
  | "max"
  | "order"
  | "cost";

export const START = [3, 5, 8, 9, 7, 12];
export const ADDED = 4;
export const CLIMB = 1;
export const SOUGHT = 7;
export const MIDDLE = [2, 10, 3, 11, 12, 4, 5];
export const GONE = 11;
export const MAX = [12, 9, 8, 5, 7, 3];
export const MAX_ADDED = 10;
export const FALLING = [7, 6, 5, 4, 3, 2, 1];

const heap = itemsOf(START);
const insert = traceInsert(heap, "min", ADDED);
const after = insert.after.items;
export const RUNS = {
  rule: traceRule(heap, "min"),
  loose: traceFind(heap, "min", SOUGHT),
  array: traceSlots(heap, "min"),
  insert,
  root: traceInsert(after, "min", CLIMB),
  extract: traceExtract(after, "min"),
  wrong: traceExtract(after, "min", true),
  remove: traceRemove(itemsOf(MIDDLE), "min", GONE),
  max: traceInsert(itemsOf(MAX), "max", MAX_ADDED),
  order: traceInserts(FALLING, "min"),
} satisfies Record<string, HeapRun>;
type RunName = keyof typeof RUNS;
/** the items before each run */
const BEFORE: Record<RunName, Item[]> = {
  rule: heap,
  loose: heap,
  array: heap,
  insert: heap,
  root: after,
  extract: after,
  wrong: after,
  remove: RUNS.remove.trace[0].state.items,
  max: RUNS.max.trace[0].state.items.slice(0, -1),
  order: [],
};

/** a hundred pushes and pops on 100 to 3.000 items */
export const COSTS = mixedCosts(30, 100);
export const BIG = COSTS[COSTS.length - 1];
export const count = (run: HeapRun, name: "compares" | "swaps") =>
  run.trace.at(-1)?.counters?.[name] ?? 0;
/** thousands with a Greek point */
export const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ".");
const MILLION = 1_000_000;

export interface HeapCtx {
  kind: HeapKind;
  micro: Trace<HeapState>;
  idle: HeapState;
  before: Item[];
  counters: Record<string, number>;
  line: string;
  note?: string;
}
export interface HeapStep {
  id: string;
  title: string;
  kind: HeapKind;
  run: RunName;
  /** no run: show this line */
  line?: string;
  view(ctx: HeapCtx): StepView;
}

const list = (items: readonly Item[]) => valuesOf(items).join(", ");

export const HEAP_STEPS: HeapStep[] = [
  {
    id: "rule",
    title: "Το μικρότερο στην κορυφή",
    kind: "rule",
    run: "rule",
    view: (c) => ({
      title: "Το μικρότερο στην κορυφή",
      badge: "Έννοια",
      body: [
        "Ένα **binary heap** είναι δυαδικό δέντρο με έναν κανόνα: κάθε γονιός είναι **μικρότερος ή ίσος** από τα παιδιά του.",
        `Αφού κάθε γονιός νικά τα παιδιά του, η ρίζα νικά όλους. Το μικρότερο από ${list(c.idle.items)} είναι πάντα στην κορυφή: **${c.idle.items[0].value}**.`,
      ],
      what: "Πάτα **Εκτέλεση**: ελέγχουμε κάθε ακμή, γονιό με παιδί, επίπεδο προς επίπεδο.",
      why: "Ο κανόνας είναι τοπικός, μόνο ανάμεσα σε γονιό και παιδί. Μέσω της μεταβατικότητας όμως ισχύει σε κάθε δρόμο προς τα κάτω.",
      observe: `Χρειάστηκαν ${c.counters.compares} συγκρίσεις, μία ανά ακμή. Αυτό είναι **min-heap**. Με τον ανάποδο κανόνα είναι **max-heap**, με το μεγαλύτερο στην κορυφή.`,
    }),
  },
  {
    id: "loose",
    title: "Δεν είναι ταξινομημένο",
    kind: "loose",
    run: "loose",
    view: (c) => ({
      title: "Δεν είναι ταξινομημένο",
      badge: "Παγίδα",
      body: [
        "Το 9 είναι αριστερά και το 8 δεξιά. Ο heap **δεν** είναι ταξινομημένος και **δεν** είναι δέντρο αναζήτησης: δεν λέει τίποτα για αδέλφια.",
        `Ψάχνουμε το ${SOUGHT}. Δεν ξέρουμε αν είναι αριστερά ή δεξιά, άρα κοιτάμε και τα δύο. Μόνο όταν ένας κόμβος είναι ήδη πάνω από ${SOUGHT}, κόβουμε όλο το υποδέντρο του.`,
      ],
      what: "Πάτα **Εκτέλεση**: το 9 κόβει τον κλάδο του, γιατί από κάτω του όλα είναι μεγαλύτερα.",
      why: "Ο κανόνας εγγυάται μόνο ότι κάθε δρόμος προς τα κάτω μεγαλώνει. Δεν αρκεί για να επιλέξεις **ένα** παιδί, όπως στο binary search tree.",
      observe: `Βρέθηκε μετά από ${c.counters.compares} συγκρίσεις. Στη χειρότερη περίπτωση η αναζήτηση κοστίζει O(n): ο heap είναι φτιαγμένος για ένα πράγμα, να δίνει γρήγορα το πρώτο.`,
    }),
  },
  {
    id: "array",
    title: "Στην πραγματικότητα πίνακας",
    kind: "array",
    run: "array",
    view: () => ({
      title: "Στην πραγματικότητα πίνακας",
      badge: "Αποθήκευση",
      body: [
        "Ο heap γεμίζει **επίπεδο προς επίπεδο, από αριστερά**, χωρίς κενά: είναι πλήρες δέντρο. Αν αριθμήσεις τους κόμβους με αυτή τη σειρά, χωράνε σε έναν απλό πίνακα.",
        "Ο κόμβος στη θέση i έχει παιδιά στις **2i + 1** και **2i + 2**, και γονιό στη **⌊(i − 1) / 2⌋**.",
      ],
      what: "Πάτα **Εκτέλεση**: ο αριθμός στη γωνία κάθε κόμβου είναι η θέση του στον πίνακα μπροστά.",
      why: "Χωρίς κενά, η θέση κάθε κόμβου προκύπτει από τη θέση του γονιού του. Γι' αυτό δεν χρειάζονται δείκτες: γονιός και παιδιά βρίσκονται με μια πράξη.",
      observe:
        "Το δέντρο υπάρχει μόνο στο μυαλό μας. Ο κώδικας βλέπει μόνο τον πίνακα, και η κάθοδος είναι διπλασιασμός της θέσης.",
    }),
  },
  {
    id: "insert",
    title: "Εισαγωγή στο τέλος",
    kind: "insert",
    run: "insert",
    view: (c) => ({
      title: "Εισαγωγή στο τέλος",
      badge: "Εισαγωγή",
      body: [
        `Το ${ADDED} μπαίνει στην **επόμενη ελεύθερη θέση**: στο τέλος του πίνακα, δηλαδή στο πρώτο κενό του κάτω επιπέδου. Το σχήμα μένει πλήρες.`,
        `Ο κανόνας όμως σπάει: ${ADDED} < 8. Το ${ADDED} **ανεβαίνει** (sift up), αλλάζοντας θέση με τον γονιό του όσο είναι μικρότερο από αυτόν.`,
      ],
      what: "Πάτα **Εκτέλεση**: μία ανταλλαγή με το 8, και μετά σταματά κάτω από το 3.",
      why: "Ο γονιός που κατεβαίνει ήταν μικρότερος από όλο το υποδέντρο του. Άρα είναι σωστός και στη νέα του θέση: διορθώνεται μόνο ο δρόμος του νέου στοιχείου.",
      observe: `${c.counters.compares} συγκρίσεις, ${c.counters.swaps} ανταλλαγή. Ο υπόλοιπος heap δεν αγγίχτηκε καν.`,
    }),
  },
  {
    id: "root",
    title: "Ως τη ρίζα",
    kind: "root",
    run: "root",
    view: (c) => ({
      title: "Ως τη ρίζα",
      badge: "Εισαγωγή",
      body: [
        `Τώρα μπαίνει το **${CLIMB}**, μικρότερο από όλα. Η επόμενη ελεύθερη θέση είναι η ${c.before.length}: ανοίγει νέο επίπεδο.`,
        "Ανεβαίνει σε κάθε επίπεδο, ως τη ρίζα. Αυτή είναι η χειρότερη περίπτωση της εισαγωγής.",
      ],
      what: "Πάτα **Εκτέλεση**: τρεις ανταλλαγές, μία ανά επίπεδο.",
      why: `Το δέντρο είναι πλήρες, άρα με n στοιχεία έχει ⌊log₂ n⌋ + 1 επίπεδα. Με ${c.idle.items.length} στοιχεία είναι ${levelsFor(c.idle.items.length)}, και με ένα εκατομμύριο μόλις ${levelsFor(MILLION)}.`,
      observe: `${c.counters.swaps} ανταλλαγές. Η εισαγωγή κοστίζει **O(log n)** στη χειρότερη περίπτωση, και κατά μέσο όρο σταθερό χρόνο: τα περισσότερα στοιχεία είναι κοντά στα φύλλα.`,
    }),
  },
  {
    id: "extract",
    title: "Βγάζουμε το μικρότερο",
    kind: "extract",
    run: "extract",
    view: (c) => ({
      title: "Βγάζουμε το μικρότερο",
      badge: "Αφαίρεση",
      body: [
        "Το μικρότερο είναι στη ρίζα, άρα το βρίσκουμε αμέσως. Αν όμως το βγάλουμε, μένει **τρύπα στην κορυφή**.",
        "Τη γεμίζουμε με το **τελευταίο** στοιχείο, για να μείνει πλήρες το σχήμα. Μετά αυτό **κατεβαίνει** (sift down) όσο κάποιο παιδί του είναι μικρότερο.",
      ],
      what: "Πάτα **Εκτέλεση**: το 8 ανεβαίνει από το τέλος στην κορυφή και ξανακατεβαίνει, ανταλλάσσοντας θέση με το 4.",
      why: "Γιατί το τελευταίο; Είναι το μόνο που μπορεί να φύγει από τη θέση του χωρίς να αφήσει κενό στη μέση του πίνακα.",
      observe: `Επιστράφηκε το ${c.idle.out[0]}, και στην κορυφή βρίσκεται ήδη το επόμενο μικρότερο, ${c.idle.items[0].value}. ${c.counters.compares} συγκρίσεις: O(log n).`,
    }),
  },
  {
    id: "wrong",
    title: "Με το μικρότερο παιδί",
    kind: "wrong",
    run: "wrong",
    view: () => ({
      title: "Με το μικρότερο παιδί",
      badge: "Παγίδα",
      body: [
        "Ίδια αφαίρεση, αλλά τώρα το 8 αλλάζει θέση με το **μεγαλύτερο** παιδί του, το 5. Και το 5 είναι μικρότερο από το 8, άρα μοιάζει σωστό.",
        "Όμως το 5 βρίσκεται τώρα πάνω από το 4. Ο κανόνας έσπασε σε κλάδο που δεν θα ξανακοιτάξουμε.",
      ],
      what: "Πάτα **Εκτέλεση**: οι δύο κόκκινοι κόμβοι είναι ο γονιός και το παιδί που παραβιάζουν τον κανόνα.",
      why: "Αυτό που ανεβαίνει γίνεται γονιός **και των δύο** παιδιών. Πρέπει να είναι μικρότερο ή ίσο και από το άλλο παιδί, άρα πρέπει να είναι το μικρότερο από τα δύο.",
      observe:
        "Στο ανέβασμα δεν υπάρχει τέτοια επιλογή, γιατί κάθε κόμβος έχει έναν γονιό. Στο κατέβασμα υπάρχουν δύο παιδιά, και η σύγκριση ανάμεσά τους είναι υποχρεωτική.",
    }),
  },
  {
    id: "remove",
    title: "Αφαίρεση από τη μέση",
    kind: "remove",
    run: "remove",
    view: (c) => ({
      title: "Αφαίρεση από τη μέση",
      badge: "Πράξη",
      body: [
        `Αφαιρούμε το **${GONE}**, που δεν είναι στην κορυφή. Πρώτα πρέπει να το βρούμε: ο κανόνας δεν βοηθά, οπότε ψάχνουμε τον πίνακα στη σειρά.`,
        `Η θέση του γεμίζει με το τελευταίο, ${MIDDLE[MIDDLE.length - 1]}. Αυτό μπορεί να είναι μικρότερο από τον νέο γονιό του, ή μεγαλύτερο από τα νέα παιδιά του: δοκιμάζουμε και προς τα πάνω και προς τα κάτω.`,
      ],
      what: `Πάτα **Εκτέλεση**: εδώ το ${MIDDLE[MIDDLE.length - 1]} πρέπει να **ανέβει**, κάτι που στη ρίζα δεν μπορεί να συμβεί ποτέ.`,
      why: "Το τελευταίο στοιχείο προέρχεται από άλλο κλάδο. Δεν έχει καμία σχέση με τον γονιό της νέας του θέσης.",
      observe: `${c.counters.compares} συγκρίσεις, οι ${c.micro.filter((t) => t.line === "rm-scan").length} για να βρεθεί το ${GONE}. Το \`PriorityQueue.remove(x)\` της Java κάνει ακριβώς αυτό: O(n) για την αναζήτηση, O(log n) για τη διόρθωση.`,
    }),
  },
  {
    id: "max",
    title: "Ανάποδα: max-heap",
    kind: "max",
    run: "max",
    view: (c) => ({
      title: "Ανάποδα: max-heap",
      badge: "Παραλλαγή",
      body: [
        "Στο **max-heap** κάθε γονιός είναι **μεγαλύτερος ή ίσος** από τα παιδιά του, άρα στην κορυφή είναι το μεγαλύτερο.",
        `Μπαίνει το ${MAX_ADDED}. Ίδια βήματα, με την ανάποδη σύγκριση: ανεβαίνει όσο είναι **μεγαλύτερο** από τον γονιό του. Η ρίζα μένει ${c.idle.items[0].value}.`,
      ],
      what: "Πάτα **Εκτέλεση**: το 10 περνά το 8 και σταματά κάτω από το 12.",
      why: "Ο κώδικας δεν αλλάζει: αλλάζει μόνο ο comparator. Στη Java, `new PriorityQueue<>(Comparator.reverseOrder())`.",
      observe:
        "Ο heap μπορεί να ταξινομεί οτιδήποτε έχει σειρά: ημερομηνίες, προτεραιότητες, αποστάσεις. Αρκεί μια σύγκριση που να λέει ποιο πρέπει να βγει πρώτο.",
    }),
  },
  {
    id: "order",
    title: "Η σειρά άφιξης δεν χαλάει το σχήμα",
    kind: "order",
    run: "order",
    view: (c) => ({
      title: "Η σειρά άφιξης δεν χαλάει το σχήμα",
      badge: "Σχήμα",
      body: [
        `Οι τιμές ${FALLING.join(", ")} μπαίνουν με φθίνουσα σειρά. Στο binary search tree θα έφτιαχναν μια αλυσίδα.`,
        `Εδώ κάθε νέα τιμή είναι η μικρότερη, άρα ανεβαίνει ως τη ρίζα. Το σχήμα όμως είναι πάντα το ίδιο πλήρες δέντρο, με ${levelsFor(FALLING.length)} επίπεδα.`,
      ],
      what: "Πάτα **Εκτέλεση**: κάθε τιμή μπαίνει στο τέλος και ανεβαίνει όλο τον δρόμο.",
      why: "Το σχήμα το αποφασίζει μόνο το **πλήθος** των στοιχείων, όχι οι τιμές τους. Οι τιμές αλλάζουν μόνο θέσεις μέσα στο σχήμα.",
      observe: `Συνολικά ${c.counters.swaps} ανταλλαγές για ${FALLING.length} εισαγωγές, όσο το άθροισμα των βαθών. Ο heap δεν θέλει ποτέ εξισορρόπηση.`,
    }),
  },
  {
    id: "cost",
    title: "Γρήγορο και στις δύο πράξεις",
    kind: "cost",
    run: "extract",
    line: "dn-pick",
    view: () => ({
      title: "Γρήγορο και στις δύο πράξεις",
      badge: "Σύνοψη",
      body: [
        `Εκατό πράξεις, εναλλάξ εισαγωγή και αφαίρεση του μικρότερου, σε ${thousands(BIG.n)} στοιχεία. Κατά μέσο όρο ανά πράξη, ο αταξινόμητος πίνακας κάνει **${BIG.unsorted}** βήματα, ο ταξινομημένος **${BIG.sorted}**, και ο heap **${BIG.heap}**.`,
        "Κοίτα το μικρότερο: O(1). Εισαγωγή και αφαίρεση: O(log n). Αναζήτηση τυχαίας τιμής: O(n).",
      ],
      what: "Μία στήλη για κάθε εκατό στοιχεία: η στήλη 30 είναι τα 3.000. Πίσω ο αταξινόμητος, στη μέση ο ταξινομημένος, μπροστά ο heap, στην ίδια κλίμακα.",
      why: "Ο αταξινόμητος πληρώνει στην αφαίρεση, γιατί ψάχνει το μικρότερο. Ο ταξινομημένος πληρώνει στην εισαγωγή, γιατί μετακινεί στοιχεία. Ο heap κρατά **μόνο όση σειρά** χρειάζεται για το πρώτο.",
      observe:
        "Τα βήματα είναι συγκρίσεις και μετακινήσεις, μετρημένες στην πραγματική εκτέλεση. Ο heap είναι η δομή πίσω από την `PriorityQueue` της Java.",
    }),
  },
];

/** Execution context of step `k`. */
export function heapCtx(k: number): HeapCtx {
  const { kind, run, line } = HEAP_STEPS[k];
  const { trace, after: end } = RUNS[run];
  const last = trace[trace.length - 1];
  return {
    kind,
    micro: line ? [] : trace,
    idle: line ? still(heap, "min") : end,
    before: BEFORE[run],
    counters: last.counters ?? {},
    line: line ?? last.line!,
    note: line ? undefined : last.message,
  };
}
/** prefix of a full code label (up-swap → up) */
export const prefixOf = (line: string) => line.split("-")[0];

export function heapSearchText(): { title: string; text: string }[] {
  return HEAP_STEPS.map((s, k) => {
    const v = s.view(heapCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}
