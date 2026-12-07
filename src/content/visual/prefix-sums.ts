/**
 * Visual story of "Prefix Sums" on [3, 1, 4, 1, 5, 9]: the naive sum of one
 * stretch, the one-pass build of the running totals, range questions answered
 * by one subtraction (any [i, j], with the sentinel 0 for i = 0), the cost of
 * an update, and counting stretches with sum k through earlier totals.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  prefixTotals,
  rangeSum,
  traceBuild,
  traceCountK,
  traceNaiveSum,
  traceQuery,
  traceUpdate,
  type PrefixState,
} from "@/lib/algorithms/prefix-sums/prefix";
import type { Trace } from "@/lib/trace/types";

export type PSKind = "naive" | "build" | "query" | "any" | "start" | "update" | "count";

export const ROW = [3, 1, 4, 1, 5, 9] as const;
export const TOTALS = prefixTotals(ROW);
export const FIRST: [number, number] = [1, 4];
export const ANY: [number, number] = [3, 5];
export const START_Q: [number, number] = [0, 3];
export const UPDATE = { at: 2, to: 6 } as const;
export const K_DEFAULT = 5;
export const K_MAX = TOTALS[TOTALS.length - 1];

export interface PSCtx {
  kind: PSKind;
  range: [number, number];
  k: number;
  idle: PrefixState;
  micro: Trace<PrefixState>;
  counters: Record<string, number>;
  note?: string;
  answer: number;
  /** count step */
  count?: number;
}

export interface PSStep {
  id: string;
  title: string;
  kind: PSKind;
  view(ctx: PSCtx): StepView;
}

const len = ([i, j]: [number, number]) => j - i + 1;

