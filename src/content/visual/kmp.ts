/**
 * Visual story of "KMP Search": ABABC inside ABABAABABC. Steps 1–6 are
 * consecutive slices of ONE real KMP search (with a chain of two fallbacks);
 * step 7 builds the fallback table by searching the pattern inside itself;
 * step 8 runs KMP on the naive worst case to show O(n + m).
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import { traceLps } from "@/lib/algorithms/kmp/kmp";
import {
  prefixTable,
  traceKmp,
  traceNaive,
  type MatchRun,
  type MatchState,
} from "@/lib/algorithms/pattern-matching/matching";
import type { Trace } from "@/lib/trace/types";

export type KMPKind = "search" | "build" | "worst";

export const TEXT = "ABABAABABC";
export const PATTERN = "ABABC";
export const WORST_TEXT = "AAAAAAAB";
export const WORST_PATTERN = "AAAB";

export interface KMPCtx {
  kind: KMPKind;
  idle: MatchState;
  micro: Trace<MatchState>;
  counters: Record<string, number>;
  note?: string;
  /** comparisons the naive search needs for the same input */
  naive: number;
}

export interface KMPStep {
  id: string;
  title: string;
  kind: KMPKind;
  /** search steps: trace indexes [from, to] of the story run */
  span?: [number, number];
  view(ctx: KMPCtx): StepView;
}

const STORY = traceKmp(TEXT, PATTERN);
const NAIVE = traceNaive(TEXT, PATTERN);
const BUILD = traceLps(PATTERN);
const WORST = traceKmp(WORST_TEXT, WORST_PATTERN);
const WORST_NAIVE = traceNaive(WORST_TEXT, WORST_PATTERN);
const LPS = prefixTable(PATTERN);
const total = (r: { trace: Trace<MatchState> }) =>
  r.trace[r.trace.length - 1].counters?.comparisons ?? 0;
const comps = (i: number) => STORY.trace[i].counters?.comparisons ?? 0;
const st = (i: number) => STORY.trace[i].state;
const tried = (r: MatchRun) => new Set(r.trace[r.trace.length - 1].state.attempts.map((a) => a.at));
const never = Array.from({ length: TEXT.length - PATTERN.length + 1 }, (_, k) => k).filter(
  (k) => !tried(STORY).has(k),
);
const list = (xs: (string | number)[]) =>
  xs.length > 1 ? `${xs.slice(0, -1).join(", ")} και ${xs[xs.length - 1]}` : String(xs[0]);

