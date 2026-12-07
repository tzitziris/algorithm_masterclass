/**
 * Visual story of "Pattern Matching": is ABABC inside ABABABC? Steps 1–5 are
 * consecutive slices of ONE real naive run; step 6 is the worst case, step 7
 * Rabin–Karp on the same text, step 8 the KMP jump (preview of the next lesson).
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  naiveWorst,
  prefixTable,
  rkHash,
  traceKmp,
  traceNaive,
  traceRabinKarp,
  type MatchRun,
  type MatchState,
} from "@/lib/algorithms/pattern-matching/matching";
import type { Trace } from "@/lib/trace/types";

export type PMKind = "naive" | "worst" | "rk" | "kmp";

export const TEXT = "ABABABC";
export const PATTERN = "ABABC";
export const WORST_TEXT = "AAAAAAAB";
export const WORST_PATTERN = "AAAB";

export interface PMCtx {
  kind: PMKind;
  idle: MatchState;
  micro: Trace<MatchState>;
  counters: Record<string, number>;
  note?: string;
}

export interface PMStep {
  id: string;
  title: string;
  kind: PMKind;
  /** naive steps: trace indexes [from, to] of the story run */
  span?: [number, number];
  view(ctx: PMCtx): StepView;
}

const STORY = traceNaive(TEXT, PATTERN);
const WORST = traceNaive(WORST_TEXT, WORST_PATTERN);
const RK = traceRabinKarp(TEXT, PATTERN);
const KMP = traceKmp(TEXT, PATTERN);
const LPS = prefixTable(PATTERN);
const st = (i: number) => STORY.trace[i].state;
const comps = (i: number) => STORY.trace[i].counters?.comparisons ?? 0;
const total = (r: MatchRun, c = "comparisons") => r.trace[r.trace.length - 1].counters?.[c] ?? 0;
const n = TEXT.length;
const m = PATTERN.length;
const firstMiss = st(5);
const missJ = firstMiss.j ?? 0;

