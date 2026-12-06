/**
 * Visual story of "Divide & Conquer". One real merge sort run on n values
 * drives steps 1–5 and 7; step 6 runs a real binary search on the sorted
 * result. Steps 1–3 show the *shape* of the recursion (only the divide events
 * of the same execution); step 4 replays the full execution with merges.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  defaultInput,
  levelShape,
  levelsOf,
  traceBinarySearch,
  traceMergeSort,
  type DCState,
  type NodeStatus,
  type RangeNode,
} from "@/lib/algorithms/divide-and-conquer/mergesort";
import type { Trace } from "@/lib/trace/types";

export type DCKind = "shape" | "merge" | "levels" | "search" | "summary";

export interface DCCtx {
  n: number;
  input: number[];
  sorted: number[];
  tree: RangeNode[];
  levels: number;
  kind: DCKind;
  /** for shape steps: deepest depth shown */
  depth: number;
  idle: DCState;
  micro: Trace<DCState>;
  counters: Record<string, number>;
  writesPerDepth: number[];
  /** binary search */
  target: number;
  found: number;
  probes: number;
}

export interface DCStep {
  id: string;
  title: string;
  kind: DCKind;
  /** shape steps: which depth to reveal ("all" = every level) */
  reveal?: number | "all";
  view(ctx: DCCtx): StepView;
}

export const N_MIN = 2;
export const N_MAX = 16;
export const N_DEFAULT = 8;

const shapeOf = (ctx: DCCtx) => {
  const rows = levelShape(ctx.tree).filter((r) => r.depth <= ctx.depth);
  const bottom = rows[rows.length - 1];
  return { pieces: bottom?.pieces ?? 1, size: bottom?.maxSize ?? ctx.n, levels: rows.length };
};

