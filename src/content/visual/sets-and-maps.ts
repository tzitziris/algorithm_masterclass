/**
 * Visual story of "Sets & Maps": visits from a few countries pass by. The same
 * row of visits is stripped of its repeats with a set and counted with a map;
 * then a map answers "what is missing?", keeps groups, and finally the hash
 * based kinds are compared with the ones that keep an order.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import { randomKeys } from "@/lib/algorithms/collision-handling/collisions";
import { distribute, spread } from "@/lib/algorithms/hash-tables/table";
import {
  entries,
  meanFloorCost,
  tableOf,
  traceAsk,
  traceCommon,
  traceCount,
  traceFloor,
  traceGroup,
  traceOrders,
  tracePair,
  traceUnique,
  type FloorState,
  type OrderState,
  type SMState,
  type Tier,
} from "@/lib/algorithms/sets-and-maps/keyed";
import type { Trace } from "@/lib/trace/types";

export type SMKind =
  | "ask"
  | "unique"
  | "common"
  | "get"
  | "update"
  | "count"
  | "pair"
  | "group"
  | "order"
  | "floor"
  | "recap";

export const VISITS = ["GR", "FR", "GR", "CY", "DE", "GR", "FR", "CY"];
export const SECOND_DAY = ["FR", "SE", "DE", "GR", "RO"];
export const NUMS = [5, 12, 3, 14, 9];
export const TARGET = 19;
export const WORDS = ["eat", "now", "tea", "act", "own", "ate", "cat"];
export const ARRIVALS = ["GR", "FR", "CY", "DE", "SE"];
export const TIERS: Tier[] = [
  { from: 1, off: 0 },
  { from: 10, off: 5 },
  { from: 25, off: 8 },
  { from: 50, off: 12 },
  { from: 100, off: 15 },
  { from: 250, off: 20 },
  { from: 500, off: 25 },
];
export const QUANTITY = 70;

const unique = traceUnique(VISITS);
const count = traceCount(VISITS);
/** frames of the visit that is served in step "update" */
export const UPDATE_AT = 5;
const served = (n: number) => count.trace.filter((t) => t.state.at === n);
const halfway = served(UPDATE_AT - 1).at(-1)!.state.table;

export const RUNS = {
  ask: traceAsk(tableOf(["GR", "FR", "CY"]), ["FR", "SE"]),
  unique,
  common: traceCommon(unique.after.out, SECOND_DAY),
  get: traceAsk(halfway, ["GR", "SE"], "count"),
  count,
  pair: tracePair(NUMS, TARGET),
  group: traceGroup(WORDS),
};
export const ORDERS = traceOrders(ARRIVALS);
export const FLOOR = traceFloor(
  TIERS.map((t) => t.from),
  QUANTITY,
);

/** comparisons to find a stored key among N, really counted */
export const N = 1000;
export const COSTS = {
  list: (N + 1) / 2,
  hash: spread(distribute(randomKeys(N, 31), "poly", 2048)).mean,
  sorted: meanFloorCost(N),
};
export const num = (x: number, d = 1) => x.toLocaleString("el-GR", { maximumFractionDigits: d });

/** what the stage plays: one of three scenes, each with its own recording */
export type Play =
  | { scene: "table"; micro: Trace<SMState>; fit: SMState }
  | { scene: "order"; micro: Trace<OrderState> }
  | { scene: "tier"; micro: Trace<FloorState> };

export interface SMCtx {
  play: Play;
  /** the recording can be replayed (the recap only shows its end) */
  replay: boolean;
  counters: Record<string, number>;
  line: string;
  note?: string;
}
export interface SMStep {
  id: string;
  title: string;
  kind: SMKind;
  play: Play;
  view(ctx: SMCtx): StepView;
}

const tablePlay = (run: keyof typeof RUNS, micro = RUNS[run].trace): Play => ({
  scene: "table",
  micro,
  fit: RUNS[run].after,
});
const last = <S>(t: Trace<S>) => t[t.length - 1];
const uniq = last(unique.trace).counters!;
const pairLooks = last(RUNS.pair.trace).counters!.look;

