/**
 * Visual story of "Collision Handling": the stock table of the previous lesson
 * (tea 0, fig 4, egg 5) and a fourth product, ham, that also needs bucket 4.
 * Steps 2–4 are slices of one run with chains, steps 5–7 and 9 of one run with
 * linear probing, step 8 repeats the removal the wrong way, and step 10 loads
 * 32 buckets with random keys and measures a search from every one of them.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  loadProfile,
  longestRun,
  meanCosts,
  randomKeys,
  traceChain,
  traceProbe,
  type ChainState,
  type CHState,
  type ProbeState,
} from "@/lib/algorithms/collision-handling/collisions";
import type { HTOp } from "@/lib/algorithms/hash-tables/table";
import type { Trace } from "@/lib/trace/types";

export type CHKind =
  | "clash"
  | "chain"
  | "walk"
  | "cut"
  | "probe"
  | "follow"
  | "wrap"
  | "trap"
  | "tomb"
  | "load"
  | "recap";

const put = (key: string, value: number): HTOp => ({ kind: "put", key, value });
const get = (key: string): HTOp => ({ kind: "get", key });
const remove = (key: string): HTOp => ({ kind: "remove", key });

export const START: HTOp[] = [put("fig", 12), put("tea", 28), put("egg", 18)];
const CHAINS0 = traceChain(START).after.chains;
const SLOTS0 = traceProbe(START).after.slots;

export const CHAIN_OPS: HTOp[] = [
  put("ham", 40),
  put("pea", 9),
  get("pea"),
  get("plum"),
  remove("ham"),
];
export const PROBE_OPS: HTOp[] = [
  put("ham", 40),
  get("ham"),
  get("pea"),
  put("pea", 9),
  put("gin", 6),
  remove("ham"),
  get("pea"),
  put("rye", 15),
];
/** table just before ham is removed */
const CROWDED = traceProbe(PROBE_OPS.slice(0, 5), SLOTS0).after.slots;

export const RUNS = {
  chain: traceChain(CHAIN_OPS, CHAINS0),
  probe: traceProbe(PROBE_OPS, SLOTS0),
  trap: traceProbe([remove("ham"), get("pea")], CROWDED, { naive: true }),
};
type RunName = keyof typeof RUNS;

const endOf = (run: RunName, n: number) =>
  (RUNS[run].trace as Trace<CHState>).findLastIndex((t) => t.state.n === n);
const looksOf = (run: RunName, n: number) => RUNS[run].trace[endOf(run, n)].counters!.look;