export const PM_STEPS: PMStep[] = [
  {
    id: "find",
    title: "Βρες μια λέξη μέσα σε κείμενο",
    kind: "naive",
    span: [0, 0],
    view: () => ({
      title: "Βρες μια λέξη μέσα σε κείμενο",
      badge: "Πρόβλημα",
      body: [
        `Μια συμβολοσειρά είναι πίνακας χαρακτήρων. Η πιο συχνή ερώτηση πάνω της: περιέχει μια άλλη; Υπάρχει το «${PATTERN}» μέσα στο «${TEXT}»;`,
        `Το **κείμενο** (n = ${n}) είναι η πίσω σειρά. Το **μοτίβο** (m = ${m}) κάθεται σε ένα έλκηθρο μπροστά, ευθυγραμμισμένο με την αρχή του κειμένου.`,
      ],
      what: `Η ράγα κάτω από το έλκηθρο έχει μία υποδοχή για κάθε θέση όπου μπορεί να ξεκινήσει το μοτίβο: από 0 έως n − m = ${n - m}.`,
      why: `Μετά τη θέση ${n - m} το μοτίβο θα έβγαινε έξω από το κείμενο, άρα δεν χρειάζεται να δοκιμαστεί.`,
      observe:
        "Το Ctrl+F, το grep, το indexOf της Java και το `in` της Python λύνουν ακριβώς αυτό το πρόβλημα.",
    }),
  },
  {
    id: "letters",
    title: "Γράμμα-γράμμα",
    kind: "naive",
    span: [1, 4],
    view: () => ({
      title: "Γράμμα-γράμμα",
      badge: "Σύγκριση",
      body: [
        `Σύγκρινε το μοτίβο με το κείμενο από κάτω του, από αριστερά προς τα δεξιά: ${st(4)
          .attempts[0].cells.map((c) => `${PATTERN[c.j]} με ${TEXT[c.j]}`)
          .join(", ")}. **${comps(4)} ταιριάσματα** στη σειρά.`,
        "Ο δείκτης j μετρά πόσα γράμματα του μοτίβου έχουν ταιριάξει μέχρι τώρα.",
      ],
      what: "Πάτα **Εκτέλεση**: κάθε σύγκριση βάφει πράσινο το ζεύγος κύβων, και το chip γράφει ποια θέση συγκρίθηκε με ποια.",
      why: "Αρκεί μία διαφορά για να αποκλειστεί η θέση. Γι' αυτό συγκρίνουμε με τη σειρά και σταματάμε στην πρώτη αποτυχία.",
      observe:
        "Το γράμμα του κειμένου είναι πάντα το text[i + j]: η αρχή του μοτίβου συν τη θέση μέσα σε αυτό.",
    }),
  },
  {
    id: "mismatch",
    title: "Η πρώτη αποτυχία",
    kind: "naive",
    span: [5, 5],
    view: () => ({
      title: "Η πρώτη αποτυχία",
      badge: "Σύγκριση",
      body: [
        `Το γράμμα στη θέση j = ${missJ} αποτυγχάνει: το μοτίβο θέλει **${PATTERN[missJ]}** και το κείμενο έχει **${TEXT[missJ]}**. Το μοτίβο δεν είναι στη θέση 0.`,
        `Ως εδώ, ${comps(5)} συγκρίσεις. Τα ${missJ} πράσινα δεν σώζουν τη θέση: χρειάζονται και τα ${m}.`,
      ],
      what: "Το κόκκινο ζεύγος κύβων είναι η αποτυχία. Τα πράσινα δείχνουν τι είχε ήδη ταιριάξει.",
      why: "Η αναζήτηση της θέσης σταματά αμέσως: δεν έχει νόημα να ελέγξουμε τα υπόλοιπα γράμματα.",
      observe: `Θυμήσου τα «${PATTERN.slice(0, missJ)}» που ταίριαξαν: θα ξαναφανούν στο τελευταίο βήμα.`,
    }),
  },
  {
    id: "shift",
    title: "Μετακίνηση κατά ένα",
    kind: "naive",
    span: [6, 7],
    view: () => ({
      title: "Μετακίνηση κατά ένα",
      badge: "Μετακίνηση",
      body: [
        `Η απλή μέθοδος μετακινεί το μοτίβο **μία θέση** δεξιά και ξαναρχίζει από το πρώτο του γράμμα. Αυτή τη φορά αποτυγχάνει αμέσως: ${PATTERN[0]} απέναντι σε ${TEXT[1]}.`,
        `Συγκρίσεις ως εδώ: ${comps(7)}.`,
      ],
      what: "Πάτα **Εκτέλεση**: το έλκηθρο γλιστρά +1. Η υποδοχή 0 στη ράγα έγινε κόκκινη, γιατί δοκιμάστηκε και απέτυχε.",
      why: "Η μέθοδος δεν θυμάται τίποτα από την προηγούμενη θέση. Γι' αυτό είναι απλή, και γι' αυτό είναι αργή.",
      observe: "Ο δείκτης του κειμένου γύρισε πίσω: από το text[4] στο text[1].",
    }),
  },
  {
    id: "match",
    title: "Ταίριασμα",
    kind: "naive",
    span: [8, 14],
    view: () => ({
      title: "Ταίριασμα",
      badge: "Αποτέλεσμα",
      body: [
        `Μία θέση ακόμη, και τα ${m} γράμματα συμφωνούν. Το μοτίβο υπάρχει στο κείμενο, **από τη θέση ${STORY.index}**.`,
        `Σύνολο **${total(STORY)} συγκρίσεις** για ${STORY.index + 1} θέσεις.`,
      ],
      what: "Πάτα **Εκτέλεση** για τα πέντε γράμματα. Στο τέλος όλο το παράθυρο γίνεται πράσινο.",
      why: "Επιστρέφουμε την πρώτη θέση. Για όλες τις εμφανίσεις, ο βρόχος απλώς συνεχίζει αντί να επιστρέψει.",
      observe: `Η θέση ${STORY.index} ήταν και η τελευταία δυνατή, αφού n − m = ${n - m}.`,
    }),
  },
  {
    id: "worst",
    title: "Το χειρότερο σενάριο",
    kind: "worst",
    view: () => ({
      title: "Το χειρότερο σενάριο",
      badge: "Κόστος",
      body: [
        `Κείμενο «${WORST_TEXT}», μοτίβο «${WORST_PATTERN}». Σε κάθε θέση ταιριάζουν σχεδόν όλα τα γράμματα και η αποτυχία έρχεται στο τελευταίο: κάθε δοκιμή κοστίζει m = ${WORST_PATTERN.length} συγκρίσεις.`,
        `(n − m + 1) · m = ${WORST_TEXT.length - WORST_PATTERN.length + 1} · ${WORST_PATTERN.length} = **${total(WORST)} συγκρίσεις**, όσες επιτρέπει το άνω όριο (${naiveWorst(WORST_TEXT.length, WORST_PATTERN.length)}).`,
      ],
      what: "Πάτα **Εκτέλεση**: το έλκηθρο περνά από όλες τις υποδοχές και σε καθεμία συγκρίνει σχεδόν όλο το μοτίβο.",
      why: "Με κείμενο ενός εκατομμυρίου χαρακτήρων και μοτίβο χιλίων, αυτό σημαίνει έως ένα δισεκατομμύριο συγκρίσεις.",
      observe:
        "Σε κάθε αποτυχία ο δείκτης του κειμένου γυρίζει πίσω m − 1 θέσεις και ξαναδιαβάζει τα ίδια A.",
      callout: {
        title: "Κόστος",
        text: "Naive: O(n·m) στη χειρότερη περίπτωση, κοντά στο O(n) σε φυσικό κείμενο, O(1) επιπλέον μνήμη.",
      },
    }),
  },
  {
    id: "rabin-karp",
    title: "Rabin–Karp: σύγκρινε αριθμούς",
    kind: "rk",
    view: () => ({
      title: "Rabin–Karp: σύγκρινε αριθμούς",
      badge: "Τεχνική",
      body: [
        `Αντί για γράμματα, σύγκρινε έναν αριθμό του παραθύρου, το **hash**, με τον αριθμό του μοτίβου. Εδώ A = 1, B = 2, C = 3, και τα γράμματα γίνονται ψηφία: «${PATTERN}» → ${rkHash(PATTERN)}.`,
        `Το hash του επόμενου παραθύρου βγαίνει από το προηγούμενο σε O(1): βγάλε το πρώτο ψηφίο, ολίσθησε, πρόσθεσε το νέο. Γράμματα συγκρίνονται μόνο όταν τα hash συμπίπτουν: **${total(RK, "hashes")} συγκρίσεις hash** και ${total(RK)} γραμμάτων.`,
      ],
      what: "Πάτα **Εκτέλεση**. Οι μωβ κύβοι είναι το παράθυρο του hash· οι μωβ υποδοχές στη ράγα απορρίφθηκαν μόνο με το hash, χωρίς να διαβαστεί ούτε ένα γράμμα.",
      why: "Στην πράξη οι αριθμοί θα γίνονταν τεράστιοι, οπότε κρατάμε το υπόλοιπο της διαίρεσης με έναν μεγάλο πρώτο. Τότε δύο διαφορετικά παράθυρα μπορεί να έχουν ίδιο hash, άρα ο έλεγχος γραμμάτων είναι υποχρεωτικός.",
      observe: "Αναμενόμενο O(n + m). Χειρότερο O(n·m), αν πολλά παράθυρα συμπίπτουν στο hash.",
      callout: {
        title: "Interview",
        text: "Το Rabin–Karp λάμπει όταν ψάχνεις πολλά μοτίβα ίδιου μήκους ταυτόχρονα (ένα σύνολο από hash) ή επαναλαμβανόμενες υποσυμβολοσειρές.",
      },
    }),
  },
  {
    id: "no-second-look",
    title: "Μην ξανακοιτάς",
    kind: "kmp",
    view: () => ({
      title: "Μην ξανακοιτάς",
      badge: "Πιο γρήγορα",
      body: [
        `Στην πρώτη αποτυχία είχαν ήδη ταιριάξει τα «${PATTERN.slice(0, missJ)}», άρα το κείμενο εκεί ήταν γνωστό. Η θέση 1 δεν μπορούσε ποτέ να πετύχει: ξεκινά με ${TEXT[1]}.`,
        `Το «${PATTERN.slice(0, LPS[missJ - 1])}» στο τέλος του «${PATTERN.slice(0, missJ)}» είναι και αρχή του μοτίβου. Έτσι το μοτίβο **πηδά +${missJ - LPS[missJ - 1]}** και συνεχίζει από το j = ${LPS[missJ - 1]}: **${total(KMP)} συγκρίσεις** αντί για ${total(STORY)}. Αυτή είναι η ιδέα του KMP, του επόμενου μαθήματος.`,
      ],
      what: "Πάτα **Εκτέλεση**. Ο δείκτης του κειμένου δεν γυρίζει ποτέ πίσω· οι μπλε κύβοι είναι «ήδη γνωστοί» και δεν συγκρίνονται ξανά. Η υποδοχή 1 δεν δοκιμάζεται καθόλου.",
      why: `Ο πίνακας «ήδη γνωστών» [${LPS.join(", ")}] εξαρτάται μόνο από το μοτίβο και φτιάχνεται μία φορά, σε O(m).`,
      observe:
        "Κάθε σύγκριση είτε προχωρά τον δείκτη του κειμένου είτε σπρώχνει το μοτίβο μπροστά: το πολύ 2n συγκρίσεις.",
      callout: {
        title: "Κόστος",
        text: "Naive O(n·m) · Rabin–Karp αναμενόμενο O(n + m) · KMP O(n + m) πάντα, με O(m) μνήμη.",
      },
    }),
  },
];