export const SM_STEPS: SMStep[] = [
  {
    id: "ask",
    title: "Ένα set: υπάρχει ή όχι;",
    kind: "ask",
    play: tablePlay("ask"),
    view: () => ({
      title: "Ένα set: υπάρχει ή όχι;",
      badge: "Set",
      body: [
        "Σπάνια γράφεις δικό σου hash table. Χρησιμοποιείς δύο δομές που φτιάχνονται από αυτόν. Η πρώτη είναι το **set**: μια συλλογή από κλειδιά, και τίποτε άλλο.",
        "Απαντά σε μία ερώτηση, γρήγορα: «υπάρχει αυτό εδώ μέσα;». Για το «FR» ναι, για το «SE» όχι.",
      ],
      what: "Πάτα **Εκτέλεση**: κάθε ερώτηση φεύγει από την είσοδο και στέκεται πάνω από τον έναν κάδο όπου μπορεί να βρίσκεται η απάντηση.",
      why: "Είναι η αναζήτηση του hash table, χωρίς τιμή. Κοιτάμε έναν κάδο, όσα κλειδιά κι αν έχει το set: O(1) κατά μέσο όρο.",
      observe:
        "Ένα set δεν έχει θέσεις. Δεν υπάρχει «το δεύτερο στοιχείο», μόνο «είναι μέσα» ή «δεν είναι».",
    }),
  },
  {
    id: "unique",
    title: "Χωρίς διπλότυπα",
    kind: "unique",
    play: tablePlay("unique"),
    view: () => ({
      title: "Χωρίς διπλότυπα",
      badge: "Set",
      body: [
        `Μπροστά περνούν ${VISITS.length} επισκέψεις σε ένα site, με τη χώρα τους. Κάθε χώρα μπαίνει στο set **μία φορά**, όσες φορές κι αν εμφανιστεί.`,
        `Στο τέλος μένουν ${unique.after.out.length}: ${unique.after.out.join(", ")}.`,
      ],
      what: "Πάτα **Εκτέλεση**: η νέα χώρα προσγειώνεται στον κάδο της. Η γνωστή βρίσκει τον εαυτό της εκεί και επιστρέφει χωρίς να αλλάξει τίποτα.",
      why: "Το διπλότυπο έχει το ίδιο hash, άρα πάει πάντα στον κάδο όπου βρίσκεται ήδη το πρώτο. Δεν χρειάζεται να το συγκρίνουμε με τα υπόλοιπα.",
      observe: `Ανοίξαμε ${uniq.look} κάδους. Με μια απλή λίστα θα κάναμε ${uniq.list} συγκρίσεις, και η διαφορά μεγαλώνει μαζί με τις χώρες.`,
    }),
  },
  {
    id: "common",
    title: "Τι κοινό έχουν;",
    kind: "common",
    play: tablePlay("common"),
    view: () => ({
      title: "Τι κοινό έχουν;",
      badge: "Τομή",
      body: [
        "Ποιες χώρες ήρθαν και τις δύο μέρες; Το set κρατά τις χώρες της πρώτης. Περνάμε τις χώρες της δεύτερης μία μία, και ρωτάμε αν υπάρχουν.",
        `Κοινές: **${RUNS.common.after.out.join(", ")}**.`,
      ],
      what: "Πάτα **Εκτέλεση**: πράσινες γίνονται όσες βρέθηκαν στο set. Οι «SE» και «RO» δεν βρέθηκαν.",
      why: "Με δύο λίστες θα συγκρίναμε κάθε στοιχείο με κάθε άλλο: n · m. Με ένα set αρκεί ένα πέρασμα από κάθε συλλογή: n + m.",
      observe:
        "Με την ίδια ερώτηση βγαίνουν και τα υπόλοιπα: όσες **δεν** βρέθηκαν είναι η διαφορά, και αν τις προσθέσεις στο set έχεις την ένωση.",
    }),
  },
  {
    id: "get",
    title: "Ένα map: κλειδί και τιμή",
    kind: "get",
    play: tablePlay("get"),
    view: () => ({
      title: "Ένα map: κλειδί και τιμή",
      badge: "Map",
      body: [
        "Η δεύτερη δομή είναι το **map** (ή λεξικό). Ο ίδιος πίνακας, αλλά πάνω σε κάθε κλειδί στέκεται μια **τιμή**. Εδώ, πόσες επισκέψεις είδαμε ως τώρα.",
        "Το κλειδί αποφασίζει τον κάδο. Η τιμή απλώς το ακολουθεί: δεν παίζει ρόλο στο hash, και δεν μπορείς να ψάξεις γρήγορα με αυτήν.",
      ],
      what: "Πάτα **Εκτέλεση**: το «GR» βρίσκεται και δίνει την τιμή του. Το «SE» δεν υπάρχει, και η απάντηση είναι null.",
      why: "«Δεν υπάρχει» και «υπάρχει με τιμή 0» είναι διαφορετικά πράγματα. Στη Java, ένα `int v = map.get(key)` με κλειδί που λείπει πετά NullPointerException.",
      observe:
        "Ένα set είναι ένα map που αγνοεί τις τιμές. Έτσι ακριβώς είναι φτιαγμένο το `HashSet` της Java.",
    }),
  },
  {
    id: "update",
    title: "Αλλάζει μόνο η τιμή",
    kind: "update",
    play: tablePlay("count", served(UPDATE_AT)),
    view: () => ({
      title: "Αλλάζει μόνο η τιμή",
      badge: "Map",
      body: [
        "Έρχεται άλλη μία επίσκεψη από «GR». Βρίσκουμε το κλειδί, διαβάζουμε 2, γράφουμε 3.",
        "Το κλειδί έμεινε στον ίδιο κάδο, γιατί το hash του δεν άλλαξε. Ένα `put` σε κλειδί που υπάρχει **αντικαθιστά** την τιμή, δεν προσθέτει δεύτερη.",
      ],
      what: "Πάτα **Εκτέλεση**: η επίσκεψη φτάνει πάνω από το «GR» και η βιολετί τιμή ψηλώνει κατά ένα.",
      why: "Στο set η δεύτερη εμφάνιση δεν είχε τίποτα να κάνει. Στο map είναι η στιγμή που ενημερώνεται η τιμή.",
      observe:
        "Το μπροστινό «GR» δεν μπήκε στον πίνακα. Χρησίμευσε μόνο για να βρεθεί το κλειδί που υπήρχε.",
    }),
  },
  {
    id: "count",
    title: "Μέτρησε οτιδήποτε",
    kind: "count",
    play: tablePlay("count"),
    view: (c) => ({
      title: "Μέτρησε οτιδήποτε",
      badge: "Μοτίβο",
      body: [
        "Όλες οι επισκέψεις από την αρχή. Δύο περιπτώσεις καλύπτουν τα πάντα: **νέο** κλειδί, γράψε 1. **Γνωστό** κλειδί, πρόσθεσε 1.",
        `Αποτέλεσμα: ${entries(count.after.table)
          .map((e) => `${e.key} ${e.value}`)
          .join(", ")}. Ένα πέρασμα, ${c.counters.look} αναζητήσεις.`,
      ],
      what: "Πάτα **Εκτέλεση**: το ύψος κάθε βιολετί τιμής είναι πόσες φορές είδαμε το κλειδί.",
      why: "Έτσι μετριούνται λέξεις σε κείμενο, ψήφοι, σφάλματα ανά κωδικό σε ένα log. Το ξέρεις και από τη SQL: `GROUP BY` με `COUNT`.",
      observe:
        "Το άθροισμα των τιμών είναι πάντα όσα πέρασαν από την είσοδο. Χρήσιμος έλεγχος σε ένα test.",
    }),
  },
  {
    id: "pair",
    title: "Το ταίρι που λείπει",
    kind: "pair",
    play: tablePlay("pair"),
    view: () => ({
      title: "Το ταίρι που λείπει",
      badge: "Two Sum",
      body: [
        `Ποιοι δύο αριθμοί δίνουν άθροισμα ${TARGET}; Σε κάθε x ξέρουμε ακριβώς ποιος λείπει: ο ${TARGET} − x. Ρωτάμε το map αν τον έχουμε ήδη δει, και **πού**.`,
        `Στο 14 λείπει το 5. Το έχουμε δει, στη θέση 0: βρέθηκε, με ${pairLooks} αναζητήσεις.`,
      ],
      what: "Πάτα **Εκτέλεση**: κάθε αριθμός ψάχνει πρώτα τον κάδο του **συμπληρώματος**. Αν δεν το βρει, μπαίνει ο ίδιος στο map, με τιμή τη θέση του.",
      why: "Αντί να δοκιμάσουμε όλα τα ζευγάρια, O(n²), θυμόμαστε όσα είδαμε και κάνουμε μία ερώτηση για κάθε αριθμό, O(n).",
      observe:
        "Πρώτα ψάχνουμε και μετά αποθηκεύουμε. Με την αντίστροφη σειρά, για στόχο 10 το 5 θα έβρισκε ταίρι τον εαυτό του.",
    }),
  },
  {
    id: "group",
    title: "Ομάδες με κοινό κλειδί",
    kind: "group",
    play: tablePlay("group"),
    view: () => ({
      title: "Ομάδες με κοινό κλειδί",
      badge: "Grouping",
      body: [
        "Η τιμή μπορεί να είναι και ολόκληρη λίστα. Εδώ μαζεύουμε αναγραμματισμούς: λέξεις με τα ίδια γράμματα.",
        "Το κλειδί το **φτιάχνουμε** εμείς: τα γράμματα της λέξης στη σειρά. Οι «eat», «tea» και «ate» δίνουν όλες «aet», άρα συναντιούνται στον ίδιο κάδο.",
      ],
      what: "Πάτα **Εκτέλεση**: κάθε λέξη μετατρέπεται στο κλειδί της και στοιβάζεται πάνω στην ομάδα της.",
      why: "Όλη η τέχνη είναι στην επιλογή του κλειδιού: πρέπει να είναι ίδιο για όσα ανήκουν μαζί, και διαφορετικό για όλα τα άλλα.",
      observe:
        "Με άλλο κλειδί αλλάζει η ομαδοποίηση, όχι ο κώδικας: παραγγελίες ανά πελάτη, υπάλληλοι ανά τμήμα, αρχεία ανά κατάληξη.",
    }),
  },
  {
    id: "order",
    title: "Με ποια σειρά βγαίνουν;",
    kind: "order",
    play: { scene: "order", micro: ORDERS.trace },
    view: () => ({
      title: "Με ποια σειρά βγαίνουν;",
      badge: "Σειρά",
      body: [
        `Οι ίδιες πέντε χώρες, με σειρά άφιξης ${ARRIVALS.join(", ")}, σε τρία είδη set. Το **HashSet** τις έχει όπου τις έστειλε το hash. Το **LinkedHashSet** θυμάται τη σειρά άφιξης. Το **TreeSet** τις κρατά ταξινομημένες.`,
        "Τα αντίστοιχα map είναι τα `HashMap`, `LinkedHashMap` και `TreeMap`.",
      ],
      what: "Πάτα **Εκτέλεση**: κάθε χώρα μπαίνει και στα τρία. Στο TreeSet, όσες είναι μεγαλύτερες κάνουν στην άκρη.",
      why: "Η σειρά κοστίζει. Το LinkedHashSet κρατά δύο επιπλέον συνδέσμους ανά κλειδί. Το TreeSet κάνει O(log n) συγκρίσεις σε κάθε πράξη, αντί για O(1).",
      observe:
        "Η σειρά του HashSet μοιάζει τυχαία, αλλά είναι η σειρά των κάδων. Αλλάζει όταν μεγαλώσει ο πίνακας, γι' αυτό μη βασιστείς ποτέ σε αυτήν.",
    }),
  },
  {
    id: "floor",
    title: "Το πιο κοντινό κλειδί",
    kind: "floor",
    play: { scene: "tier", micro: FLOOR.trace },
    view: (c) => ({
      title: "Το πιο κοντινό κλειδί",
      badge: "TreeMap",
      body: [
        `Εκπτώσεις ανά ποσότητα: από 50 τεμάχια 12%, από 100 τεμάχια 15%. Ο πελάτης παίρνει **${QUANTITY}**. Ένα HashMap θα απαντούσε null, γιατί κλειδί ${QUANTITY} δεν υπάρχει.`,
        `Με ταξινομημένα κλειδιά ρωτάμε αλλιώς: ποιο είναι το **μεγαλύτερο κλειδί που δεν ξεπερνά** το ${QUANTITY}; Το 50, με ${c.counters.cmp} συγκρίσεις.`,
      ],
      what: "Πάτα **Εκτέλεση**: κάθε σύγκριση με το μεσαίο σκαλί βγάζει εκτός τα μισά υποψήφια.",
      why: "Αν το 50 χωρά, χωρούν και όλα τα μικρότερα. Αυτό το συμπέρασμα ισχύει μόνο επειδή υπάρχει σειρά. Το hash τη διαλύει.",
      observe:
        "Το `TreeMap` δεν έχει από κάτω πίνακα αλλά ένα δέντρο, που θα δούμε στην επόμενη ενότητα. Η ιδέα «πέτα τα μισά» είναι η ίδια.",
      callout: {
        title: "Οι μέθοδοι",
        text: "floorEntry, ceilingEntry, firstEntry, lastEntry, headMap, tailMap, subMap. Καμία τους δεν υπάρχει στο HashMap.",
      },
    }),
  },
  {
    id: "recap",
    title: "Ποιο να διαλέξω;",
    kind: "recap",
    play: { scene: "order", micro: ORDERS.trace },
    view: () => ({
      title: "Ποιο να διαλέξω;",
      badge: "Σύνοψη",
      body: [
        "«Το έχω ξαναδεί;» θέλει **set**. «Τι αντιστοιχεί σε αυτό;» θέλει **map**.",
        "Ξεκίνα από την εκδοχή με hash. Πήγαινε σε Linked αν η σειρά άφιξης φαίνεται στο αποτέλεσμα, και σε Tree αν χρειάζεσαι ταξινόμηση, διαστήματα ή το πιο κοντινό κλειδί.",
      ],
      what: `Στο πάνελ, πόσες συγκρίσεις θέλει κάθε δομή για να βρει ένα κλειδί ανάμεσα σε ${num(N)}, μετρημένες.`,
      why: "Το hash χρειάζεται μόνο ισότητα. Το δέντρο χρειάζεται και διάταξη, και σε αντάλλαγμα απαντά ερωτήσεις που το hash δεν μπορεί.",
      observe:
        "Αν θέλεις σειρά μόνο μία φορά στο τέλος, κράτα HashMap και ταξινόμησε τα κλειδιά τότε. Δεν χρειάζεται να πληρώνεις τη σειρά σε κάθε πράξη.",
    }),
  },
];

/** Execution context of step `k`. */
export function smCtx(k: number): SMCtx {
  const { play, kind } = SM_STEPS[k];
  const end = last(play.micro as Trace<unknown>);
  const replay = kind !== "recap";
  return {
    play,
    replay,
    counters: end.counters ?? {},
    line: end.line!,
    note: replay ? end.message : undefined,
  };
}

/** prefix of a full code label (ct-more → ct) */
export const prefixOf = (line: string) => line.split("-")[0];

export function smSearchText(): { title: string; text: string }[] {
  return SM_STEPS.map((s, k) => {
    const v = s.view(smCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}