export const KMP_STEPS: KMPStep[] = [
  {
    id: "never-back",
    title: "Ποτέ πίσω στο κείμενο",
    kind: "search",
    span: [0, 0],
    view: ({ naive }) => ({
      title: "Ποτέ πίσω στο κείμενο",
      badge: "Πρόβλημα",
      body: [
        `Η naive αναζήτηση, σε κάθε αποτυχία, μετακινεί το μοτίβο μία θέση και ξαναδιαβάζει γράμματα του κειμένου που έχει ήδη δει. Για το «${PATTERN}» μέσα στο «${TEXT}» κάνει ${naive} συγκρίσεις.`,
        "Ο αλγόριθμος **Knuth–Morris–Pratt** (KMP) δεν γυρίζει ποτέ πίσω στο κείμενο. Το μυστικό του είναι ένας μικρός πίνακας που φτιάχνεται μόνο από το μοτίβο.",
      ],
      what: `Στο πάνελ, κάτω από τις δοκιμές, είναι ο πίνακας lps του μοτίβου: [${LPS.join(", ")}]. Πρώτα θα τον χρησιμοποιήσουμε, και στο βήμα 7 θα δούμε πώς φτιάχνεται.`,
      why: "Αν ο δείκτης του κειμένου μόνο προχωρά, η αναζήτηση κάνει το πολύ 2n συγκρίσεις, όσο κακό κι αν είναι το κείμενο.",
      observe:
        "Δύο δείκτες: i στο κείμενο και j στο μοτίβο. Το j λέει πόσα γράμματα έχουν ταιριάξει.",
    }),
  },
  {
    id: "four-then-miss",
    title: "Τέσσερα ταιριάζουν, μετά αποτυχία",
    kind: "search",
    span: [1, 5],
    view: () => ({
      title: "Τέσσερα ταιριάζουν, μετά αποτυχία",
      badge: "Βήμα",
      body: [
        `Η αρχή είναι ίδια με τη naive: ${PATTERN.slice(0, 4).split("").join(", ")} ταιριάζουν. Το πέμπτο γράμμα όχι: το μοτίβο θέλει ${PATTERN[4]} και το text[4] είναι ${TEXT[4]}.`,
        "Η naive αναζήτηση θα πετούσε τώρα τα τέσσερα ταιριάσματα και θα ξεκινούσε ξανά από το text[1].",
      ],
      what: "Πάτα **Εκτέλεση**. Το j = 4 στη στιγμή της αποτυχίας σημαίνει «τέσσερα γράμματα ταίριαξαν».",
      why: "Ως εδώ οι δύο μέθοδοι κάνουν ακριβώς τις ίδιες συγκρίσεις. Η διαφορά είναι στο τι γίνεται μετά την αποτυχία.",
      observe: "Ο δείκτης του κειμένου έφτασε στο i = 4, και θα μείνει εκεί.",
    }),
  },
  {
    id: "what-we-know",
    title: "Τι λένε ήδη τα ταιριάσματα",
    kind: "search",
    span: [6, 6],
    view: () => ({
      title: "Τι λένε ήδη τα ταιριάσματα",
      badge: "Ιδέα",
      body: [
        `Αφού ταίριαξαν τέσσερα γράμματα, ξέρουμε χωρίς να κοιτάξουμε ότι εκεί το κείμενο γράφει «${PATTERN.slice(0, 4)}». Θα μπορούσε να ξεκινά ταίριασμα μία θέση δεξιότερα; Θα έπρεπε ${PATTERN[1]} = ${PATTERN[0]}: όχι. Δύο θέσεις δεξιότερα; Θα έπρεπε «${PATTERN.slice(2, 4)}» = «${PATTERN.slice(0, 2)}»: ναι.`,
        `Αυτό ισχύει επειδή το «${PATTERN.slice(0, 4)}» **τελειώνει όπως αρχίζει**, με «${PATTERN.slice(0, LPS[3])}». Το μήκος αυτού του κομματιού είναι lps[3] = ${LPS[3]}. Έτσι το μοτίβο πηδά +${st(6).at} και τα ${LPS[3]} πρώτα του γράμματα είναι ήδη γνωστά.`,
      ],
      what: "Οι μπλε κύβοι είναι «ήδη γνωστοί» και δεν συγκρίνονται ξανά. Στο πάνελ φωτίζεται το lps[3] που χρησιμοποιήθηκε.",
      why: "Το μεγαλύτερο τέτοιο κομμάτι δίνει το μικρότερο ασφαλές άλμα. Με μικρότερο κομμάτι θα πηδούσαμε πάνω από ένα πιθανό ταίριασμα.",
      observe: "j = lps[j − 1]: από 4 έγινε 2. Το i δεν άλλαξε.",
    }),
  },
  {
    id: "carry-on",
    title: "Συνέχισε από εκεί που σταμάτησε",
    kind: "search",
    span: [7, 8],
    view: () => ({
      title: "Συνέχισε από εκεί που σταμάτησε",
      badge: "Βήμα",
      body: [
        `Το κείμενο μένει στο text[4] και συγκρίνεται με το pattern[2]: ${TEXT[4]} = ${PATTERN[2]}. Μετά το text[5] = ${TEXT[5]} συγκρίνεται με το pattern[3] = ${PATTERN[3]}: αποτυχία ξανά, με τρία γράμματα ταιριασμένα («${PATTERN.slice(0, 3)}»).`,
        `Συγκρίσεις ως εδώ: ${comps(8)}.`,
      ],
      what: "Πάτα **Εκτέλεση**. Η σύγκριση ξεκινά από το j = 2, όχι από το 0.",
      why: "Κάθε σύγκριση είτε προχωρά το i είτε σπρώχνει το μοτίβο μπροστά. Γι' αυτό το πλήθος τους είναι γραμμικό.",
      observe: "Η naive αναζήτηση θα είχε ήδη γυρίσει δύο φορές πίσω, στα text[1] και text[2].",
    }),
  },
  {
    id: "chain",
    title: "Πτώσεις στη σειρά",
    kind: "search",
    span: [9, 11],
    view: () => ({
      title: "Πτώσεις στη σειρά",
      badge: "Ακραία περίπτωση",
      body: [
        `Το «${PATTERN.slice(0, 3)}» τελειώνει όπως αρχίζει, με «${PATTERN.slice(0, LPS[2])}»: lps[2] = ${LPS[2]}. Το μοτίβο πηδά και δοκιμάζει το pattern[1] = ${PATTERN[1]} απέναντι στο text[5] = ${TEXT[5]}. Αποτυγχάνει πάλι.`,
        `Το «${PATTERN.slice(0, 1)}» δεν έχει μικρότερο κοινό κομμάτι: lps[0] = 0. Το μοτίβο πηδά ως το text[5] και ξεκινά από το j = 0. Ένα γράμμα του κειμένου μπορεί να προκαλέσει **πολλές πτώσεις** στη σειρά: γι' αυτό ο κώδικας έχει βρόχο.`,
      ],
      what: "Πάτα **Εκτέλεση**: δύο άλματα για το ίδιο text[5].",
      why: "Κάθε πτώση μικραίνει το j, και το j μεγαλώνει το πολύ κατά ένα ανά γράμμα του κειμένου. Άρα όλες οι πτώσεις μαζί δεν ξεπερνούν το n.",
      observe: `Στη ράγα, οι υποδοχές ${list(never)} δεν δοκιμάζονται ποτέ.`,
    }),
  },
  {
    id: "found",
    title: "Βρέθηκε",
    kind: "search",
    span: [12, 17],
    view: ({ naive }) => ({
      title: "Βρέθηκε",
      badge: "Αποτέλεσμα",
      body: [
        `Από το text[5] και μετά όλα ταιριάζουν: το «${PATTERN}» βρέθηκε στη θέση **${STORY.index}**.`,
        `**${total(STORY)} συγκρίσεις** αντί για ${naive}. Ο δείκτης του κειμένου δεν γύρισε ποτέ πίσω. Κάποια γράμματα συγκρίθηκαν δύο ή τρεις φορές, αλλά πάντα στη θέση όπου ήταν ήδη ο δείκτης.`,
      ],
      what: "Πάτα **Εκτέλεση** για τα πέντε τελευταία γράμματα. Το παράθυρο γίνεται πράσινο.",
      why: "Στο KMP το κόστος δεν εξαρτάται από το πόσο «ύπουλο» είναι το κείμενο: πάντα O(n + m).",
      observe:
        "Στη σκάλα δοκιμών του πάνελ, κάθε γραμμή ξεκινά δεξιότερα από την προηγούμενη χωρίς να ξαναπερνά από στήλες που έχουν κλείσει.",
    }),
  },
  {
    id: "table",
    title: "Ο πίνακας: το μοτίβο μέσα στον εαυτό του",
    kind: "build",
    view: () => ({
      title: "Ο πίνακας: το μοτίβο μέσα στον εαυτό του",
      badge: "Προεπεξεργασία",
      body: [
        `Το lps[k] είναι το μήκος του μεγαλύτερου κομματιού που είναι **και αρχή και τέλος** του p[0..k], χωρίς να είναι όλο. Για το «${PATTERN}»: [${BUILD.table.join(", ")}].`,
        "Φτιάχνεται ψάχνοντας το μοτίβο μέσα στον εαυτό του. Το κείμενο είναι τώρα το ίδιο το μοτίβο, και το έλκηθρο κουβαλά το πρόθεμα p[0..len]. Όταν ταιριάζει, len + 1. Όταν αποτυγχάνει, πτώση με τις τιμές που έχουν ήδη γραφτεί.",
      ],
      what: "Πάτα **Εκτέλεση**. Τα πλακάκια κάτω από τα γράμματα είναι ο πίνακας: το κίτρινο μόλις γράφτηκε, τα «?» δεν έχουν υπολογιστεί ακόμη.",
      why: "Η πτώση χρησιμοποιεί μόνο τιμές που έχουν ήδη γραφτεί: lps[len − 1], με len − 1 μικρότερο από k.",
      observe: `Στο k = 4 το ${PATTERN[4]} αποτυγχάνει δύο φορές (απέναντι στο p[2] και στο p[0]) και γράφεται 0.`,
      callout: {
        title: "Κόστος",
        text: `O(m) χρόνος και O(m) μνήμη, με το ίδιο επιχείρημα όπως στην αναζήτηση: εδώ ${total(BUILD)} συγκρίσεις για m = ${PATTERN.length}.`,
      },
    }),
  },
  {
    id: "why-linear",
    title: "Γιατί O(n + m)",
    kind: "worst",
    view: ({ naive }) => ({
      title: "Γιατί O(n + m)",
      badge: "Κόστος",
      body: [
        `Στο χειρότερο σενάριο της naive αναζήτησης («${WORST_PATTERN}» μέσα στο «${WORST_TEXT}»), το KMP κάνει **${total(WORST)} συγκρίσεις** αντί για ${naive}. Μετά από κάθε αποτυχία, το «AAA» πέφτει σε «AA» και συνεχίζει από το ίδιο γράμμα.`,
        "Η απόδειξη: κάθε σύγκριση είτε προχωρά το i (το πολύ n φορές) είτε μικραίνει το j με πτώση. Το j μεγαλώνει μόνο μαζί με το i, άρα μικραίνει συνολικά το πολύ n φορές. Σύνολο το πολύ 2n συγκρίσεις, συν O(m) για τον πίνακα.",
      ],
      what: "Πάτα **Εκτέλεση**: κάθε νέο A κοστίζει ακριβώς δύο συγκρίσεις, μία αποτυχία με το B και ένα ταίριασμα με το A.",
      why: "Ο πίνακας lps = [0, 1, 2, 0] λέει ότι μετά από «AAA» μένουν γνωστά τα «AA»: το μοτίβο κάνει βήμα +1 χωρίς να ξαναρχίσει από την αρχή του.",
      observe:
        "Η naive αναζήτηση ξαναδιαβάζει τα ίδια A ξανά και ξανά· το KMP διαβάζει καθένα μία φορά και το συγκρίνει το πολύ δύο.",
      callout: {
        title: "Κόστος",
        text: "KMP: O(n + m) χρόνος σε κάθε είσοδο, O(m) μνήμη. Naive: O(n·m) στη χειρότερη περίπτωση, O(1) μνήμη.",
      },
    }),
  },
];

