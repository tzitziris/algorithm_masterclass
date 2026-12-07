/**
 * Visual story of "Sliding Window". Steps 2–5 are consecutive slices of ONE
 * real run (k = 3 on [4, 2, 7, 1, 8, 3, 6]); step 6 re-runs it for any k and
 * compares the work with summing every window from scratch; step 7 runs a
 * variable window (longest run without a repeated character).
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  naiveOps,
  slidingOps,
  traceFixedWindow,
  traceLongestUnique,
  type FixedState,
  type VarState,
} from "@/lib/algorithms/sliding-window/window";
import type { Trace } from "@/lib/trace/types";

export type SWKind = "intro" | "build" | "slide" | "rest" | "cost" | "variable";

export const ROW = [4, 2, 7, 1, 8, 3, 6] as const;
export const K = 3;
export const STRINGS = ["abcabcbb", "pwwkew", "bbbbb", "dvdfabca"] as const;

export type SWState = { mode: "fixed"; s: FixedState } | { mode: "var"; s: VarState };

export interface SWCtx {
  kind: SWKind;
  k: number;
  text: string;
  idle: SWState;
  micro: Trace<SWState>;
  counters: Record<string, number>;
  sums: number[];
  best: number;
  bestAt: number;
  naive: number;
  sliding: number;
  /** message of the last trace step shown (for the side panel) */
  note?: string;
  /** variable window result */
  longest?: number;
  longestRange?: [number, number] | null;
}

export interface SWStep {
  id: string;
  title: string;
  kind: SWKind;
  /** which slides of the story run (0-based, after the first window) */
  slides?: [number, number];
  view(ctx: SWCtx): StepView;
}

const STORY = traceFixedWindow(ROW, K);
const wrapF = (t: Trace<FixedState>): Trace<SWState> =>
  t.map((s) => ({ ...s, state: { mode: "fixed", s: s.state } }));
const slideAt = (i: number) => STORY.trace[K + i].state;

