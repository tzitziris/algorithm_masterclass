/**
 * Visual story of "Dynamic Arrays". Steps 1–7 are consecutive slices of ONE
 * real execution: a list [5, 8] in a block of 3 cells receives the appends
 * 13, 21, 34, 55 with doubling. Step 8 adds up the cost of n appends under a
 * chosen growth policy (same rule as the trace, see `costProfile`).
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  costProfile,
  GROWTH_LABEL,
  traceAppends,
  type CostProfile,
  type DynState,
  type Growth,
} from "@/lib/algorithms/dynamic-arrays/dynamic";
import type { Trace, TraceStep } from "@/lib/trace/types";

export type DynKind =
  "intro" | "append" | "full" | "alloc" | "copy" | "swap" | "cheap" | "amortized";

export const START = [5, 8] as const;
export const CAP0 = 3;
export const APPENDS = [13, 21, 34, 55] as const;
export const N_MIN = 1;
export const N_MAX = 32;
export const N_DEFAULT = 16;

export interface DynCtx {
  kind: DynKind;
  idle: DynState;
  micro: Trace<DynState>;
  counters: Record<string, number>;
  /** amortized step */
  n: number;
  growth: Growth;
  profile: CostProfile;
  /** profile of doubling, for comparison */
  doubling: CostProfile;
}

export interface DynStep {
  id: string;
  title: string;
  kind: DynKind;
  /** which slice of the story trace this step plays */
  slice?: (s: TraceStep<DynState>) => boolean;
  view(ctx: DynCtx): StepView;
}

const STORY = traceAppends(START, CAP0, APPENDS, "double");
const xOf = (s: TraceStep<DynState>) => s.vars?.x;
const INITIAL: DynState = {
  ...STORY.trace[0].state,
  old: { base: 100, cells: [...START, null] },
  size: START.length,
  pending: undefined,
  focus: {},
};

const plural = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;

