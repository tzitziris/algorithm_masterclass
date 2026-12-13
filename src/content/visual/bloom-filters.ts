/**
 * Visual story of "Bloom Filters": a sign-up form asks whether a user name is
 * taken. First every question goes to the slow store, then a filter of twelve
 * bits stands in front of it. The last steps count how often the filter is
 * wrong as it fills up, and how many hash functions are worth having.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  bestK,
  bitsFor,
  bitsOf,
  emptyFilter,
  filterWith,
  measuredRate,
  settersOf,
  theoryRate,
  traceFilter,
  type BFOp,
  type BFState,
  type FilterSize,
} from "@/lib/algorithms/bloom-filters/bloom";
import type { Trace } from "@/lib/trace/types";

export type BFKind =
  | "direct"
  | "add"
  | "shared"
  | "no"
  | "maybe"
  | "false"
  | "service"
  | "remove"
  | "fill"
  | "hashes"
  | "recap";

export const SIZE: FilterSize = { m: 12, k: 2 };
export const NAMES = ["maria", "nikos", "eleni"];
export const STREAM = ["petros", "iris", "maria", "anna", "irene", "sofia", "zoe", "alex"];
const ops = (kind: BFOp["kind"], ...keys: string[]): BFOp[] => keys.map((key) => ({ kind, key }));

const FULL = filterWith(NAMES, SIZE);
export const RUNS = {
  direct: traceFilter(ops("ask", "petros", "maria", "irene"), { ...FULL, filter: false }),
  add: traceFilter(ops("add", "maria"), emptyFilter(SIZE)),
  shared: traceFilter(ops("add", "nikos", "eleni"), filterWith(["maria"], SIZE)),
  no: traceFilter(ops("check", "petros", "iris"), FULL),
  maybe: traceFilter(ops("ask", "nikos"), FULL),
  false: traceFilter(ops("ask", "irene"), FULL),
  service: traceFilter(ops("ask", ...STREAM), FULL),
  remove: traceFilter([...ops("remove", "nikos"), ...ops("check", "eleni")], FULL),
};
type RunName = keyof typeof RUNS;

export const num = (x: number, d = 1) => x.toLocaleString("el-GR", { maximumFractionDigits: d });
export const pct = (x: number, d = 1) => `${num(100 * x, d)}%`;

/** rate after 1…32 keys, in a small and in a double filter */
export const FILL = {
  keys: 32,
  k: 3,
  small: 128,
  large: 256,
};
export const fillRates = (m: number) =>
  Array.from({ length: FILL.keys }, (_, i) => measuredRate(i + 1, { m, k: FILL.k }));
/** rate with 1…16 hash functions, at 8 and at 12 bits per key */
export const HASHES = { n: 100, most: 16 };
export const hashRates = (perKey: number) =>
  Array.from({ length: HASHES.most }, (_, i) =>
    measuredRate(HASHES.n, { m: perKey * HASHES.n, k: i + 1 }),
  );
export const lowest = (xs: number[]) => xs.indexOf(Math.min(...xs));

/** what each memory budget buys, for a million keys */
export const BUDGETS = [5, 8, 10, 15].map((perKey) => {
  const size = { m: perKey * 400, k: bestK(perKey) };
  return { perKey, k: size.k, rate: measuredRate(400, size), mb: (perKey * 1e6) / 8 / 1e6 };
});

const small = fillRates(FILL.small);
const large = fillRates(FILL.large);
const byHash8 = hashRates(8);
const byHash12 = hashRates(12);
export const RATES = { small, large, byHash8, byHash12 };

export interface BFCtx {
  kind: BFKind;
  micro: Trace<BFState>;
  idle: BFState;
  counters: Record<string, number>;
  line: string;
  note?: string;
}
export interface BFStep {
  id: string;
  title: string;
  kind: BFKind;
  run?: RunName;
  line?: string;
  view(ctx: BFCtx): StepView;
}

const list = (key: string) => bitsOf(key, SIZE).join(" και ");
const [f1, f2] = bitsOf("irene", SIZE);
const setter = (b: number) =>
  settersOf(NAMES, b, SIZE)
    .map((x) => `«${x}»`)
    .join(" και ");
