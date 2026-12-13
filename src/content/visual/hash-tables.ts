/**
 * Visual story of "Hash Tables": a small stock list (product → pieces) kept in
 * eight buckets. Steps 3–8 and 10 are slices of one run of nine requests plus a
 * tenth that collides; step 2 searches the same entries as a plain list, and
 * step 9 sends 24 words through four hash functions.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  BUCKETS,
  distribute,
  HASHES,
  spread,
  traceListFind,
  traceTable,
  type Entry,
  type HashName,
  type HTOp,
  type HTState,
} from "@/lib/algorithms/hash-tables/table";
import type { Trace } from "@/lib/trace/types";

export type HTKind =
  | "intro"
  | "list"
  | "hash"
  | "store"
  | "more"
  | "hit"
  | "miss"
  | "change"
  | "quality"
  | "clash"
  | "recap";

export const OPS: HTOp[] = [
  { kind: "put", key: "fig", value: 12 },
  { kind: "put", key: "tea", value: 30 },
  { kind: "put", key: "jam", value: 25 },
  { kind: "put", key: "egg", value: 18 },
  { kind: "get", key: "egg" },
  { kind: "get", key: "oat" },
  { kind: "get", key: "ham" },
  { kind: "put", key: "tea", value: 28 },
  { kind: "remove", key: "jam" },
  { kind: "put", key: "ham", value: 40 },
];
export const STOCK: Entry[] = OPS.slice(0, 4).map((o) => ({
  key: o.key,
  value: (o as { value: number }).value,
}));
export const RUNS = {
  main: traceTable(OPS, { spell: [0] }),
  list: traceListFind(STOCK, "egg"),
};

/** trace index of the last frame of request n, and of its first frame with a given line */
const endOf = (n: number) => RUNS.main.trace.findLastIndex((t) => t.state.n === n);
const HASHED = RUNS.main.trace.findIndex((t) => t.line === "hs-ret");

/** 24 short words, chosen with many anagrams among them */
export const WORDS =
  "dog god tea eat ate felt left mane name team meat star rats ring grin now won own bat tab care race low owl".split(
    " ",
  );
export const FNS: { fn: HashName; line: string; message: string }[] = [
  {
    fn: "length",
    line: "ln-end",
    message: "Με το μήκος, όλες οι λέξεις πέφτουν σε δύο κάδους. Οι άλλοι έξι μένουν άδειοι.",
  },
  {
    fn: "first",
    line: "fi-end",
    message: "Με το πρώτο γράμμα, οι λέξεις που αρχίζουν ίδια πάνε μαζί.",
  },
  {
    fn: "sum",
    line: "su-end",
    message:
      "Με το άθροισμα, η σειρά των γραμμάτων δεν μετρά: tea, eat και ate έχουν το ίδιο hash.",
  },
  {
    fn: "poly",
    line: "hs-loop",
    message: "Με 31 · h + κωδικός μετρά και η θέση κάθε γράμματος. Γεμίζουν και οι οκτώ κάδοι.",
  },
];
export const PILES = Object.fromEntries(
  FNS.map(({ fn }) => [fn, spread(distribute(WORDS, fn))]),
) as Record<HashName, ReturnType<typeof spread>>;

/** 1,000 real keys user0 … user999 in 1,024 buckets */
export const BIG = { n: 1000, m: 1024 };
const USERS = Array.from({ length: BIG.n }, (_, i) => `user${i}`);
export const BIG_STATS = FNS.map(({ fn }) => ({
  fn,
  name: HASHES[fn].name,
  ...spread(distribute(USERS, fn, BIG.m)),
}));
export const num = (x: number) => x.toLocaleString("el-GR", { maximumFractionDigits: 1 });
const big = (fn: HashName) => BIG_STATS.find((s) => s.fn === fn)!;

export interface HTCtx {
  kind: HTKind;
  idle: HTState;
  micro: Trace<HTState>;
  /** hash function shown by each frame of the quality step */
  fns?: typeof FNS;
  counters: Record<string, number>;
  line: string;
  note?: string;
}

export interface HTStep {
  id: string;
  title: string;
  kind: HTKind;
  run: keyof typeof RUNS;
  from?: number;
  to?: number;
  view(ctx: HTCtx): StepView;
}