export const DYN_STEPS: DynStep[] = [
  {
    id: "fixed",
    title: "Σταθερός αριθμός κελιών",
    kind: "intro",
    view: () => ({
      title: "Σταθερός αριθμός κελιών",
      badge: "Έννοια",
      body: [
        "Ένας πίνακας παίρνει τα κελιά του όταν δημιουργείται και δεν μπορεί να πάρει άλλα αργότερα: η μνήμη αμέσως μετά μπορεί να ανήκει ήδη σε κάτι άλλο.",
        `Αυτός έχει χώρο για **${CAP0}** και χρησιμοποιεί **${START.length}**: **size** = ${START.length}, **capacity** = ${CAP0}.`,
      ],
      what: "Το μπλοκ ξεκινά στη διεύθυνση 100. Αμέσως μετά το τελευταίο κελί, στο 112, ζουν «άλλα δεδομένα».",
      why: "Το size λέει πόσα στοιχεία έχει η λίστα· το capacity πόσα χωρούν χωρίς να αλλάξει μπλοκ.",
      observe:
        "Η `ArrayList` της Java, η `list` της Python και το `vector` της C++ είναι όλα πίνακες από κάτω.",
      callout: {
        title: "Η ερώτηση",
        text: "Πώς δουλεύουν οι λίστες που «απλώς μεγαλώνουν», αφού οι πίνακες δεν μπορούν;",
      },
    }),
  },
  {
    id: "append-room",
    title: "Append, όσο υπάρχει χώρος",
    kind: "append",
    slice: (s) => xOf(s) === APPENDS[0],
    view: ({ counters }) => ({
      title: "Append, όσο υπάρχει χώρος",
      badge: "Append",
      body: [
        "Η προσθήκη στο τέλος είναι εύκολη όσο υπάρχει ελεύθερο κελί: βάζεις την τιμή στο κελί `a[size]` και αυξάνεις το size.",
        `Το **${APPENDS[0]}** μπαίνει στο κελί 2. ${plural(counters.writes, "εγγραφή", "εγγραφές")}, ${plural(counters.copies, "αντιγραφή", "αντιγραφές")}: **O(1)**. Αλλά τώρα ο πίνακας είναι **γεμάτος**.`,
      ],
      what: "Πάτα **Εκτέλεση**: ο νέος κύβος κάθεται στο κελί που έδειχνε το size, και το size γίνεται 3 = capacity.",
      why: "Δεν υπάρχει τίποτα μετά από το τελευταίο στοιχείο που να χρειάζεται μετακίνηση.",
      observe: "Η γραμμή size έφτασε στο τέλος του μπλοκ.",
    }),
  },
  {
    id: "no-room",
    title: "Δεν υπάρχει χώρος",
    kind: "full",
    slice: (s) => xOf(s) === APPENDS[1] && s.line === "full",
    view: () => ({
      title: "Δεν υπάρχει χώρος",
      badge: "Πρόβλημα",
      body: [
        `Τώρα append **${APPENDS[1]}**. Δεν υπάρχει κελί 3: το μπλοκ τελειώνει στο κελί 2 (διεύθυνση 108) και δεν τεντώνεται.`,
        "Η τιμή δεν έχει πού να πάει. Το κελί 112 ανήκει σε άλλα δεδομένα.",
      ],
      what: `Το ${APPENDS[1]} αιωρείται πάνω από τον γείτονα, διακεκομμένο: περιμένει.`,
      why: "Ένας πίνακας είναι ένα μπλοκ που κλείστηκε με συγκεκριμένο μέγεθος. Δεν μπορούμε να «σπρώξουμε» τον γείτονα.",
      observe:
        "Στο προηγούμενο μάθημα εδώ σταματούσαμε με σφάλμα. Ο δυναμικός πίνακας βρίσκει άλλη λύση.",
    }),
  },
  {
    id: "grow",
    title: "Ένα μεγαλύτερο μπλοκ",
    kind: "alloc",
    slice: (s) => xOf(s) === APPENDS[1] && s.line === "alloc",
    view: ({ idle }) => ({
      title: "Ένα μεγαλύτερο μπλοκ",
      badge: "Grow",
      body: [
        `Η λύση είναι να ζητήσουμε ένα **ολόκληρο νέο μπλοκ**, κάπου όπου υπάρχει χώρος: εδώ στη διεύθυνση **${idle.fresh!.base}**.`,
        `Όχι ένα κελί μεγαλύτερο: **διπλάσιο** (${CAP0} → ${idle.fresh!.cells.length}). Αυτή η επιλογή είναι που το κάνει φθηνό, όπως θα δεις στο τελευταίο βήμα.`,
      ],
      what: "Το νέο μπλοκ εμφανίζεται πίσω, άδειο. Το `a` δείχνει ακόμη στο παλιό.",
      why: "Αν μεγαλώναμε κατά ένα κελί, το αμέσως επόμενο append θα έπρεπε να αντιγράψει τα πάντα ξανά.",
      observe:
        "Η διεύθυνση του νέου μπλοκ δεν έχει καμία σχέση με την παλιά: το μόνο που ζητάμε είναι συνεχόμενος χώρος.",
      callout: {
        title: "Γιατί διπλάσιο",
        text: "Κάθε επόμενο grow απέχει διπλάσια appends από το προηγούμενο, άρα οι ακριβές αντιγραφές γίνονται όλο και πιο σπάνιες.",
      },
    }),
  },
  {
    id: "copy",
    title: "Αντιγραφή όλων",
    kind: "copy",
    slice: (s) => xOf(s) === APPENDS[1] && s.line === "copy",
    view: ({ counters }) => ({
      title: "Αντιγραφή όλων",
      badge: "Grow",
      body: [
        "Κάθε στοιχείο αντιγράφεται στο νέο μπλοκ, ένα-ένα, **στο ίδιο index**.",
        `Αυτό είναι το ακριβό κομμάτι: ${counters.copies} στοιχεία, **${plural(counters.copies, "αντιγραφή", "αντιγραφές")}**. Με ένα εκατομμύριο στοιχεία θα ήταν ένα εκατομμύριο.`,
      ],
      what: "Πάτα **Εκτέλεση**: κάθε κύβος περνά από το παλιό κελί k στο νέο κελί k. Στο παλιό μένει ένα σβησμένο αντίγραφο.",
      why: "Το index πρέπει να μείνει ίδιο: όποιος ζητήσει `get(1)` πρέπει να πάρει το ίδιο στοιχείο πριν και μετά.",
      observe:
        "Στη Java αυτό το κάνει το `Arrays.copyOf`, που αντιγράφει όλο το μπλοκ με μία κλήση (`System.arraycopy`).",
      callout: {
        title: "Κόστος",
        text: "Ένα grow είναι O(n). Το πληρώνει το append που το προκάλεσε.",
      },
    }),
  },
  {
    id: "swap",
    title: "Αλλαγή δείκτη, μετά append",
    kind: "swap",
    slice: (s) => xOf(s) === APPENDS[1] && (s.line === "swap" || s.line === "write"),
    view: ({ idle, counters }) => ({
      title: "Αλλαγή δείκτη, μετά append",
      badge: "Append",
      body: [
        `Το παλιό μπλοκ αφήνεται και το \`a\` δείχνει πια στο **${idle.fresh!.base}**. Για το υπόλοιπο πρόγραμμα είναι η ίδια λίστα: ίδια στοιχεία, ίδια index.`,
        `Και τώρα υπάρχει κελί 3: το **${APPENDS[1]}** μπαίνει εκεί. Το append αυτό κόστισε ${counters.copies} αντιγραφές + 1 εγγραφή.`,
      ],
      what: "Πάτα **Εκτέλεση**: πρώτα αλλάζει το βέλος του `a`, μετά γράφεται η τιμή που περίμενε.",
      why: "Η λίστα είναι ένα αντικείμενο που κρατά μια αναφορά στον πίνακα. Αλλάζει μόνο αυτή η αναφορά, όχι η λίστα.",
      observe:
        "Το παλιό μπλοκ το μαζεύει αργότερα ο garbage collector: κανείς δεν δείχνει πια σε αυτό.",
    }),
  },
  {
    id: "cheap",
    title: "Φθηνό ξανά",
    kind: "cheap",
    slice: (s) => xOf(s) === APPENDS[2] || xOf(s) === APPENDS[3],
    view: ({ counters }) => ({
      title: "Φθηνό ξανά",
      badge: "Αποτέλεσμα",
      body: [
        `Τα **${APPENDS[2]}** και **${APPENDS[3]}** μπαίνουν κατευθείαν: ο διπλασιασμός «αγόρασε» τρία δωρεάν κελιά. Μετά ο πίνακας γεμίζει ξανά, και το επόμενο grow θα φτιάξει 12.`,
        `Σύνολο μέχρι εδώ: ${START.length + counters.appends} appends, **${plural(counters.copies, "αντιγραφή", "αντιγραφές")}**.`,
      ],
      what: "Πάτα **Εκτέλεση**: δύο appends χωρίς καμία αντιγραφή.",
      why: "Μετά από κάθε grow μένουν τόσα ελεύθερα κελιά όσα στοιχεία αντιγράφηκαν.",
      observe:
        "Το επόμενο grow θα αντιγράψει 6, μετά 12, μετά 24: όλο και πιο μακριά το ένα από το άλλο.",
      callout: {
        title: "Στην πράξη",
        text: "Αυτή είναι η `ArrayList` της Java (×1.5), η `list` της Python και το `vector` της C++.",
      },
    }),
  },
  {
    id: "amortized",
    title: "Ο μέσος λογαριασμός",
    kind: "amortized",
    view: ({ n, growth, profile, doubling }) => ({
      title: "Ο μέσος λογαριασμός",
      badge: "Amortized",
      body: [
        `Κάθε στήλη είναι ένα append σε άδεια λίστα με capacity ${CAP0}: ύψος = 1 εγγραφή + όσες αντιγραφές έκανε. Με **${GROWTH_LABEL[growth]}**, ${n} appends κοστίζουν **${profile.total}** πράξεις (${profile.totalCopies} αντιγραφές σε ${plural(profile.grows, "grow", "grows")}).`,
        growth === "plus1"
          ? `Μέσος όρος **${profile.average.toFixed(2)}** ανά append, και μεγαλώνει με το n: κάθε append μετά το γέμισμα αντιγράφει τα πάντα. Με ×2 θα ήταν ${doubling.total}.`
          : `Μέσος όρος **${profile.average.toFixed(2)}** ανά append, κάτω από σταθερό όριο όσο κι αν μεγαλώσει το n. Οι ψηλές στήλες είναι σπάνιες: **O(1) amortized**.`,
      ],
      what: "Οι κίτρινες βάσεις είναι οι εγγραφές, οι μωβ κορυφές οι αντιγραφές. Άλλαξε το n και την πολιτική αύξησης από την μπάρα.",
      why: "Με διπλασιασμό οι αντιγραφές είναι 3 + 6 + 12 + … < 2n (γεωμετρική σειρά), άρα σύνολο < 3n. Με +1 είναι 3 + 4 + 5 + … ≈ n²/2.",
      observe: "Δοκίμασε +1 με n = 32: η τελευταία στήλη είναι σχεδόν όσο όλος ο πίνακας.",
      callout: {
        title: "Amortized ανάλυση",
        text: "Ο μέσος όρος του κόστους σε μια **ολόκληρη ακολουθία** πράξεων, όχι σε μία. Κάποια appends είναι O(n), αλλά σε κάθε σειρά n appends το σύνολο είναι O(n).",
      },
    }),
  },
];

/** Execution context of step `k`; `n`/`growth` only matter on the amortized step. */
export function dynCtx(k: number, n = N_DEFAULT, growth: Growth = "double"): DynCtx {
  const step = DYN_STEPS[k];
  const profile = costProfile(n, CAP0, growth);
  const doubling = costProfile(n, CAP0, "double");
  const base = { kind: step.kind, n, growth, profile, doubling };
  if (!step.slice) {
    const end = STORY.trace[STORY.trace.length - 1];
    return {
      ...base,
      idle: step.kind === "intro" ? INITIAL : end.state,
      micro: [],
      counters: step.kind === "intro" ? {} : (end.counters ?? {}),
    };
  }
  const micro = STORY.trace.filter(step.slice);
  const last = micro[micro.length - 1];
  return { ...base, idle: last.state, micro, counters: last.counters ?? {} };
}

export function dynSearchText(): { title: string; text: string }[] {
  return DYN_STEPS.map((s, k) => {
    const v = s.view(dynCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}

export const STORY_TRACE = STORY.trace;