const fullRun = (r: MatchRun, kind: PMKind): PMCtx => {
  const last = r.trace[r.trace.length - 1];
  return {
    kind,
    idle: last.state,
    micro: r.trace,
    counters: last.counters ?? {},
    note: last.message,
  };
};

/** Execution context of step `k`. */
export function pmCtx(k: number): PMCtx {
  const def = PM_STEPS[k];
  if (def.kind === "worst") return fullRun(WORST, "worst");
  if (def.kind === "rk") return fullRun(RK, "rk");
  if (def.kind === "kmp") return fullRun(KMP, "kmp");
  const [a, b] = def.span!;
  const micro = STORY.trace.slice(a, b + 1);
  const last = micro[micro.length - 1];
  return {
    kind: def.kind,
    idle: last.state,
    micro: micro.length > 1 ? micro : [],
    counters: last.counters ?? {},
    note: last.message,
  };
}

export function pmSearchText(): { title: string; text: string }[] {
  return PM_STEPS.map((s, k) => {
    const v = s.view(pmCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}

export const CODE_PREFIX: Record<PMKind, string> = {
  naive: "bf",
  worst: "bf",
  rk: "rk",
  kmp: "kmp",
};
export const STORY_TRACE = STORY.trace;
export const RUNS = { story: STORY, worst: WORST, rk: RK, kmp: KMP };