const fullRun = (r: { trace: Trace<MatchState> }, kind: KMPKind, naive: number): KMPCtx => {
  const last = r.trace[r.trace.length - 1];
  return {
    kind,
    idle: last.state,
    micro: r.trace,
    counters: last.counters ?? {},
    note: last.message,
    naive,
  };
};

/** Execution context of step `k`. */
export function kmpCtx(k: number): KMPCtx {
  const def = KMP_STEPS[k];
  if (def.kind === "build") return fullRun(BUILD, "build", 0);
  if (def.kind === "worst") return fullRun(WORST, "worst", total(WORST_NAIVE));
  const [a, b] = def.span!;
  const micro = STORY.trace.slice(a, b + 1);
  const last = micro[micro.length - 1];
  return {
    kind: "search",
    idle: last.state,
    micro: micro.length > 1 ? micro : [],
    counters: last.counters ?? {},
    note: last.message,
    naive: total(NAIVE),
  };
}

export function kmpSearchText(): { title: string; text: string }[] {
  return KMP_STEPS.map((s, k) => {
    const v = s.view(kmpCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}

export const CODE_PREFIX: Record<KMPKind, string> = { search: "ks", build: "lp", worst: "ks" };
export const STORY_TRACE = STORY.trace;
export const RUNS = {
  story: STORY,
  naive: NAIVE,
  build: BUILD,
  worst: WORST,
  worstNaive: WORST_NAIVE,
};