export const HT_STEPS: HTStep[] = [
  {
    id: "problem",
    title: "Βρες χωρίς να ψάξεις",
    kind: "intro",
    run: "main",
    view: () => ({
      title: "Βρες χωρίς να ψάξεις",
      badge: "Πρόβλημα",
      body: [
        "Ένας πίνακας σου δίνει αμέσως το κελί 4. Στην πράξη όμως δεν ρωτάς με αριθμό θέσης, ρωτάς με **όνομα**: πόσα τεμάχια «fig» έχει η αποθήκη;",
        `Ένα hash table δίνει στα ονόματα την ταχύτητα της θέσης. Ξεκινά από έναν απλό πίνακα. Τα κελιά του λέγονται **κάδοι** (buckets), και εδώ είναι ${BUCKETS}.`,
      ],
      what: "Πίσω, οι οκτώ άδειοι κάδοι, 0 έως 7. Μπροστά, η πλάκα HASH: εκεί το κλειδί θα γίνει αριθμός, και ο αριθμός κάδος.",
      why: "Η θέση σε πίνακα υπολογίζεται με μία πράξη, γι' αυτό η πρόσβαση είναι O(1). Μένει να βρούμε τρόπο να πάμε από το όνομα στη θέση.",
      observe:
        "Αποθηκεύουμε ζεύγη: **κλειδί** (το προϊόν) και **τιμή** (τα τεμάχια). Με το κλειδί ψάχνουμε, την τιμή θέλουμε.",
    }),
  },
  {
    id: "list",
    title: "Αν ήταν απλή λίστα",
    kind: "list",
    run: "list",
    view: (c) => ({
      title: "Αν ήταν απλή λίστα",
      badge: "O(n)",
      body: [
        "Τέσσερα προϊόντα, με τη σειρά που ήρθαν. Για να βρεις το «egg», συγκρίνεις ένα ένα τα κλειδιά από την αρχή.",
        `Χρειάστηκαν ${c.counters.cmp} συγκρίσεις. Με ένα εκατομμύριο προϊόντα, μπορεί να χρειαστούν ένα εκατομμύριο.`,
      ],
      what: "Πάτα **Εκτέλεση**: η σύγκριση προχωρά από κελί σε κελί μέχρι να βρει το ίδιο κλειδί.",
      why: "Η θέση ενός προϊόντος στη λίστα εξαρτάται από το πότε μπήκε. Το όνομά του δεν σου λέει τίποτα για το πού βρίσκεται.",
      observe:
        "Για ένα προϊόν που **δεν** υπάρχει, η λίστα είναι ακόμη χειρότερη: πρέπει να κοιτάξεις όλα τα στοιχεία.",
    }),
  },
  {
    id: "hash",
    title: "Από κλειδί σε αριθμό",
    kind: "hash",
    run: "main",
    from: 0,
    to: HASHED,
    view: (c) => ({
      title: "Από κλειδί σε αριθμό",
      badge: "Hash function",
      body: [
        "Μια **hash function** είναι μια σταθερή συνταγή που κάνει ένα κλειδί αριθμό. Εδώ: ξεκίνα από 0, και για κάθε γράμμα πολλαπλασίασε με 31 και πρόσθεσε τον κωδικό του.",
        `Για το «fig»: 102, μετά 31 · 102 + 105 = 3267, μετά 31 · 3267 + 103 = **${c.idle.h}**. Είναι η ίδια τιμή που δίνει στη Java το "fig".hashCode().`,
      ],
      what: "Πάτα **Εκτέλεση**: κάθε γράμμα με τον κωδικό του πάνω, και δίπλα το h που μεγαλώνει.",
      why: "Ο πολλαπλασιασμός με 31 κάνει τη **θέση** κάθε γράμματος να μετρά. Με σκέτο άθροισμα, το «tea» και το «eat» θα έδιναν τον ίδιο αριθμό.",
      observe:
        "Δεν κοιτάξαμε κανέναν κάδο ακόμη. Το κόστος εξαρτάται από το μήκος του κλειδιού, όχι από το πόσα κλειδιά έχει ο πίνακας.",
      callout: {
        title: "Ο κανόνας",
        text: "Το ίδιο κλειδί δίνει πάντα το ίδιο hash. Τίποτα τυχαίο, τίποτα που να αλλάζει όσο το κλειδί είναι στον πίνακα.",
      },
    }),
  },
  {
    id: "store",
    title: "Από αριθμό σε κάδο",
    kind: "store",
    run: "main",
    from: HASHED,
    to: endOf(0),
    view: (c) => ({
      title: "Από αριθμό σε κάδο",
      badge: "put",
      body: [
        `Κάδος ${c.idle.h} δεν υπάρχει. Κρατάμε το **υπόλοιπο** της διαίρεσης με το πλήθος των κάδων: ${c.idle.h} mod ${BUCKETS} = ${c.idle.bucket}.`,
        `Το «fig» πηγαίνει κατευθείαν στον κάδο ${c.idle.bucket}. Κανένας άλλος δεν ανοίχτηκε.`,
      ],
      what: `Πάτα **Εκτέλεση**: από το υπόλοιπο ξεκινά μια διαδρομή που καταλήγει σε έναν μόνο κάδο.`,
      why: `Το υπόλοιπο με το ${BUCKETS} είναι πάντα από 0 έως ${BUCKETS - 1}, όσο μεγάλο κι αν είναι το hash. Άρα κάθε κλειδί έχει έγκυρο κάδο.`,
      observe:
        "Στον κάδο μπαίνει **και το κλειδί**, όχι μόνο η τιμή. Σε λίγο θα φανεί γιατί το χρειαζόμαστε.",
    }),
  },
  {
    id: "more",
    title: "Κι άλλα κλειδιά",
    kind: "more",
    run: "main",
    from: endOf(0),
    to: endOf(3),
    view: () => ({
      title: "Κι άλλα κλειδιά",
      badge: "put",
      body: [
        "Το ίδιο για «tea», «jam» και «egg»: hash, υπόλοιπο, ένας κάδος. Πηγαίνουν στους 0, 6 και 5.",
        "Οι κάδοι γεμίζουν **χωρίς σειρά**: ούτε αλφαβητικά, ούτε με τη σειρά που ήρθαν.",
      ],
      what: "Πάτα **Εκτέλεση**: τρεις εισαγωγές, η καθεμία με τη δική της διαδρομή.",
      why: "Μια καλή hash function σκορπίζει τα κλειδιά σαν στην τύχη. Αυτό τα κρατά μακριά το ένα από το άλλο, αλλά χάνεται κάθε σειρά.",
      observe:
        "Αν διαβάσεις τους κάδους από το 0, βλέπεις tea, fig, egg, jam. Γι' αυτό ένα `HashMap` δεν υπόσχεται σειρά όταν το διατρέχεις.",
    }),
  },
  {
    id: "hit",
    title: "Αναζήτηση με μία ματιά",
    kind: "hit",
    run: "main",
    from: endOf(3),
    to: endOf(4),
    view: (c) => ({
      title: "Αναζήτηση με μία ματιά",
      badge: "get",
      body: [
        `Πόσα «egg» έχουμε; Η ίδια συνταγή δίνει τον ίδιο αριθμό, άρα τον ίδιο κάδο: ${c.idle.bucket}. Τον ανοίγουμε, το κλειδί ταιριάζει, η απάντηση είναι 18.`,
        `Ένας κάδος, μία σύγκριση. Στη λίστα ήταν ${RUNS.list.trace.at(-1)!.counters!.cmp}.`,
      ],
      what: "Πάτα **Εκτέλεση**: η διαδρομή οδηγεί εκεί ακριβώς όπου είχε μπει το «egg».",
      why: "Δεν ψάχνουμε το κλειδί, **υπολογίζουμε** πού είναι. Ο υπολογισμός δεν αλλάζει όσα κλειδιά κι αν μπουν.",
      observe:
        "Τα γράμματα του κλειδιού διαβάζονται σε κάθε πράξη. Για κλειδιά με λογικό μήκος αυτό μετρά ως σταθερό κόστος.",
      callout: {
        title: "Κόστος",
        text: "O(1) κατά μέσο όρο για εισαγωγή, αναζήτηση και διαγραφή. Το «κατά μέσο όρο» έχει σημασία, και θα το δούμε στο βήμα 10.",
      },
    }),
  },
  {
    id: "miss",
    title: "Κλειδί που δεν υπάρχει",
    kind: "miss",
    run: "main",
    from: endOf(4),
    to: endOf(6),
    view: () => ({
      title: "Κλειδί που δεν υπάρχει",
      badge: "get",
      body: [
        "Το «oat» δίνει κάδο 2, και είναι άδειος. Αν υπήρχε, θα ήταν **μόνο εκεί**. Άρα δεν υπάρχει, και το μάθαμε με μία ματιά.",
        "Το «ham» δίνει κάδο 4, και εκεί **υπάρχει** κάτι: το «fig». Συγκρίνουμε τα κλειδιά, είναι διαφορετικά, άρα ούτε το «ham» υπάρχει.",
      ],
      what: "Πάτα **Εκτέλεση**: πρώτα ο άδειος κάδος, μετά ο κάδος με άλλο κλειδί μέσα.",
      why: "Δύο κλειδιά μπορεί να έχουν τον ίδιο κάδο. Γι' αυτό φυλάμε και το κλειδί: γεμάτος κάδος δεν σημαίνει ότι βρήκαμε αυτό που ζητάμε.",
      observe:
        "Χωρίς τη σύγκριση θα απαντούσαμε ότι έχουμε 12 «ham». Η λίστα για την ίδια ερώτηση θα κοιτούσε και τα τέσσερα στοιχεία.",
    }),
  },
  {
    id: "change",
    title: "Νέα τιμή και διαγραφή",
    kind: "change",
    run: "main",
    from: endOf(6),
    to: endOf(8),
    view: () => ({
      title: "Νέα τιμή και διαγραφή",
      badge: "put, remove",
      body: [
        "Ένα δεύτερο put με «tea» βρίσκει στον κάδο το ίδιο κλειδί. Δεν προσθέτει τίποτα: **αλλάζει την τιμή** από 30 σε 28.",
        "Το remove του «jam» αδειάζει τον κάδο 6. Κανένα άλλο στοιχείο δεν μετακινείται.",
      ],
      what: "Πάτα **Εκτέλεση**: και στις δύο πράξεις, hash, ένας κάδος, μία σύγκριση.",
      why: "Κάθε κλειδί υπάρχει το πολύ μία φορά, επειδή έχει μόνο έναν κάδο όπου μπορεί να βρίσκεται.",
      observe:
        "Στον πίνακα, η διαγραφή από τη μέση μετακινούσε όλα τα επόμενα. Εδώ δεν υπάρχουν «επόμενα», γιατί δεν υπάρχει σειρά.",
    }),
  },
  {
    id: "quality",
    title: "Καλή και κακή συνταγή",
    kind: "quality",
    run: "main",
    view: () => ({
      title: "Καλή και κακή συνταγή",
      badge: "Διασπορά",
      body: [
        `Οι ίδιες ${WORDS.length} λέξεις, τέσσερις hash functions. Όλες είναι **σωστές**: ίδιο κλειδί, ίδιος αριθμός. Δεν είναι όλες **καλές**.`,
        `Με το μήκος, ένας κάδος μαζεύει ${PILES.length.max} λέξεις. Με το άθροισμα ${PILES.sum.max}, γιατί οι αναγραμματισμοί πέφτουν μαζί. Με το πολυώνυμο, το πολύ ${PILES.poly.max}.`,
      ],
      what: "Πάτα **Εκτέλεση**: κάθε λέξη είναι μια πλάκα πάνω στον κάδο της. Η διακεκομμένη γραμμή δείχνει την ιδανική μοιρασιά.",
      why: "Όσο πιο ψηλός ο πύργος, τόσο περισσότερα κλειδιά πρέπει να ξεχωρίσεις μέσα στον ίδιο κάδο. Με κακή διασπορά, το hash table γίνεται πάλι λίστα.",
      observe: `Στο πάνελ, ${num(BIG.n)} κλειδιά user0 … user999 σε ${num(BIG.m)} κάδους: με το άθροισμα ${big("sum").max} κλειδιά στον πιο γεμάτο κάδο, με το πολυώνυμο ${big("poly").max}.`,
    }),
  },
  {
    id: "clash",
    title: "Δύο κλειδιά, ίδιος κάδος",
    kind: "clash",
    run: "main",
    from: endOf(8),
    to: endOf(9),
    view: () => ({
      title: "Δύο κλειδιά, ίδιος κάδος",
      badge: "Σύγκρουση",
      body: [
        "Ήρθαν 40 «ham», και πρέπει να μπουν στον κάδο 4. Εκεί όμως μένει το «fig», που είναι άλλο κλειδί. Αυτό λέγεται **σύγκρουση** (collision).",
        "Τρεις κάδοι γεμάτοι, πέντε άδειοι, και πάλι συγκρούστηκαν. Δεν φταίει η συνταγή.",
      ],
      what: "Πάτα **Εκτέλεση**: η διαδρομή του «ham» καταλήγει σε πιασμένο κάδο.",
      why: `Τα δυνατά κλειδιά είναι άπειρα και οι κάδοι ${BUCKETS}. Κάποια κλειδιά αναγκαστικά μοιράζονται κάδο, με οποιαδήποτε hash function.`,
      observe:
        "Ο πίνακάς μας απλώς αρνείται το δεύτερο κλειδί. Ένα πραγματικό hash table πρέπει να χωρέσει και τα δύο.",
      callout: {
        title: "Στο επόμενο μάθημα",
        text: "Δύο τρόποι να ζήσουν δύο κλειδιά στον ίδιο κάδο: μια αλυσίδα μέσα στον κάδο, ή ο επόμενος ελεύθερος κάδος.",
      },
    }),
  },
  {
    id: "recap",
    title: "Πότε να το διαλέξεις",
    kind: "recap",
    run: "main",
    view: () => ({
      title: "Πότε να το διαλέξεις",
      badge: "Σύνοψη",
      body: [
        "Όταν ρωτάς «υπάρχει αυτό;» ή «ποια τιμή έχει αυτό το κλειδί;», το hash table είναι η πρώτη επιλογή.",
        "Όταν ρωτάς για **σειρά**, δεν βοηθά: το μικρότερο κλειδί, όσα είναι από Α έως Μ, το αμέσως επόμενο. Εκεί θέλεις ταξινομημένη δομή.",
      ],
      what: "Στο πάνελ, το κόστος κάθε πράξης σε λίστα, ταξινομημένο πίνακα και hash table.",
      why: "Το hash αγοράζει ταχύτητα με δύο πράγματα: κάδους που μένουν άδειοι, και τη σειρά των κλειδιών.",
      observe:
        "Στη Java: `HashMap` για ζεύγη, `HashSet` για σκέτα κλειδιά. Και τα δύο βασίζονται στις `hashCode` και `equals` του κλειδιού.",
      callout: {
        title: "Στις συνεντεύξεις",
        text: "Two Sum, Group Anagrams, First Unique Character, Subarray Sum Equals K. Το σήμα είναι η φράση «το έχω ξαναδεί αυτό;».",
      },
    }),
  },
];

/** Execution context of step `k`. */
export function htCtx(k: number): HTCtx {
  const def = HT_STEPS[k];
  const run = RUNS[def.run];
  const still = { kind: def.kind, micro: [] as Trace<HTState> };
  if (def.kind === "intro") return { ...still, idle: run.before, counters: {}, line: "pt-begin" };
  if (def.kind === "recap")
    return { ...still, idle: { slots: run.after.slots }, counters: {}, line: "gt-begin" };
  if (def.kind === "quality") {
    const idle = { slots: run.before.slots };
    const last = FNS[FNS.length - 1];
    return {
      kind: def.kind,
      idle,
      fns: FNS,
      micro: FNS.map((f) => ({ state: idle, line: f.line, message: f.message })),
      counters: {},
      line: last.line,
      note: last.message,
    };
  }
  const micro = run.trace.slice(def.from ?? 0, (def.to ?? run.trace.length - 1) + 1);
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

/** prefix of a full code label (pt-set → pt) */
export const prefixOf = (line: string) => line.split("-")[0];

export function htSearchText(): { title: string; text: string }[] {
  return HT_STEPS.map((s, k) => {
    const v = s.view(htCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}
