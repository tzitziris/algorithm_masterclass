/**
 * Visual story of "Maximum Subarray" on [3, −4, 5, −2, 4, −6, 1]. Steps 2–6
 * are consecutive slices of ONE real Kadane run; step 7 runs it on an
 * all-negative row; step 8 finds the same answer as the biggest rise of the
 * prefix staircase.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  stretchCount,
  traceKadane,
  traceRise,
  type KadaneState,
  type RiseState,
} from "@/lib/algorithms/maximum-subarray/kadane";
import type { Trace } from "@/lib/trace/types";

export type MSKind = "intro" | "kadane" | "negative" | "rise";

export const ROW = [3, -4, 5, -2, 4, -6, 1] as const;
export const NEGATIVE = [-3, -1, -4, -2] as const;

export type MSState = { mode: "kadane"; s: KadaneState } | { mode: "rise"; s: RiseState };

export interface MSCtx {
  kind: MSKind;
  idle: MSState;
  micro: Trace<MSState>;
  counters: Record<string, number>;
  note?: string;
  best: number;
  bestRange: [number, number];
  stretches: number;
}

export interface MSStep {
  id: string;
  title: string;
  kind: MSKind;
  /** for Kadane story steps: cells [from, to] of the run to play */
  cells?: [number, number];
  view(ctx: MSCtx): StepView;
}

const STORY = traceKadane(ROW);
const fmt = (v: number) => (v < 0 ? `−${-v}` : String(v));
const at = (i: number) => STORY.trace[i].state;