/** 32 buckets for the stage, 1,024 for the table */
export const STAGE_M = 32;
const STAGE_KEYS = randomKeys(29, 1);
export const LOADS = [8, 16, 24, 29].map((n) => {
  const profile = loadProfile(STAGE_KEYS.slice(0, n), STAGE_M);
  return {
    n,
    percent: Math.round((100 * n) / STAGE_M),
    profile,
    chainMax: Math.max(...profile.chain),
    probeMax: Math.max(...profile.probe),
    run: longestRun(profile.taken),
  };
});
export const TABLE_M = 1024;
export const COSTS = [0.25, 0.5, 0.75, 0.9].map((load) => ({
  load,
  ...meanCosts(load, TABLE_M, 6),
}));
export const num = (x: number) =>
  x.toLocaleString("el-GR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const LAST = LOADS[LOADS.length - 1];

export interface CHCtx {
  kind: CHKind;
  idle: CHState;
  micro: Trace<CHState>;
  loads?: typeof LOADS;
  counters: Record<string, number>;
  line: string;
  note?: string;
}

export interface CHStep {
  id: string;
  title: string;
  kind: CHKind;
  run: RunName;
  from?: number;
  to?: number;
  view(ctx: CHCtx): StepView;
}

export const CH_STEPS: CHStep[] = [
  {
    id: "clash",
    title: "Δύο κλειδιά, ένας κάδος",
    kind: "clash",
    run: "probe",
    view: () => ({
      title: "Δύο κλειδιά, ένας κάδος",
      badge: "Σύγκρουση",
      body: [
        "Συνεχίζουμε από το προηγούμενο μάθημα. Ήρθαν 40 «ham», το hash δίνει κάδο 4, και εκεί είναι ήδη το «fig».",
        "Πρέπει να χωρέσουν **και τα δύο**, και μετά να μπορούμε να τα ξαναβρούμε. Υπάρχουν δύο οικογένειες λύσεων.",
      ],
      what: "Πίσω, το κλειδί που ζητά θέση, πάνω από τον κάδο του. Μπροστά, ο πίνακας με τους οκτώ κάδους.",
      why: "Τα δυνατά κλειδιά είναι πολύ περισσότερα από τους κάδους. Καμία hash function δεν μπορεί να το αλλάξει, άρα κάθε hash table χρειάζεται σχέδιο για τις συγκρούσεις.",
      observe:
        "Πέντε κάδοι είναι άδειοι. Το πρόβλημα δεν είναι ο χώρος, είναι ότι ο **συγκεκριμένος** κάδος είναι πιασμένος.",
      callout: {
        title: "Δύο απαντήσεις",
        text: "Αλυσίδες (separate chaining): ο κάδος χωρά πολλά. Ανοιχτή διευθυνσιοδότηση (open addressing): το κλειδί βρίσκει άλλον κάδο.",
      },
    }),
  },
  {
    id: "chain",
    title: "Αλυσίδα από τον κάδο",
    kind: "chain",
    run: "chain",
    from: 0,
    to: endOf("chain", 0),
    view: () => ({
      title: "Αλυσίδα από τον κάδο",
      badge: "Chaining: put",
      body: [
        "Πρώτη λύση: κάθε κάδος κρατά έναν **δείκτη** στην αρχή μιας μικρής συνδεδεμένης λίστας. Όσα κλειδιά συγκρούονται μπαίνουν στην ίδια λίστα.",
        "Το «ham» συγκρίνεται με το «fig», δεν είναι το ίδιο, και μπαίνει μετά από αυτό.",
      ],
      what: "Πάτα **Εκτέλεση**: από τον κάδο 4 κατεβαίνει μια αλυσίδα, και ο νέος κόμβος συνδέεται στο τέλος της.",
      why: "Διατρέχουμε πρώτα την αλυσίδα επειδή το κλειδί μπορεί να υπάρχει ήδη. Τότε αλλάζουμε την τιμή του και δεν προσθέτουμε δεύτερο κόμβο.",
      observe:
        "Ο πίνακας δεν έχει πια ζεύγη μέσα του, μόνο δείκτες. Η πλάγια γραμμή σημαίνει null: καμία αλυσίδα.",
    }),
  },
  {
    id: "walk",
    title: "Ψάξιμο στην αλυσίδα",
    kind: "walk",
    run: "chain",
    from: endOf("chain", 0),
    to: endOf("chain", 2),
    view: (c) => ({
      title: "Ψάξιμο στην αλυσίδα",
      badge: "Chaining: get",
      body: [
        "Και το «pea» δίνει κάδο 4. Μπαίνει τρίτο. Για να το ξαναβρούμε: hash, κάδος 4, και μετά κόμβο κόμβο.",
        `Χρειάστηκαν ${c.counters.cmp} συγκρίσεις. Τα «tea» και «egg» δεν τα κοίταξε κανείς, είναι σε άλλους κάδους.`,
      ],
      what: "Πάτα **Εκτέλεση**: πρώτα μπαίνει το «pea», μετά το ψάχνουμε περνώντας από τα «fig» και «ham».",
      why: "Το hash μας γλιτώνει από όλους τους άλλους κάδους. Μένει μόνο να ξεχωρίσουμε τα λίγα κλειδιά που συγκρούστηκαν.",
      observe:
        "Το κόστος είναι 1 για τον κάδο, συν το μήκος της αλυσίδας του. Όσο οι αλυσίδες μένουν κοντές, είναι O(1).",
    }),
  },
  {
    id: "cut",
    title: "Αποτυχία και διαγραφή",
    kind: "cut",
    run: "chain",
    from: endOf("chain", 2),
    to: endOf("chain", 4),
    view: () => ({
      title: "Αποτυχία και διαγραφή",
      badge: "Chaining: remove",
      body: [
        "Το «plum» δίνει κι αυτό κάδο 4, αλλά δεν υπάρχει. Για να το πούμε με σιγουριά, περνάμε **όλη** την αλυσίδα.",
        "Η διαγραφή του «ham» είναι διαγραφή από συνδεδεμένη λίστα: ο δείκτης του «fig» πάει κατευθείαν στο «pea».",
      ],
      what: "Πάτα **Εκτέλεση**: μια αναζήτηση που φτάνει στο τέλος, και μετά ένας κόμβος που φεύγει από τη μέση.",
      why: "Ο κόμβος δεν έχει γείτονες στη μνήμη που να εξαρτώνται από αυτόν. Αρκεί να αλλάξει ένας δείκτης.",
      observe:
        "Κράτα το αυτό στο μυαλό σου. Στη δεύτερη οικογένεια, η διαγραφή είναι το δύσκολο σημείο.",
    }),
  },
  {
    id: "probe",
    title: "Ο επόμενος ελεύθερος",
    kind: "probe",
    run: "probe",
    from: 0,
    to: endOf("probe", 0),
    view: (c) => ({
      title: "Ο επόμενος ελεύθερος",
      badge: "Probing: put",
      body: [
        "Δεύτερη λύση: κάθε κάδος χωρά **ένα** ζεύγος, χωρίς δείκτες. Αν είναι πιασμένος, δοκιμάζεις τον επόμενο, και τον επόμενο. Αυτό λέγεται **linear probing**.",
        `Το «ham» θέλει τον 4. Πιασμένος. Ο 5 έχει το «egg». Ο 6 είναι άδειος, και μπαίνει εκεί, με ${c.counters.look} ματιές.`,
      ],
      what: "Πάτα **Εκτέλεση**: το κλειδί περπατά πάνω από τους κάδους, και οι αριθμοί δείχνουν τη σειρά που τους κοίταξε.",
      why: "Όλα τα ζεύγη μένουν μέσα στον ίδιο πίνακα. Οι διαδοχικοί κάδοι είναι δίπλα δίπλα στη μνήμη, κάτι που αρέσει στην cache.",
      observe:
        "Ο αριθμός πάνω σε κάθε κύβο είναι ο κάδος που του έδωσε το hash. Το «ham» γράφει 4 αλλά κάθεται στον 6: είναι **μετατοπισμένο**.",
    }),
  },
  {
    id: "follow",
    title: "Ακολούθησε τον ίδιο δρόμο",
    kind: "follow",
    run: "probe",
    from: endOf("probe", 0),
    to: endOf("probe", 2),
    view: () => ({
      title: "Ακολούθησε τον ίδιο δρόμο",
      badge: "Probing: get",
      body: [
        "Η αναζήτηση κάνει ακριβώς τα βήματα της εισαγωγής. Για το «ham»: 4, 5, 6, βρέθηκε.",
        `Για το «pea», που δεν υπάρχει: 4, 5, 6, και ο 7 είναι **άδειος**. Αν είχε μπει ποτέ, θα είχε σταματήσει εκεί. Άρα δεν υπάρχει, με ${looksOf("probe", 2)} ματιές.`,
      ],
      what: "Πάτα **Εκτέλεση**: δύο αναζητήσεις από τον ίδιο κάδο, μία πετυχημένη και μία όχι.",
      why: "Ο άδειος κάδος είναι το σήμα «σταμάτα». Χωρίς αυτό, μια αποτυχημένη αναζήτηση θα γύριζε όλον τον πίνακα.",
      observe:
        "Η αποτυχία στοίχισε περισσότερο από την επιτυχία. Και πέρασε από το «egg», που έχει άλλο hash: στο probing μπλέκονται και κλειδιά **διαφορετικών** κάδων.",
    }),
  },
  {
    id: "wrap",
    title: "Γύρω από την άκρη",
    kind: "wrap",
    run: "probe",
    from: endOf("probe", 2),
    to: endOf("probe", 4),
    view: (c) => ({
      title: "Γύρω από την άκρη",
      badge: "Συσσώρευση",
      body: [
        "Το «pea» μπαίνει στον 7. Μετά έρχεται το «gin», πάλι με κάδο 4: κοιτά 4, 5, 6, 7, και **συνεχίζει από την αρχή**, στους 0 και 1.",
        `Χρειάστηκαν ${c.counters.look} ματιές για μία εισαγωγή, σε πίνακα με 8 κάδους.`,
      ],
      what: "Πάτα **Εκτέλεση**: στο τέλος του πίνακα το κλειδί περνά στην αρχή, με (i + 1) mod 8, όπως στον κυκλικό buffer.",
      why: "Όσο μεγαλώνει μια συνεχόμενη ομάδα, τόσο πιο πιθανό είναι το επόμενο κλειδί να πέσει μέσα της, και να τη μεγαλώσει κι άλλο. Αυτό λέγεται **primary clustering**.",
      observe:
        "Οι κάδοι από τον 4 ως τον 1 έγιναν μία ενιαία ομάδα έξι κλειδιών. Και το «tea», που δεν συγκρούστηκε ποτέ με κανέναν, είναι πια μέσα της.",
    }),
  },
  {
    id: "trap",
    title: "Η παγίδα της διαγραφής",
    kind: "trap",
    run: "trap",
    view: () => ({
      title: "Η παγίδα της διαγραφής",
      badge: "Λάθος",
      body: [
        "Διαγράφουμε το «ham» και αφήνουμε τον κάδο 6 άδειο. Φαίνεται λογικό.",
        "Ψάχνουμε το «pea»: 4, 5, ο 6 είναι άδειος, σταματάμε. Απάντηση «δεν υπάρχει». Όμως το «pea» **είναι** στον πίνακα, στον κάδο 7.",
      ],
      what: "Πάτα **Εκτέλεση**: η διαγραφή ανοίγει μια τρύπα, και η αναζήτηση σταματά πάνω της.",
      why: "Ο άδειος κάδος σημαίνει «κανείς δεν πέρασε από εδώ». Μετά τη διαγραφή αυτό είναι ψέμα: το «pea» πέρασε, όταν ο 6 ήταν πιασμένος.",
      observe:
        "Δεν βγαίνει κανένα σφάλμα. Το πρόγραμμα απλώς χάνει δεδομένα, και μόνο για κάποια κλειδιά. Τέτοια bugs βρίσκονται δύσκολα.",
    }),
  },
  {
    id: "tomb",
    title: "Ταφόπλακα αντί για κενό",
    kind: "tomb",
    run: "probe",
    from: endOf("probe", 4),
    to: endOf("probe", 7),
    view: () => ({
      title: "Ταφόπλακα αντί για κενό",
      badge: "Probing: remove",
      body: [
        "Στη θέση του «ham» αφήνουμε ένα σημάδι, την **ταφόπλακα** (tombstone): «κάποιος ήταν εδώ, συνέχισε». Τώρα το «pea» βρίσκεται.",
        "Μια νέα εισαγωγή μπορεί να την ξαναχρησιμοποιήσει. Το «rye» θέλει τον κάδο 6 και μπαίνει εκεί, αφού πρώτα βεβαιωθούμε ότι δεν υπάρχει πιο πέρα.",
      ],
      what: "Πάτα **Εκτέλεση**: διαγραφή με σημάδι, αναζήτηση που περνά από πάνω του, εισαγωγή που το παίρνει.",
      why: "Η αναζήτηση χρειάζεται να ξεχωρίζει το «ποτέ δεν χρησιμοποιήθηκε» από το «άδειασε». Δύο διαφορετικές καταστάσεις, δύο διαφορετικά σημάδια.",
      observe:
        "Οι ταφόπλακες κοστίζουν: κάθε αναζήτηση τις προσπερνά σαν γεμάτους κάδους. Όταν μαζευτούν πολλές, ο πίνακας ξαναχτίζεται.",
    }),
  },
  {
    id: "load",
    title: "Πόσο γεμάτος αντέχει",
    kind: "load",
    run: "probe",
    view: () => ({
      title: "Πόσο γεμάτος αντέχει",
      badge: "Load factor",
      body: [
        `Τα ίδια τυχαία κλειδιά, σε ${STAGE_M} κάδους, με τους δύο τρόπους. Κάθε στήλη: πόσες θέσεις κοιτά μια **αποτυχημένη** αναζήτηση που ξεκινά από εκεί.`,
        `Στο ${LAST.percent}% η μεγαλύτερη αλυσίδα έχει ${LAST.chainMax} κόμβους, ενώ το probing φτάνει τις ${LAST.probeMax} ματιές.`,
      ],
      what: "Πάτα **Εκτέλεση**: ο πίνακας γεμίζει από 25% έως 91%. Πίσω το probing, μπροστά οι αλυσίδες.",
      why: "Οι αλυσίδες μεγαλώνουν η καθεμία μόνη της. Στο probing οι ομάδες ενώνονται μεταξύ τους, και μια ένωση μακραίνει τον δρόμο για όλους όσοι ξεκινούν πριν από αυτήν.",
      observe: `Το σχήμα του πριονιού: όσο πιο νωρίς σε μια ομάδα ξεκινάς, τόσο πιο μακριά είναι ο άδειος κάδος. Στο πάνελ, μέσοι όροι για ${TABLE_M.toLocaleString("el-GR")} κάδους.`,
      callout: {
        title: "Load factor",
        text: "Κλειδιά δια κάδους, n / m. Οι αλυσίδες αντέχουν ως το 1 περίπου. Το linear probing θέλει να μένει κάτω από τα δύο τρίτα.",
      },
    }),
  },
  {
    id: "recap",
    title: "Ποιον τρόπο να διαλέξεις",
    kind: "recap",
    run: "chain",
    view: () => ({
      title: "Ποιον τρόπο να διαλέξεις",
      badge: "Σύνοψη",
      body: [
        "**Αλυσίδες**: απλή διαγραφή, αντέχουν σε γεμάτο πίνακα, αλλά κάθε κόμβος είναι ξεχωριστό αντικείμενο στη μνήμη. Έτσι δουλεύει το `HashMap` της Java.",
        "**Probing**: συμπαγές και φιλικό στην cache, αλλά θέλει αραιό πίνακα και προσοχή στη διαγραφή. Ανοιχτή διευθυνσιοδότηση χρησιμοποιούν το `dict` της Python και το `IdentityHashMap` της Java.",
      ],
      what: "Στο πάνελ, η σύγκριση των δύο. Στη σκηνή, ο πίνακας με τις αλυσίδες όπως τον αφήσαμε.",
      why: "Και στις δύο, η ταχύτητα εξαρτάται από το πόσο γεμάτος είναι ο πίνακας. Καμία δεν μένει O(1) αν τα κλειδιά αυξάνονται και οι κάδοι όχι.",
      observe: "Η χειρότερη περίπτωση μένει O(n) και στις δύο: όλα τα κλειδιά στον ίδιο κάδο.",
      callout: {
        title: "Στο επόμενο μάθημα",
        text: "Ο πίνακας μεγαλώνει πριν γεμίσει, και κάθε κλειδί υπολογίζει από την αρχή τον κάδο του.",
      },
    }),
  },
];

/** Execution context of step `k`. */
export function chCtx(k: number): CHCtx {
  const def = CH_STEPS[k];
  const run = RUNS[def.run];
  if (def.kind === "clash") {
    // the request stands over its bucket, which turns out to be taken
    const t = RUNS.probe.trace.find((f) => f.state.look === "other")!;
    return { kind: def.kind, idle: t.state, micro: [], counters: {}, line: "pp-home" };
  }
  if (def.kind === "recap") {
    const { chains } = RUNS.chain.after as ChainState;
    return {
      kind: def.kind,
      idle: { mode: "chain", chains },
      micro: [],
      counters: {},
      line: "cg-begin",
    };
  }
  if (def.kind === "load") {
    const idle: ProbeState = { ...RUNS.probe.before };
    const micro = LOADS.map((l) => ({
      state: idle,
      line: "pg-next",
      message: `${l.n} κλειδιά σε ${STAGE_M} κάδους (${l.percent}%): το πολύ ${l.chainMax} ${l.chainMax === 1 ? "κόμβος" : "κόμβοι"} σε αλυσίδα, το πολύ ${l.probeMax} ματιές με probing. Μεγαλύτερη ομάδα: ${l.run} κάδοι.`,
    }));
    const last = micro[micro.length - 1];
    return {
      kind: def.kind,
      idle,
      loads: LOADS,
      micro,
      counters: {},
      line: last.line,
      note: last.message,
    };
  }
  const trace = run.trace as Trace<CHState>;
  const micro = trace.slice(def.from ?? 0, (def.to ?? trace.length - 1) + 1);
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

/** prefix of a full code label (pp-set → pp) */
export const prefixOf = (line: string) => line.split("-")[0];

export function chSearchText(): { title: string; text: string }[] {
  return CH_STEPS.map((s, k) => {
    const v = s.view(chCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}