export const DC_STEPS: DCStep[] = [
  {
    id: "too-big",
    title: "Πολύ μεγάλο για μια φορά",
    kind: "shape",
    reveal: 0,
    view: ({ n, input }) => ({
      title: "Πολύ μεγάλο για μια φορά",
      badge: "Έννοια",
      body: [
        `Κάποια προβλήματα είναι δύσκολα ολόκληρα και εύκολα όταν είναι μικροσκοπικά. Η ταξινόμηση ${n} αριθμών θέλει σκέψη· η ταξινόμηση **ενός** δεν θέλει καμία.`,
        "Το **Divide & Conquer** είναι η συνταγή για να πας από το πρώτο στο δεύτερο: **χώρισε** το πρόβλημα, **λύσε** τα κομμάτια με τον ίδιο τρόπο, **ένωσε** τις απαντήσεις.",
      ],
      what: `Ένας δίσκος με τα ${n} στοιχεία [${input.join(", ")}]. Το ύψος κάθε κύβου είναι ανάλογο της τιμής του. Από κάτω, διακεκομμένο, το σχήμα που θα πάρει η αναδρομή.`,
      why: "Όταν τα κομμάτια είναι ίδιου είδους με το αρχικό πρόβλημα, η ίδια συνάρτηση τα λύνει αναδρομικά.",
      observe: "Οι κύβοι είναι ανακατεμένοι: ταξινομημένοι θα σχημάτιζαν μια ανηφορική σκάλα.",
      callout: {
        title: "Η συνταγή",
        text: "Αν είναι αρκετά μικρό → απάντησε αμέσως (base case). Αλλιώς: **divide**, **conquer**, **combine**.",
      },
    }),
  },
  {
    id: "divide",
    title: "Διαίρεσε",
    kind: "shape",
    reveal: 1,
    view: ({ tree }) => {
      const [l, r] = tree.filter((t) => t.depth === 1);
      return {
        title: "Διαίρεσε",
        badge: "Divide",
        body: [
          `Κόψε το πρόβλημα σε μικρότερα του ίδιου είδους, συνήθως στη μέση: ένα με ${l.hi - l.lo} και ένα με ${r.hi - r.lo} στοιχεία.`,
          "Δεν έχει λυθεί ακόμη τίποτα. Αλλά κάθε μισό μπορεί τώρα να το χειριστεί **η ίδια μέθοδος**: εδώ μπαίνει η αναδρομή.",
        ],
        what: `Δύο δίσκοι, [${l.lo}, ${l.hi}) και [${r.lo}, ${r.hi}), ακριβώς κάτω από τις θέσεις που καλύπτουν. Οι τιμές έχουν την ίδια σειρά με πριν.`,
        why: "Η διαίρεση κοστίζει O(1): υπολογίζουμε μόνο το mid = lo + ⌊(hi − lo)/2⌋. Δεν μετακινείται κανένα στοιχείο.",
        observe: "Για περιττό πλήθος τα μισά διαφέρουν κατά ένα στοιχείο· δοκίμασε n = 7.",
      };
    },
  },
  {
    id: "trivial",
    title: "Μέχρι να γίνει τετριμμένο",
    kind: "shape",
    reveal: "all",
    view: ({ n, levels }) => ({
      title: "Μέχρι να γίνει τετριμμένο",
      badge: "Base case",
      body: [
        "Κάθε μισό χωρίζεται ξανά και ξανά, ώσπου τα κομμάτια να μην μπορούν να μικρύνουν. Ένα κομμάτι **ενός** στοιχείου δεν θέλει δουλειά: είναι ήδη ταξινομημένο. Αυτό είναι το **base case**.",
        `Από ${n} σε 1 χρειάζονται ${levels - 1} κοψίματα, άρα **${levels}** επίπεδα. Γενικά ⌈log₂ n⌉ κοψίματα.`,
      ],
      what: "Όλο το δέντρο της αναδρομής. Πάτα **Εκτέλεση** για να δεις τις κλήσεις με την πραγματική τους σειρά: πρώτα όλος ο αριστερός κλάδος, μετά ο δεξιός.",
      why: "Ο υποδιπλασιασμός φτάνει στο 1 μετά από περίπου log₂ n βήματα, ό,τι είδαμε και στο Big-O.",
      observe:
        "Εδώ βλέπεις μόνο τις διαιρέσεις. Στην πραγματική εκτέλεση οι συγχωνεύσεις παρεμβάλλονται: αυτό είναι το επόμενο βήμα.",
    }),
  },
  {
    id: "combine",
    title: "Συγχώνευσε στην επιστροφή",
    kind: "merge",
    view: ({ sorted, counters }) => ({
      title: "Συγχώνευσε στην επιστροφή",
      badge: "Combine",
      body: [
        "Τώρα οι απαντήσεις ανεβαίνουν. Δύο λυμένα κομμάτια ενώνονται στην απάντηση του κομματιού από πάνω τους, μέχρι την κορυφή. Στο Merge Sort αυτή η ένωση είναι το **merge**.",
        `Αποτέλεσμα: [${sorted.join(", ")}] με **${counters.comparisons}** συγκρίσεις και **${counters.writes}** εγγραφές.`,
      ],
      what: "Πάτα **Εκτέλεση**: στο merge οι δύο «κεφαλές» των μισών (πλαίσια) συγκρίνονται και η μικρότερη γράφεται στην επόμενη θέση. Οι αριθμοί δείχνουν τη σειρά με την οποία τελειώνει κάθε κομμάτι.",
      why: "Αφού και τα δύο μισά είναι ταξινομημένα, το μικρότερο στοιχείο που απομένει είναι πάντα μία από τις δύο κεφαλές.",
      observe:
        "Και τα δύο μισά τελειώνουν πάντα **πριν** από το σύνολο στο οποίο ανήκουν (post-order).",
    }),
  },
  {
    id: "levels",
    title: "Άθροισε ανά επίπεδο",
    kind: "levels",
    view: ({ n, levels, writesPerDepth, tree }) => {
      const shape = levelShape(tree);
      const full = shape.filter((r) => r.elements === n).length;
      const total = writesPerDepth.reduce((a, b) => a + b, 0);
      return {
        title: "Άθροισε ανά επίπεδο",
        badge: "Κόστος",
        body: [
          `Πόση δουλειά είναι αυτή; Κοίτα κάθε επίπεδο: όπως κι αν κοπεί το ${n}, τα μεγέθη ενός επιπέδου αθροίζουν (το πολύ) **${n}**.`,
          `Το merge κοστίζει όσο το μέγεθος του κομματιού, άρα κάθε επίπεδο κοστίζει περίπου n. Με ${levels} επίπεδα (log n + 1) το σύνολο είναι περίπου **n log n**: εδώ ${total} πραγματικές εγγραφές.`,
        ],
        what: `Δίπλα σε κάθε σειρά: κομμάτια × μέγεθος = στοιχεία, και οι εγγραφές που έκαναν οι συγχωνεύσεις εκείνου του βάθους. Πάτα **Εκτέλεση** για να περάσεις επίπεδο-επίπεδο.`,
        why: "Τα φύλλα δεν γράφουν τίποτα (είναι βάσεις). Κάθε εσωτερικό επίπεδο γράφει όσα στοιχεία συγχωνεύει.",
        observe:
          full === levels
            ? "Για n δύναμη του 2 κάθε επίπεδο έχει ακριβώς n στοιχεία."
            : "Για n που δεν είναι δύναμη του 2, κάποια φύλλα σταματούν ένα επίπεδο νωρίτερα: το τελευταίο επίπεδο έχει λιγότερα στοιχεία.",
      };
    },
  },
  {
    id: "one-branch",
    title: "Ή ακολούθησε μόνο ένα κλαδί",
    kind: "search",
    view: ({ n, target, found, probes, levels }) => ({
      title: "Ή ακολούθησε μόνο ένα κλαδί",
      badge: "Παραλλαγή",
      body: [
        "Κάποιες μέθοδοι χωρίζουν το πρόβλημα και μετά χρειάζονται **μόνο ένα** κομμάτι. Η Binary Search κοιτά τη μέση και πετά το άλλο μισό.",
        `Αναζήτηση του **${target}** στα ${n} ταξινομημένα στοιχεία: ${found >= 0 ? `βρέθηκε στη θέση ${found}` : "δεν υπάρχει"}, με **${probes}** συγκρίσεις. Ένας κόμβος ανά επίπεδο: log n συνολικά.`,
      ],
      what: "Μόνο ο δρόμος που ακολουθείται μένει συμπαγής· τα μισά που πετιούνται σβήνουν. Το πορτοκαλί chip δείχνει το στοιχείο της μέσης που συγκρίνεται.",
      why: `Κομμάτια ανά επίπεδο × δουλειά ανά κομμάτι: 1 × O(1) σε ${levels} επίπεδα = O(log n).`,
      observe: "Άλλαξε τον στόχο από την μπάρα, και δοκίμασε και τιμή που δεν υπάρχει.",
    }),
  },
  {
    id: "when",
    title: "Πότε ταιριάζει",
    kind: "summary",
    view: () => ({
      title: "Πότε ταιριάζει",
      badge: "Σύνοψη",
      body: [
        "Δουλεύει όταν τα κομμάτια είναι **ανεξάρτητα**: η λύση του ενός δεν λέει τίποτα για το άλλο. Merge Sort, Quick Sort, Binary Search και Quickselect είναι όλοι αυτή η συνταγή.",
        "Όταν το ίδιο μικρό κομμάτι εμφανίζεται ξανά και ξανά μέσα σε διαφορετικά μεγάλα (όπως στη fib του προηγούμενου μαθήματος), η επανάλυσή του είναι σπατάλη: τότε περνάμε σε **Dynamic Programming**.",
      ],
      what: "Τα δύο μισά κάτω από τη ρίζα έχουν διαφορετική απόχρωση: κανένα κομμάτι του ενός δεν εμφανίζεται στο άλλο.",
      why: "Το κόστος κάθε τέτοιου αλγορίθμου βγαίνει με την ίδια ερώτηση: πόσα κομμάτια ανά επίπεδο, πόση δουλειά ανά κομμάτι.",
      observe:
        "Στη σύγκριση δεξιά: και τα δύο μισά + γραμμικό merge = n log n· ένα μισό + O(1) = log n· ένα μέρος + γραμμικό partition ≈ n.",
      callout: {
        title: "Οι τέσσερις στρατηγικές",
        text: "Divide & Conquer, Greedy, Backtracking, Dynamic Programming: οι περισσότεροι αλγόριθμοι αυτού του μαθήματος είναι μία από αυτές.",
      },
    }),
  },
];