export const SW_STEPS: SWStep[] = [
  {
    id: "best-run",
    title: "Η καλύτερη τριάδα",
    kind: "intro",
    view: ({ naive }) => ({
      title: "Η καλύτερη τριάδα",
      badge: "Πρόβλημα",
      body: [
        `Επτά αριθμοί στη σειρά. Ποιοι **${K} διαδοχικοί** έχουν το μεγαλύτερο άθροισμα;`,
        `Θα μπορούσες να αθροίσεις κάθε τριάδα από την αρχή: ${ROW.length - K + 1} τριάδες × ${K} = **${naive}** προσθέσεις. Όμως κάθε τριάδα μοιράζεται δύο αριθμούς με την προηγούμενη: οι περισσότερες προσθέσεις επαναλαμβάνονται.`,
      ],
      what: "Το ύψος κάθε κύβου είναι ανάλογο της τιμής του. Στο πάνελ δεξιά, μία ράβδος για κάθε θέση του παραθύρου θα δείχνει το άθροισμά του.",
      why: "Δύο διαδοχικά παράθυρα διαφέρουν μόνο σε δύο στοιχεία: ένα που φεύγει και ένα που μπαίνει.",
      observe:
        "Η απάντηση εξαρτάται μόνο από αθροίσματα συνεχόμενων κομματιών: αυτό είναι το σήμα για sliding window.",
      callout: {
        title: "Φαντάσου το",
        text: `Ένα παράθυρο πλάτους ${K} κελιών που γλιστρά κατά μήκος της σειράς.`,
      },
    }),
  },
  {
    id: "first",
    title: "Το πρώτο παράθυρο",
    kind: "build",
    view: () => ({
      title: "Το πρώτο παράθυρο",
      badge: "Αρχή",
      body: [
        `Βάλε το παράθυρο πάνω στις πρώτες ${K} τιμές και πρόσθεσέ τες με τον συνηθισμένο τρόπο.`,
        `${ROW.slice(0, K).join(" + ")} = **${STORY.sums[0]}**. Είναι το καλύτερο μέχρι τώρα, γιατί είναι το μόνο.`,
      ],
      what: "Πάτα **Εκτέλεση**: το παράθυρο (γυάλινο πλαίσιο) μεγαλώνει κελί-κελί και στο πάνελ εμφανίζεται η πρώτη ράβδος αθροίσματος.",
      why: `Το πρώτο παράθυρο δεν έχει προηγούμενο για να το εκμεταλλευτεί: κοστίζει ${K} προσθέσεις.`,
      observe: "Το chip πάνω από το πλαίσιο δείχνει το τρέχον άθροισμα.",
    }),
  },
  {
    id: "slide",
    title: "Γλίστρα, μην ξαναρχίζεις",
    kind: "slide",
    slides: [0, 0],
    view: () => {
      const s = slideAt(0);
      return {
        title: "Γλίστρα, μην ξαναρχίζεις",
        badge: "Ολίσθηση",
        body: [
          "Μετακίνησε το παράθυρο ένα κελί δεξιά. Μία τιμή φεύγει από αριστερά και μία μπαίνει από δεξιά· οι δύο στη μέση έχουν ήδη μετρηθεί.",
          `Άρα παίρνεις το παλιό άθροισμα, αφαιρείς ό,τι έφυγε και προσθέτεις ό,τι μπήκε: **${s.formula}**.`,
        ],
        what: "Ο κύβος που φεύγει γίνεται κόκκινος, αυτός που μπαίνει πράσινος. Η νέα ράβδος στο πάνελ είναι χαμηλότερη: το άθροισμα έπεσε.",
        why: "Το άθροισμα των μεσαίων δεν αλλάζει, οπότε δεν χρειάζεται να το ξαναϋπολογίσουμε.",
        observe: "Το «καλύτερο» μένει 13.",
        callout: {
          title: "Πρόσεξε",
          text: "Δύο πράξεις ανά ολίσθηση, όσο πλατύ κι αν είναι το παράθυρο.",
        },
      };
    },
  },
  {
    id: "keep-best",
    title: "Κράτα το καλύτερο",
    kind: "slide",
    slides: [1, 1],
    view: () => {
      const s = slideAt(1);
      return {
        title: "Κράτα το καλύτερο",
        badge: "Ολίσθηση",
        body: [
          `Ξανά ολίσθηση: **${s.formula}**.`,
          `Ξεπερνά το ${STORY.sums[0]}, άρα γίνεται το **καλύτερο** μέχρι τώρα.`,
        ],
        what: "Η τρίτη ράβδος είναι η ψηλότερη μέχρι τώρα και γίνεται πράσινη: το καλύτερο.",
        why: "Αρκεί να συγκρίνουμε κάθε νέο άθροισμα με το καλύτερο: δεν χρειάζεται να κρατήσουμε όλα τα αθροίσματα.",
        observe:
          "Οι ράβδοι είναι για να τις βλέπεις· ο αλγόριθμος κρατά μόνο δύο αριθμούς: sum και best.",
      };
    },
  },
  {
    id: "to-end",
    title: "Μέχρι το τέλος",
    kind: "rest",
    slides: [2, ROW.length - K - 1],
    view: ({ sums, best, bestAt }) => ({
      title: "Μέχρι το τέλος",
      badge: "Ολίσθηση",
      body: [
        `Δύο ακόμη ολισθήσεις φτάνουν στο τέλος της σειράς: ${sums.slice(3).join(", μετά ")}.`,
        `Η καλύτερη τριάδα είναι **${ROW.slice(bestAt, bestAt + K).join(", ")}** με άθροισμα **${best}**.`,
      ],
      what: "Πάτα **Εκτέλεση** για τις τελευταίες ολισθήσεις. Στο τέλος, η ψηλότερη ράβδος δείχνει το καλύτερο παράθυρο.",
      why: `${ROW.length} τιμές, ${ROW.length - K + 1} παράθυρα, ${ROW.length - K} ολισθήσεις.`,
      observe: "Το παράθυρο σταματά όταν η δεξιά του άκρη φτάσει στο τελευταίο κελί.",
    }),
  },
  {
    id: "why-fast",
    title: "Γιατί είναι γρήγορο",
    kind: "cost",
    view: ({ k, naive, sliding, best }) => ({
      title: "Γιατί είναι γρήγορο",
      badge: "Κόστος",
      body: [
        "Κάθε τιμή μπαίνει στο παράθυρο μία φορά και βγαίνει μία φορά. Αυτή είναι όλη η δουλειά: **O(n)**.",
        `Για k = ${k}: η ολίσθηση κάνει **${sliding}** πράξεις, το άθροισμα κάθε παραθύρου από την αρχή **${naive}**, δηλαδή O(n·k). Καλύτερο άθροισμα: ${best}.`,
      ],
      what: "Άλλαξε το k από την μπάρα και πάτα **Εκτέλεση**: για μεγάλο k η διαφορά μεγαλώνει, μέχρι k = n όπου υπάρχει ένα μόνο παράθυρο.",
      why: "k πράξεις για το πρώτο παράθυρο, 2 για κάθε μία από τις n − k ολισθήσεις: k + 2(n − k) ≤ 2n.",
      observe:
        "Για k = 1 κάθε «παράθυρο» είναι ένα στοιχείο: η ολίσθηση κάνει περισσότερες πράξεις από τον αφελή τρόπο, αλλά και οι δύο είναι O(n).",
    }),
  },
  {
    id: "variable",
    title: "Παράθυρο που μεγαλώνει και μικραίνει",
    kind: "variable",
    view: ({ text, longest, longestRange }) => ({
      title: "Παράθυρο που μεγαλώνει και μικραίνει",
      badge: "Παραλλαγή",
      body: [
        "Η ίδια ιδέα βρίσκει το μεγαλύτερο κομμάτι κειμένου **χωρίς επαναλαμβανόμενο χαρακτήρα**. Εδώ το παράθυρο δεν έχει σταθερό πλάτος: μεγαλώνει από δεξιά, και όταν μπαίνει χαρακτήρας που υπάρχει ήδη, μικραίνει από αριστερά.",
        `Στο «${text}» το μεγαλύτερο είναι το **«${longestRange ? text.slice(longestRange[0], longestRange[1] + 1) : ""}»**, μήκους **${longest}**.`,
      ],
      what: "Πάτα **Εκτέλεση**. Πράσινο πλαίσιο όταν μεγαλώνει, κόκκινο όταν μικραίνει· ο κόκκινος χαρακτήρας είναι η επανάληψη που το ανάγκασε.",
      why: "Ο left και ο right κινούνται μόνο προς τα δεξιά: κάθε χαρακτήρας μπαίνει μία φορά και βγαίνει το πολύ μία, άρα O(n).",
      observe:
        "Δοκίμασε και τις άλλες λέξεις από την μπάρα· στο «bbbbb» το παράθυρο δεν ξεπερνά ποτέ το 1.",
      callout: {
        title: "Δύο είδη παραθύρου",
        text: "**Σταθερό** (k γνωστό: μέσοι όροι, αθροίσματα) και **μεταβλητό** (μεγάλωσε όσο ισχύει μια συνθήκη, μίκρυνε όταν σπάσει).",
      },
    }),
  },
];