export const PS_STEPS: PSStep[] = [
  {
    id: "stretch",
    title: "Το άθροισμα ενός κομματιού",
    kind: "naive",
    view: ({ answer }) => ({
      title: "Το άθροισμα ενός κομματιού",
      badge: "Πρόβλημα",
      body: [
        `Πόσο κάνουν τα κελιά ${FIRST[0]} έως ${FIRST[1]}; Πρόσθεσέ τα ένα-ένα: ${ROW.slice(FIRST[0], FIRST[1] + 1).join(" + ")} = **${answer}**.`,
        "Μία φορά, εντάξει. Αν όμως σε ρωτήσουν για εκατό διαφορετικά κομμάτια, θα προσθέτεις τους ίδιους αριθμούς ξανά και ξανά.",
      ],
      what: "Πάτα **Εκτέλεση**: κάθε κελί του κομματιού προστίθεται χωριστά. Πίσω από τις τιμές βρίσκεται η (ακόμη άδεια) σειρά των συνολικών αθροισμάτων.",
      why: "Χωρίς προετοιμασία, κάθε ερώτηση πρέπει να αγγίξει όλα τα στοιχεία του κομματιού.",
      observe: `${len(FIRST)} κελιά, ${len(FIRST)} προσθέσεις. Ένα κομμάτι 1.000 κελιών θα ήθελε 1.000.`,
      callout: {
        title: "Κόστος",
        text: "O(n) για κάθε ερώτηση: όσο πιο μακρύ το κομμάτι, τόσο περισσότερα να προστεθούν.",
      },
    }),
  },
  {
    id: "running",
    title: "Κράτα ένα τρέχον σύνολο",
    kind: "build",
    view: () => ({
      title: "Κράτα ένα τρέχον σύνολο",
      badge: "Χτίσιμο",
      body: [
        "Κάνε τις προσθέσεις **μία φορά**, από πριν. Περπάτα τη σειρά κρατώντας ένα τρέχον σύνολο και γράψε το πίσω από κάθε τιμή.",
        `Κάθε σύνολο είναι το προηγούμενο συν την τιμή μπροστά του: ${TOTALS[0]}, μετά ${TOTALS[0]} + ${ROW[1]} = ${TOTALS[1]}, μετά ${TOTALS[1]} + ${ROW[2]} = ${TOTALS[2]}, και ούτω καθεξής.`,
      ],
      what: "Πάτα **Εκτέλεση**: κάθε στήλη της πίσω σειράς υψώνεται όσο η προηγούμενη συν την τιμή μπροστά της. Σχηματίζεται μια ανηφορική σκάλα. Η στήλη «0» αριστερά είναι το «τίποτα» πριν από την αρχή.",
      why: "Ένα πέρασμα, n προσθέσεις: O(n) μία φορά για πάντα.",
      observe:
        "Με θετικές τιμές η σκάλα μόνο ανεβαίνει· το ύψος της είναι το άθροισμα όλων ως εκεί.",
      callout: { title: "Διάβασέ το ως", text: "total[k] = «όλα από την αρχή ως και το κελί k»." },
    }),
  },
  {
    id: "subtract",
    title: "Μία αφαίρεση",
    kind: "query",
    view: ({ range: [i, j], answer }) => ({
      title: "Μία αφαίρεση",
      badge: "Ερώτηση",
      body: [
        `Ξανά η ερώτηση: κελιά ${i} έως ${j}. Όλα ως το κελί ${j} κάνουν **${TOTALS[j]}**. Όλα πριν από το κελί ${i} κάνουν **${TOTALS[i - 1]}**.`,
        `Αφαίρεσε το ένα από το άλλο και ό,τι μένει είναι ακριβώς το κομμάτι: ${TOTALS[j]} − ${TOTALS[i - 1]} = **${answer}**.`,
      ],
      what: `Η πράσινη φέτα είναι το κομμάτι της στήλης ${j} πάνω από τη διακεκομμένη στάθμη της στήλης ${i - 1}: η διαφορά ύψους τους.`,
      why: "Το total[j] περιέχει τα πάντα ως το j· το total[i − 1] περιέχει το «περιττό» πρόθεμα πριν το i. Η αφαίρεση το βγάζει.",
      observe: "Οι τιμές δεν αγγίχτηκαν καθόλου: δύο σύνολα το έκαναν.",
    }),
  },
  {
    id: "any",
    title: "Οποιοδήποτε κομμάτι",
    kind: "any",
    view: ({ range: [i, j], answer }) => ({
      title: "Οποιοδήποτε κομμάτι",
      badge: "Ερώτηση",
      body: [
        i === 0
          ? `Κελιά 0 έως ${j}: ξεκινά από την αρχή, οπότε αφαιρείται το 0. Απάντηση: **${answer}**.`
          : `Κελιά ${i} έως ${j}: το σύνολο ως το ${j} είναι ${TOTALS[j]} και πριν από το ${i} είναι ${TOTALS[i - 1]}.`,
        i === 0
          ? "Μία ανάγνωση, όσο μακρύ κι αν είναι το κομμάτι."
          : `${TOTALS[j]} − ${TOTALS[i - 1]} = **${answer}**, όσο μακρύ κι αν είναι το κομμάτι (εδώ ${len([i, j])} ${len([i, j]) === 1 ? "κελί" : "κελιά"}).`,
      ],
      what: "Άλλαξε το i και το j από την μπάρα: η φέτα αλλάζει, αλλά η δουλειά είναι πάντα μία αφαίρεση.",
      why: "Η απάντηση δεν εξαρτάται από το μήκος του κομματιού, μόνο από δύο θέσεις της σειράς των συνόλων.",
      observe: "Δοκίμασε i = j: η φέτα είναι ακριβώς η τιμή του κελιού.",
      callout: { title: "Κόστος", text: "O(1) για κάθε ερώτηση, αφού χτιστούν τα σύνολα." },
    }),
  },
  {
    id: "from-start",
    title: "Από την αρχή",
    kind: "start",
    view: ({ range: [, j], answer }) => ({
      title: "Από την αρχή",
      badge: "Ερώτηση",
      body: [
        `Τα κελιά 0 έως ${j} ξεκινούν από την αρχή: πριν από αυτά δεν υπάρχει τίποτα να αφαιρεθεί.`,
        `Με τη στήλη **0** του φρουρού, είναι η ίδια αφαίρεση με όλες τις άλλες: ${TOTALS[j]} − 0 = **${answer}**.`,
      ],
      what: "Η διακεκομμένη στάθμη είναι στο πάτωμα (στήλη 0): όλη η στήλη είναι η απάντηση.",
      why: "Πολλές υλοποιήσεις κρατούν έναν πίνακα n + 1 θέσεων με P[0] = 0, ώστε να μη χρειάζεται το if.",
      observe: "Χωρίς αυτό το 0 θα έψαχνες το total[−1]: ArrayIndexOutOfBoundsException.",
      callout: {
        title: "Προσοχή",
        text: "Ή ειδική περίπτωση για i = 0, ή φρουρός P[0] = 0. Ποτέ total[i − 1] χωρίς έλεγχο.",
      },
    }),
  },
  {
    id: "update",
    title: "Όταν αλλάζει μια τιμή",
    kind: "update",
    view: ({ counters }) => ({
      title: "Όταν αλλάζει μια τιμή",
      badge: "Αντάλλαγμα",
      body: [
        `Αν το a[${UPDATE.at}] γίνει ${UPDATE.to}, **κάθε** σύνολο από το ${UPDATE.at} και μετά είναι λάθος: χρειάστηκαν **${counters.fixes} διορθώσεις**.`,
        "Οι prefix sums κοστίζουν μια δεύτερη σειρά μνήμης και ανταλλάσσουν φθηνές ερωτήσεις με ακριβές αλλαγές: O(1) η ερώτηση, O(n) η ενημέρωση.",
      ],
      what: "Πάτα **Εκτέλεση**: η τιμή αλλάζει (κίτρινη) και μετά κάθε επόμενη στήλη ψηλώνει κατά τη διαφορά (κίτρινες κορυφές).",
      why: "Κάθε total περιέχει όλες τις τιμές πριν από αυτό· μια αλλαγή στην αρχή «διαχέεται» μέχρι το τέλος.",
      observe: "Όσο πιο μπροστά η αλλαγή, τόσο περισσότερες διορθώσεις.",
      callout: {
        title: "Κανόνας",
        text: "Πολλές ερωτήσεις σε δεδομένα που δεν αλλάζουν: prefix sums. Συχνές αλλαγές: Fenwick tree ή segment tree (O(log n) και τα δύο).",
      },
    }),
  },
  {
    id: "count-k",
    title: "Πόσα κομμάτια κάνουν k",
    kind: "count",
    view: ({ k, count }) => ({
      title: "Πόσα κομμάτια κάνουν k",
      badge: "Παραλλαγή",
      body: [
        `Πόσα κομμάτια έχουν άθροισμα ακριβώς **${k}**; Ένα κομμάτι [i, j] κάνει k όταν total[j] − (σύνολο πριν το i) = k, δηλαδή όταν κάποιο **προηγούμενο** σύνολο ισούται με total[j] − ${k}.`,
        `Για κάθε j ψάχνουμε αυτή την τιμή σε έναν χάρτη με τα σύνολα που έχουμε δει: **${count}** ${count === 1 ? "κομμάτι" : "κομμάτια"} με ένα πέρασμα, αντί να δοκιμάσουμε όλα τα ζεύγη.`,
      ],
      what: "Πάτα **Εκτέλεση**. Η διακεκομμένη στάθμη είναι το ζητούμενο total[j] − k· οι στήλες που τη φτάνουν ακριβώς φωτίζονται, και το κομμάτι που ορίζουν γίνεται πράσινο.",
      why: "Ο χάρτης απαντά «πόσα προηγούμενα σύνολα είναι ίσα με x» σε O(1) κατά μέσο όρο: O(n) συνολικά.",
      observe:
        "Άλλαξε το k από την μπάρα. Με αρνητικές τιμές το sliding window αποτυγχάνει, αυτή η μέθοδος όχι.",
      callout: {
        title: "Interview",
        text: "«Subarray sum equals k»: prefix sums + HashMap είναι η αναμενόμενη λύση.",
      },
    }),
  },
];