export const MS_STEPS: MSStep[] = [
  {
    id: "best-stretch",
    title: "Το καλύτερο κομμάτι",
    kind: "intro",
    view: ({ stretches }) => ({
      title: "Το καλύτερο κομμάτι",
      badge: "Πρόβλημα",
      body: [
        "Κάποιοι από αυτούς τους αριθμούς είναι κέρδη και κάποιοι ζημιές. Ποιο **συνεχόμενο** κομμάτι έχει το μεγαλύτερο άθροισμα;",
        `Υπάρχουν **${stretches}** κομμάτια να δοκιμάσεις (n(n+1)/2). Όμως ένα πέρασμα αρκεί, αν κουβαλάς μαζί σου τους δύο σωστούς αριθμούς.`,
      ],
      what: "Οι αρνητικές τιμές έχουν κόκκινους αριθμούς. Πίσω από τις τιμές θα στηθεί μία στήλη για κάθε κελί: το καλύτερο κομμάτι που τελειώνει εκεί.",
      why: "Το sliding window δεν δουλεύει εδώ: με αρνητικούς, το να μεγαλώσεις ή να μικρύνεις το παράθυρο δεν αλλάζει το άθροισμα μονότονα.",
      observe: "Η απάντηση δεν είναι απλώς «όλοι οι θετικοί»: πρέπει να είναι συνεχόμενοι.",
    }),
  },
  {
    id: "running",
    title: "Κράτα ένα τρέχον άθροισμα",
    kind: "kadane",
    cells: [0, 0],
    view: () => ({
      title: "Κράτα ένα τρέχον άθροισμα",
      badge: "Βήμα",
      body: [
        "Περπάτα τη σειρά προσθέτοντας κάθε αριθμό σε ένα τρέχον κομμάτι (**run**). Δίπλα κράτα το **καλύτερο** που έχεις δει.",
        `Μετά το πρώτο κελί το run είναι ${at(0).run}, και αυτό είναι και το καλύτερο μέχρι τώρα.`,
      ],
      what: "Η πρώτη στήλη πίσω έχει ύψος 3: το καλύτερο κομμάτι που τελειώνει στο κελί 0 είναι το [3].",
      why: "Δύο αριθμοί αρκούν: το run (καλύτερο κομμάτι που τελειώνει εδώ) και το best (καλύτερο οπουδήποτε).",
      observe: "Το best ξεκινά από το a[0], όχι από το 0: θα δούμε γιατί στο βήμα 7.",
    }),
  },
  {
    id: "debt",
    title: "Πέτα ένα κομμάτι με χρέος",
    kind: "kadane",
    cells: [1, 1],
    view: () => ({
      title: "Πέτα ένα κομμάτι με χρέος",
      badge: "Βήμα",
      body: [
        `Προσθέτοντας το −4 το run γίνεται ${at(1).dp[1]}. Ένα κομμάτι που έχει γίνει αρνητικό μπορεί μόνο να **βαρύνει** ό,τι έρθει μετά.`,
        `Οπότε το ξεχνάμε: το επόμενο κελί ξεκινά νέο run από το μηδέν. Το καλύτερο μένει ${at(1).best}.`,
      ],
      what: "Ο κόκκινος λάκκος στη θέση 1 είναι το χρέος που πετάμε. Το −4 είναι κόκκινο· το 3 μένει πράσινο, γιατί είναι ακόμη το καλύτερο. Από εδώ και πέρα κανένα νέο κομμάτι δεν θα περιέχει αυτά τα δύο κελιά.",
      why: "Αν ένα πρόθεμα έχει αρνητικό άθροισμα, οποιοδήποτε κομμάτι που το περιέχει γίνεται καλύτερο αν το κόψεις.",
      observe: "Το best δεν χάνεται: το 3 έχει ήδη καταγραφεί.",
      callout: {
        title: "Όλο το κόλπο",
        text: "Ό,τι αθροίζει κάτω από μηδέν δεν αξίζει να το κουβαλάς παρακάτω.",
      },
    }),
  },
  {
    id: "afresh",
    title: "Ξεκίνα από την αρχή",
    kind: "kadane",
    cells: [2, 2],
    view: () => ({
      title: "Ξεκίνα από την αρχή",
      badge: "Βήμα",
      body: [
        `Το 5 ξεκινά νέο run, και το ${at(2).run} ξεπερνά το παλιό καλύτερο ${at(1).best}.`,
        "Η στήλη της θέσης 2 είναι η πιο ψηλή μέχρι τώρα: νέο καλύτερο.",
      ],
      what: "Το πράσινο περίγραμμα στις τιμές δείχνει το καλύτερο κομμάτι μέχρι τώρα: μόνο το [5].",
      why: "Το run ξεκίνησε από 0 και όχι από −1: χωρίς το πέταμα θα ήταν 4 και δεν θα ξεπερνούσε καν το 5.",
      observe: "Η πράσινη στήλη πίσω είναι πάντα το best.",
    }),
  },
  {
    id: "dip",
    title: "Μια βουτιά μπορεί να αξίζει",
    kind: "kadane",
    cells: [3, 4],
    view: () => ({
      title: "Μια βουτιά μπορεί να αξίζει",
      badge: "Βήμα",
      body: [
        `Το −2 κατεβάζει το run στο ${at(3).run}. Είναι ακόμη θετικό, οπότε **το κρατάμε**. Μετά το 4 το ανεβάζει στο **${at(4).run}**: νέο καλύτερο.`,
        "Μια μικρή ζημιά άξιζε να την υπομείνεις για ό,τι ήρθε μετά.",
      ],
      what: "Πάτα **Εκτέλεση**: η στήλη της θέσης 3 είναι χαμηλότερη (3), αλλά όχι λάκκος· η στήλη 4 είναι η πιο ψηλή (7).",
      why: "Ένα θετικό run, όσο μικρό κι αν είναι, πάντα βοηθά ό,τι ακολουθεί.",
      observe: "Το καλύτερο κομμάτι είναι τώρα 5, −2, 4: περιέχει έναν αρνητικό αριθμό.",
    }),
  },
  {
    id: "one-pass",
    title: "Ένα πέρασμα",
    kind: "kadane",
    cells: [5, ROW.length - 1],
    view: ({ best, bestRange }) => ({
      title: "Ένα πέρασμα",
      badge: "Αποτέλεσμα",
      body: [
        `Τα −6 και 1 αφήνουν το run στο ${at(ROW.length - 1).run}, που δεν ξεπερνά ποτέ το ${best}. Το καλύτερο κομμάτι είναι **${ROW.slice(
          bestRange[0],
          bestRange[1] + 1,
        )
          .map(fmt)
          .join(", ")}** = **${best}**.`,
        "Κάθε αριθμός εξετάστηκε μία φορά. Αυτός είναι ο **αλγόριθμος του Kadane**: Dynamic Programming στη μικρότερη μορφή του. Το καλύτερο run που τελειώνει εδώ εξαρτάται μόνο από το καλύτερο που τελειώνει ένα κελί πριν.",
      ],
      what: "Πάτα **Εκτέλεση** για τα δύο τελευταία βήματα. Οι στήλες πίσω είναι ο πίνακας του DP: dp[i] = max(a[i], dp[i − 1] + a[i]).",
      why: "Ένα πέρασμα, σταθερή δουλειά ανά κελί, δύο μεταβλητές: O(n) χρόνος, O(1) μνήμη.",
      observe: "Η απάντηση είναι η ψηλότερη στήλη, όχι η τελευταία.",
      callout: {
        title: "Κόστος",
        text: "O(n) χρόνος, O(1) μνήμη, αντί για O(n²) δοκιμάζοντας όλα τα κομμάτια.",
      },
    }),
  },
  {
    id: "all-negative",
    title: "Όταν όλα είναι αρνητικά",
    kind: "negative",
    view: ({ best }) => ({
      title: "Όταν όλα είναι αρνητικά",
      badge: "Παγίδα",
      body: [
        `Στο [${NEGATIVE.map(fmt).join(", ")}] κάθε run πέφτει αμέσως σε χρέος. Αν το best ξεκινούσε από **0**, η απάντηση θα ήταν 0: ένα «άδειο κομμάτι» που δεν υπάρχει στον πίνακα.`,
        `Γι' αυτό το best ξεκινά από το **a[0]** και ενημερώνεται **πριν** από το πέταμα: η σωστή απάντηση είναι **${fmt(best)}**, το μεγαλύτερο (λιγότερο αρνητικό) στοιχείο.`,
      ],
      what: "Πάτα **Εκτέλεση**: κάθε θέση γίνεται λάκκος, αλλά το best ακολουθεί το λιγότερο αρνητικό στοιχείο.",
      why: "Το πρόβλημα ζητά μη κενό κομμάτι. Η σειρά «πρώτα ενημέρωσε το best, μετά πέτα το χρέος» το εξασφαλίζει.",
      observe:
        "Αν η εκφώνηση επιτρέπει κενό κομμάτι, τότε το 0 είναι σωστή απάντηση: διάβαζε προσεκτικά.",
      callout: {
        title: "Interview",
        text: "Το πιο συχνό bug στον Kadane: best = 0 αντί για best = a[0].",
      },
    }),
  },
  {
    id: "staircase",
    title: "Η ίδια απάντηση από τη σκάλα",
    kind: "rise",
    view: ({ best }) => ({
      title: "Η ίδια απάντηση από τη σκάλα",
      badge: "Σύνδεση",
      body: [
        "Θυμήσου τα prefix sums: το άθροισμα ενός κομματιού είναι η **διαφορά ύψους** δύο σκαλιών. Άρα το καλύτερο κομμάτι είναι η **μεγαλύτερη άνοδος** της σκάλας, από ένα χαμηλό σημείο σε ένα ψηλότερο **μετά** από αυτό.",
        `Περπατάμε τη σκάλα θυμόμαστε το χαμηλότερο σκαλί που έχουμε δει· η μεγαλύτερη άνοδος είναι **${best}**, η ίδια απάντηση με τον Kadane.`,
      ],
      what: "Πάτα **Εκτέλεση**. Η διακεκομμένη στάθμη είναι το χαμηλότερο σκαλί μέχρι εκεί· η πράσινη φέτα είναι η άνοδος από αυτό.",
      why: "max(P[j] − min P[i] για i < j) = max άθροισμα κομματιού. Είναι το ίδιο με το «αγόρασε στο χαμηλότερο, πούλα στο ψηλότερο» των μετοχών.",
      observe: "Το «πέταμα του χρέους» στον Kadane αντιστοιχεί σε νέο χαμηλό σημείο της σκάλας.",
    }),
  },
];