const ones = FULL.bits.filter(Boolean).length;
const common = bitsOf("nikos", SIZE).find((b) => bitsOf("eleni", SIZE).includes(b))!;
const served = RUNS.service.after.requests;
const stopped = served.filter((r) => r.status === "stopped").length;
const trips = served.length - stopped;

export const BF_STEPS: BFStep[] = [
  {
    id: "direct",
    title: "Μια αργή ερώτηση",
    kind: "direct",
    run: "direct",
    view: (c) => ({
      title: "Μια αργή ερώτηση",
      badge: "Πρόβλημα",
      body: [
        "Μια φόρμα εγγραφής ρωτά τη βάση αν ένα όνομα χρήστη είναι πιασμένο. Κάθε ερώτηση ταξιδεύει στο δίκτυο και ίσως διαβάζει δίσκο.",
        `Έγιναν ${c.counters.trips} ερωτήσεις, και οι 2 ήταν για ονόματα που **δεν υπάρχουν**. Μπορούμε να το ξέρουμε πριν ρωτήσουμε;`,
      ],
      what: "Πάτα **Εκτέλεση**: κάθε αίτημα φεύγει από την μπροστινή σειρά και φτάνει ως τη βάση, στο βάθος.",
      why: "Ένα `HashSet` με όλα τα ονόματα στη μνήμη θα έλυνε το πρόβλημα. Με ένα δισεκατομμύριο ονόματα όμως, θα ήθελε δεκάδες gigabyte.",
      observe:
        "Ζητάμε κάτι λιγότερο από ένα set: αρκεί να αναγνωρίζουμε με σιγουριά **τα περισσότερα** από όσα λείπουν.",
    }),
  },
  {
    id: "add",
    title: "Μόνο bit, κανένα κλειδί",
    kind: "add",
    run: "add",
    view: () => ({
      title: "Μόνο bit, κανένα κλειδί",
      badge: "add",
      body: [
        `Ένα **Bloom filter** είναι μια σειρά από bit, όλα 0 στην αρχή. Για να μπει το «maria», δύο διαφορετικές hash functions δίνουν δύο θέσεις: ${list("maria")}. Αυτά τα bit γίνονται 1.`,
        "Τίποτε άλλο δεν αποθηκεύεται. Το φίλτρο δεν έχει πουθενά γραμμένο το όνομα.",
      ],
      what: "Πάτα **Εκτέλεση**: από το όνομα φεύγει μία γραμμή για κάθε hash function, και το bit όπου καταλήγει σηκώνεται.",
      why: "Όσο μεγάλο κι αν είναι ένα κλειδί, κοστίζει το πολύ δύο bit εδώ. Ένα `HashSet` θα κρατούσε ολόκληρο το κείμενο.",
      observe:
        "Στη βάση, πίσω, το όνομα γράφεται κανονικά. Το φίλτρο δεν την αντικαθιστά, στέκεται μπροστά της.",
    }),
  },
  {
    id: "shared",
    title: "Τα bit μοιράζονται",
    kind: "shared",
    run: "shared",
    view: () => ({
      title: "Τα bit μοιράζονται",
      badge: "add",
      body: [
        `Μπαίνουν τα «nikos» (${list("nikos")}) και «eleni» (${list("eleni")}). Το bit ${common} το θέλουν και τα δύο. Ήταν ήδη 1, και έτσι μένει.`,
        `Τρία ονόματα άναψαν ${ones} bit, όχι 6. Ένα bit λέει μόνο ότι **κάποιος** το άναψε, όχι ποιος ούτε πόσοι.`,
      ],
      what: `Πάτα **Εκτέλεση** και σταμάτα όταν η «eleni» φτάσει στο bit ${common}.`,
      why: "Αυτή η απώλεια πληροφορίας είναι όλη η οικονομία του φίλτρου. Είναι και η αιτία για κάθε λάθος που θα δούμε.",
      observe: "Η προσθήκη δεν αποτυγχάνει ποτέ και το φίλτρο δεν μεγαλώνει. Απλώς γεμίζει με 1.",
    }),
  },
  {
    id: "no",
    title: "Ένα 0 σημαίνει σίγουρα όχι",
    kind: "no",
    run: "no",
    view: () => ({
      title: "Ένα 0 σημαίνει σίγουρα όχι",
      badge: "mightContain",
      body: [
        `Υπάρχει το «petros»; Το πρώτο του bit, το ${bitsOf("petros", SIZE)[0]}, είναι 0. Αν είχε μπει ποτέ, θα ήταν 1. Άρα **σίγουρα** δεν υπάρχει.`,
        `Το «iris» περνά το πρώτο bit (${bitsOf("iris", SIZE)[0]}), που το άναψε άλλος. Το δεύτερο (${bitsOf("iris", SIZE)[1]}) είναι 0: πάλι σίγουρα όχι.`,
      ],
      what: "Πάτα **Εκτέλεση**: μόλις βρεθεί ένα 0, ο έλεγχος σταματά.",
      why: "Η προσθήκη ανάβει **όλα** τα bit ενός κλειδιού, και κανένα bit δεν σβήνει ποτέ. Ένα 0 είναι απόδειξη ότι η προσθήκη δεν έγινε.",
      observe: "Το φίλτρο δεν λέει ποτέ «όχι» για κλειδί που υπάρχει. Δεν έχει ψευδώς αρνητικά.",
    }),
  },
  {
    id: "maybe",
    title: "Όλα 1 σημαίνει ίσως",
    kind: "maybe",
    run: "maybe",
    view: () => ({
      title: "Όλα 1 σημαίνει ίσως",
      badge: "mightContain",
      body: [
        `Το «nikos» έχει τα bit ${list("nikos")}, και είναι και τα δύο 1. Το φίλτρο απαντά «ίσως», και το αίτημα συνεχίζει στη βάση.`,
        "Εκεί βρίσκεται πράγματι. Το «ίσως» ήταν σωστό, αλλά χρειάστηκε η βάση για να το μάθουμε.",
      ],
      what: "Πάτα **Εκτέλεση**: πρώτα δύο γρήγορες ματιές στη μνήμη, μετά το ταξίδι ως τη βάση.",
      why: "Το φίλτρο είδε ότι τα bit είναι αναμμένα. Δεν μπορεί να ξέρει αν τα άναψε το «nikos» ή κάποιοι άλλοι.",
      observe:
        "Για κλειδιά που υπάρχουν, το φίλτρο δεν γλιτώνει τίποτα. Κερδίζεις μόνο από όσα λείπουν.",
    }),
  },
  {
    id: "false",
    title: "Το ψευδώς θετικό",
    kind: "false",
    run: "false",
    view: () => ({
      title: "Το ψευδώς θετικό",
      badge: "False positive",
      body: [
        `Το «irene» δεν μπήκε ποτέ. Τα bit του όμως, ${f1} και ${f2}, είναι 1: το ${f1} το άναψε το ${setter(f1)}, το ${f2} τα ${setter(f2)}.`,
        "Το φίλτρο λέει «ίσως», η βάση λέει όχι. Αυτό λέγεται **ψευδώς θετικό** (false positive).",
      ],
      what: "Πάτα **Εκτέλεση**: στο τέλος, πάνω από κάθε bit φαίνεται ένα όνομα που το άναψε.",
      why: `Εδώ είναι 1 τα ${ones} από τα ${SIZE.m} bit. Ένα τυχαίο όνομα περνά και τους δύο ελέγχους με πιθανότητα περίπου (${ones}/${SIZE.m})², δηλαδή ${pct((ones / SIZE.m) ** 2, 0)}.`,
      observe:
        "Ο χρήστης πήρε σωστή απάντηση. Το λάθος του φίλτρου κόστισε μία περιττή ερώτηση, όχι ένα λάθος αποτέλεσμα.",
    }),
  },
  {
    id: "service",
    title: "Μπροστά από κάτι αργό",
    kind: "service",
    run: "service",
    view: () => ({
      title: "Μπροστά από κάτι αργό",
      badge: "Χρήση",
      body: [
        `${served.length} αιτήματα στη σειρά. Το φίλτρο σταμάτησε τα **${stopped}**. Στη βάση έφτασαν ${trips}: ένα που υπάρχει και ένα ψευδώς θετικό.`,
        "Όλες οι τελικές απαντήσεις είναι σωστές, γιατί κάθε «ίσως» ελέγχεται.",
      ],
      what: "Πάτα **Εκτέλεση**: γκρίζα μένουν όσα σταμάτησε το φίλτρο, πράσινα όσα βρέθηκαν, κόκκινα όσα ρώτησαν άδικα.",
      why: "Δύο ματιές στη μνήμη είναι χιλιάδες φορές φθηνότερες από ένα ταξίδι στο δίκτυο. Ακόμη και με αρκετά ψευδώς θετικά, το φίλτρο αξίζει.",
      observe:
        "Το σχήμα δουλεύει μόνο αν κάτι πίσω από το φίλτρο ξέρει την αλήθεια. Όπου ένα λάθος «ναι» είναι απαράδεκτο, το φίλτρο μόνο του δεν αρκεί.",
      callout: {
        title: "Πού το συναντάς",
        text: "Cassandra, RocksDB και HBase έχουν ένα φίλτρο ανά αρχείο, ώστε να μην ανοίγουν αρχεία που δεν έχουν το κλειδί. Σε Redis υπάρχει ως BF.ADD και BF.EXISTS.",
      },
    }),
  },
  {
    id: "remove",
    title: "Γιατί δεν σβήνεις",
    kind: "remove",
    run: "remove",
    view: () => ({
      title: "Γιατί δεν σβήνεις",
      badge: "Λάθος",
      body: [
        `Ο «nikos» διαγράφεται, και μηδενίζουμε τα bit του, ${list("nikos")}. Το bit ${common} όμως ήταν και της «eleni».`,
        "Τώρα το φίλτρο λέει «σίγουρα όχι» για την «eleni», που υπάρχει. Χάθηκε η **μόνη** εγγύηση που έδινε.",
      ],
      what: "Πάτα **Εκτέλεση**: πρώτα η λάθος διαγραφή, μετά η ερώτηση για την «eleni».",
      why: "Ένα bit δεν θυμάται πόσοι το άναψαν. Για διαγραφές χρειάζεσαι μετρητή σε κάθε θέση (counting Bloom filter), που συνήθως θέλει τετραπλάσια μνήμη.",
      observe:
        "Αν αφήσεις τα bit όπως είναι, η διαγραφή δεν χαλά τίποτα: το «nikos» γίνεται απλώς ένα μόνιμο ψευδώς θετικό. Συνήθως ξαναχτίζεις το φίλτρο κάθε τόσο.",
    }),
  },
  {
    id: "fill",
    title: "Όσο γεμίζει, τόσα περισσότερα λάθη",
    kind: "fill",
    line: "mc-maybe",
    view: () => ({
      title: "Όσο γεμίζει, τόσα περισσότερα λάθη",
      badge: "Μέτρηση",
      body: [
        `Φίλτρα με ${FILL.small} και με ${FILL.large} bit, ${FILL.k} hash functions, από 1 ως ${FILL.keys} κλειδιά. Κάθε στήλη είναι το ποσοστό των απόντων κλειδιών που πήραν «ίσως».`,
        `Στα ${FILL.keys} κλειδιά: **${pct(small[FILL.keys - 1])}** στο μικρό, **${pct(large[FILL.keys - 1])}** στο διπλάσιο.`,
      ],
      what: "Δύο σειρές στην ίδια κλίμακα. Η πίσω είναι το μικρό φίλτρο, η μπροστινή το διπλάσιο. Οι αριθμοί κάτω είναι τα κλειδιά.",
      why: "Κάθε κλειδί ανάβει κι άλλα bit, οπότε ένα ξένο κλειδί βρίσκει πιο εύκολα μόνο άσους. Το ποσοστό εξαρτάται από τα **bit ανά κλειδί**, όχι από το μέγεθος των κλειδιών.",
      observe: `Το φίλτρο δεν γεμίζει ποτέ με σφάλμα, απλώς χειροτερεύει. Γι' αυτό το μέγεθός του ορίζεται από την αρχή, με βάση τα κλειδιά που περιμένεις.`,
    }),
  },
  {
    id: "hashes",
    title: "Πόσες hash functions;",
    kind: "hashes",
    line: "ix-mod",
    view: () => ({
      title: "Πόσες hash functions;",
      badge: "Μέτρηση",
      body: [
        `Με 8 bit ανά κλειδί, το λάθος πέφτει ως τις ${lowest(byHash8) + 1} hash functions (${pct(byHash8[lowest(byHash8)])}) και μετά **ανεβαίνει**. Με 12 bit ανά κλειδί είναι παντού χαμηλότερο: ${pct(byHash12[bestK(12) - 1], 2)} με ${bestK(12)} hash functions.`,
        "Λίγες σημαίνει λίγοι έλεγχοι. Πολλές σημαίνει ότι κάθε κλειδί ανάβει τόσα bit, που το φίλτρο γεμίζει γρήγορα.",
      ],
      what: "Μία στήλη για κάθε πλήθος hash functions, από 1 ως 16. Πράσινη είναι η καλύτερη μέτρηση.",
      why: "Η θεωρία δίνει το καλύτερο k = 0,69 · (bit ανά κλειδί). Εκεί ακριβώς είναι αναμμένα περίπου τα μισά bit.",
      observe:
        "Κοντά στο ελάχιστο η καμπύλη είναι επίπεδη. Λίγο λιγότερες hash functions κοστίζουν ελάχιστα σε ακρίβεια, και γλιτώνουν χρόνο.",
      callout: {
        title: "Στην πράξη",
        text: "Δεν χρειάζονται k διαφορετικές hash functions. Αρκούν δύο, a και b: η θέση i είναι (a + i · b) mod m. Έτσι βγαίνουν και τα bit σε αυτό το μάθημα.",
      },
    }),
  },
  {
    id: "recap",
    title: "Τι αγοράζεις με κάθε bit",
    kind: "recap",
    run: "service",
    line: "mc-maybe",
    view: () => ({
      title: "Τι αγοράζεις με κάθε bit",
      badge: "Σύνοψη",
      body: [
        "**Όχι** σημαίνει σίγουρα όχι. **Ναι** σημαίνει ίσως. Κλειδιά δεν αποθηκεύονται, άρα ούτε διαγράφονται ούτε απαριθμούνται.",
        `Διάλεξε πρώτα το λάθος που αντέχεις. Για 1% χρειάζονται περίπου **${num(bitsFor(0.01))} bit ανά κλειδί**, όσο μεγάλο κι αν είναι το κλειδί.`,
      ],
      what: "Στο πάνελ, μετρημένο ποσοστό λάθους για κάθε προϋπολογισμό, και η μνήμη για ένα εκατομμύριο κλειδιά.",
      why: "Κάθε 4,8 επιπλέον bit ανά κλειδί υποδεκαπλασιάζουν το λάθος. Η ακρίβεια ανεβαίνει πολύ πιο γρήγορα από τη μνήμη.",
      observe:
        "Ένα `HashSet<String>` με τα ίδια ονόματα θέλει περίπου 90 MB στη Java (εκτίμηση). Το φίλτρο χωρά στο 1 με 2% αυτού.",
    }),
  },
];

/** Execution context of step `k`. */
export function bfCtx(k: number): BFCtx {
  const { kind, run, line } = BF_STEPS[k];
  const trace = run ? RUNS[run].trace : [];
  const end = trace[trace.length - 1];
  const still = kind === "recap" || !run;
  return {
    kind,
    micro: still ? [] : trace,
    idle: run ? RUNS[run].after : FULL,
    counters: end?.counters ?? {},
    line: line ?? end.line!,
    note: still ? undefined : end.message,
  };
}
export const theoryText = (n: number, size: FilterSize) => pct(theoryRate(n, size));

/** prefix of a full code label (mc-bit → mc) */
export const prefixOf = (line: string) => line.split("-")[0];

export function bfSearchText(): { title: string; text: string }[] {
  return BF_STEPS.map((s, k) => {
    const v = s.view(bfCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}