const RANGES: Partial<Record<PSKind, [number, number]>> = {
  naive: FIRST,
  query: FIRST,
  any: ANY,
  start: START_Q,
};

/** Execution context of step `s`; `range` matters on "any", `k` on "count". */
export function psCtx(s: number, range?: [number, number], k: number = K_DEFAULT): PSCtx {
  const def = PS_STEPS[s];
  const rg: [number, number] = def.kind === "any" && range ? range : (RANGES[def.kind] ?? FIRST);
  const base = { kind: def.kind, range: rg, k, answer: rangeSum(TOTALS, rg[0], rg[1]) };
  let micro: Trace<PrefixState>;
  let count: number | undefined;
  switch (def.kind) {
    case "naive":
      micro = traceNaiveSum(ROW, rg[0], rg[1]);
      break;
    case "build":
      micro = traceBuild(ROW);
      break;
    case "update":
      micro = traceUpdate(ROW, UPDATE.at, UPDATE.to);
      break;
    case "count": {
      const c = traceCountK(ROW, k);
      micro = c.trace;
      count = c.count;
      break;
    }
    default:
      micro = traceQuery(ROW, rg[0], rg[1]);
  }
  const last = micro[micro.length - 1];
  const single = def.kind === "query" || def.kind === "any" || def.kind === "start";
  return {
    ...base,
    idle: last.state,
    micro: single ? [] : micro,
    counters: last.counters ?? {},
    note: last.message,
    count,
  };
}

export function psSearchText(): { title: string; text: string }[] {
  return PS_STEPS.map((s, k) => {
    const v = s.view(psCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}

export const CODE_PREFIX: Record<PSKind, string> = {
  naive: "ps",
  build: "ps",
  query: "ps",
  any: "ps",
  start: "ps",
  update: "pu",
  count: "pk",
};