/** Execution context of step `k`; `kk` matters on the cost step, `text` on the variable step. */
export function swCtx(step: number, kk: number = K, text: string = STRINGS[0]): SWCtx {
  const def = SW_STEPS[step];
  const k = def.kind === "cost" ? kk : K;
  const run = def.kind === "cost" ? traceFixedWindow(ROW, k) : STORY;
  const base = {
    kind: def.kind,
    k,
    text,
    sums: run.sums,
    best: run.best,
    bestAt: run.bestAt,
    naive: naiveOps(ROW.length, k),
    sliding: slidingOps(ROW.length, k),
  };
  if (def.kind === "intro") {
    const s: FixedState = {
      values: [...ROW],
      k,
      left: 0,
      right: -1,
      sum: 0,
      best: null,
      bestAt: null,
      sums: [],
    };
    return { ...base, idle: { mode: "fixed", s }, micro: [], counters: {} };
  }
  if (def.kind === "variable") {
    const v = traceLongestUnique(text);
    const last = v.trace[v.trace.length - 1];
    return {
      ...base,
      idle: { mode: "var", s: last.state },
      micro: v.trace.map((s) => ({ ...s, state: { mode: "var", s: s.state } })),
      counters: last.counters ?? {},
      note: last.message,
      longest: v.best,
      longestRange: v.bestRange,
    };
  }
  let micro: Trace<FixedState>;
  if (def.kind === "build") micro = run.trace.slice(0, K);
  else if (def.kind === "cost") micro = run.trace;
  else micro = run.trace.slice(K + def.slides![0], K + def.slides![1] + 1);
  const last = micro[micro.length - 1];
  return {
    ...base,
    idle: { mode: "fixed", s: last.state },
    micro: def.kind === "slide" ? [] : wrapF(micro),
    counters: last.counters ?? {},
    note: last.message,
  };
}

export function swSearchText(): { title: string; text: string }[] {
  return SW_STEPS.map((s, k) => {
    const v = s.view(swCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}

export const CODE_PREFIX: Record<SWKind, string> = {
  intro: "fw",
  build: "fw",
  slide: "fw",
  rest: "fw",
  cost: "fw",
  variable: "vw",
};

export const STORY_TRACE = STORY.trace;