/** A view of the tree where depths < d are split, depth d is open/base, deeper hidden. */
function shapeState(tree: RangeNode[], input: number[], d: number): DCState {
  const nodes: DCState["nodes"] = {};
  for (const t of tree) {
    const status: NodeStatus =
      t.depth > d ? "hidden" : t.hi - t.lo === 1 ? "base" : t.depth < d ? "split" : "open";
    nodes[t.id] = { status, values: input.slice(t.lo, t.hi) };
  }
  return { nodes };
}

export function defaultTargetIndex(n: number): number {
  return Math.min(n - 1, Math.floor(n * 0.7));
}

/** Execution context of step `k` for input size `n` and search target choice `t` (index into sorted, or n = missing). */
export function dcCtx(k: number, n = N_DEFAULT, t?: number): DCCtx {
  const step = DC_STEPS[k];
  const input = defaultInput(n);
  const ms = traceMergeSort(input);
  const tree = ms.tree;
  const levels = levelsOf(tree);
  const final = ms.trace[ms.trace.length - 1].state;
  const sorted = final.nodes[0].values;
  const ti = t ?? defaultTargetIndex(n);
  const target = ti >= n ? sorted[n - 1] + 5 : sorted[ti];
  const base = {
    n,
    input,
    sorted,
    tree,
    levels,
    kind: step.kind,
    writesPerDepth: ms.writesPerDepth,
    target,
    found: -1,
    probes: 0,
  };
  const endCounters = ms.trace[ms.trace.length - 1].counters ?? {};

  if (step.kind === "shape") {
    const depth = step.reveal === "all" ? levels - 1 : Math.min(levels - 1, step.reveal ?? 0);
    const idle = shapeState(tree, input, depth);
    const micro = step.reveal === "all" ? ms.divide : [];
    return {
      ...base,
      depth,
      idle,
      micro,
      counters: {
        calls: micro.length ? (ms.divide[ms.divide.length - 1].counters?.calls ?? 0) : depth + 1,
      },
    };
  }
  if (step.kind === "search") {
    const bs = traceBinarySearch(sorted, target);
    const last = bs.trace[bs.trace.length - 1];
    return {
      ...base,
      depth: levels - 1,
      idle: last.state,
      micro: bs.trace,
      counters: last.counters ?? {},
      found: bs.found,
      probes: last.counters?.comparisons ?? 0,
    };
  }
  if (step.kind === "levels") {
    // one micro-step per depth (spotlight), all on the finished tree
    const micro = Array.from({ length: levels }, (_, d) => ({
      state: final,
      line: "merge",
      message: `Βάθος ${d}: οι συγχωνεύσεις εδώ έγραψαν ${ms.writesPerDepth[d]} στοιχεία.`,
      counters: { depth: d },
    }));
    const calm = { ...final, active: undefined };
    return {
      ...base,
      depth: levels - 1,
      idle: calm,
      micro: micro.map((m) => ({ ...m, state: calm })),
      counters: endCounters,
    };
  }
  if (step.kind === "summary")
    return {
      ...base,
      depth: levels - 1,
      idle: { ...final, active: undefined },
      micro: [],
      counters: endCounters,
    };
  return { ...base, depth: levels - 1, idle: final, micro: ms.trace, counters: endCounters };
}

export function dcSearchText(): { title: string; text: string }[] {
  return DC_STEPS.map((s, k) => {
    const v = s.view(dcCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}

export { shapeOf };
export const CODE_PREFIX: Record<DCKind, string> = {
  shape: "ms",
  merge: "ms",
  levels: "ms",
  search: "bs",
  summary: "ms",
};