/** Execution context of step `k`. */
export function msCtx(k: number): MSCtx {
  const def = MS_STEPS[k];
  const base = {
    kind: def.kind,
    best: STORY.best,
    bestRange: STORY.bestRange,
    stretches: stretchCount(ROW.length),
  };
  if (def.kind === "intro") {
    const s: KadaneState = {
      values: [...ROW],
      i: -1,
      dp: [],
      drops: [],
      runStart: 0,
      run: 0,
      best: ROW[0],
      bestRange: null,
    };
    return { ...base, idle: { mode: "kadane", s }, micro: [], counters: {} };
  }
  if (def.kind === "kadane") {
    const [a, b] = def.cells!;
    const micro = STORY.trace.slice(a, b + 1);
    const last = micro[micro.length - 1];
    return {
      ...base,
      idle: { mode: "kadane", s: last.state },
      micro:
        micro.length > 1 ? micro.map((s) => ({ ...s, state: { mode: "kadane", s: s.state } })) : [],
      counters: last.counters ?? {},
      note: last.message,
    };
  }
  if (def.kind === "negative") {
    const r = traceKadane(NEGATIVE);
    const last = r.trace[r.trace.length - 1];
    return {
      ...base,
      best: r.best,
      bestRange: r.bestRange,
      stretches: stretchCount(NEGATIVE.length),
      idle: { mode: "kadane", s: last.state },
      micro: r.trace.map((s) => ({ ...s, state: { mode: "kadane", s: s.state } })),
      counters: last.counters ?? {},
      note: last.message,
    };
  }
  const r = traceRise(ROW);
  const last = r.trace[r.trace.length - 1];
  return {
    ...base,
    best: r.best,
    idle: { mode: "rise", s: last.state },
    micro: r.trace.map((s) => ({ ...s, state: { mode: "rise", s: s.state } })),
    counters: last.counters ?? {},
    note: last.message,
  };
}

export function msSearchText(): { title: string; text: string }[] {
  return MS_STEPS.map((s, k) => {
    const v = s.view(msCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}

export const CODE_PREFIX: Record<MSKind, string> = {
  intro: "kd",
  kadane: "kd",
  negative: "kd",
  rise: "pr",
};
export const STORY_TRACE = STORY.trace;
