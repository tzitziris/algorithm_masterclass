/**
 * Visual story of "Tries": words spelled down a tree, shared beginnings, a word
 * inside another, three kinds of search, words with a prefix, the longest
 * stored prefix, deletion, what a node keeps, and what a prefix question costs.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  ALPHABET,
  EMPTY_TRIE,
  prefixCosts,
  still,
  traceComplete,
  traceContains,
  traceDelete,
  traceInsert,
  traceLongest,
  traceSlots,
  trieOf,
  writtenOut,
  type TrieRun,
  type TrieState,
} from "@/lib/algorithms/tries/trie";
import type { Trace } from "@/lib/trace/types";

export type TrieKind =
  | "letters"
  | "shared"
  | "inside"
  | "search"
  | "prefix"
  | "miss"
  | "complete"
  | "longest"
  | "delete"
  | "slots"
  | "cost";

export const WORDS = ["ΝΕΟ", "ΝΕΟΣ", "ΝΕΡΟ", "ΠΟΤΕ", "ΠΟΤΟ"];
export const TRIE = trieOf(WORDS);
export const LETTERS = writtenOut(TRIE);
export const LONG_TEXT = "ΝΕΟΣΣΟΣ";

export const RUNS = {
  letters: traceInsert(EMPTY_TRIE, "ΝΕΟ"),
  shared: traceInsert(trieOf(["ΝΕΟ"]), "ΝΕΡΟ"),
  inside: traceInsert(trieOf(["ΝΕΟ", "ΝΕΡΟ"]), "ΝΕΟΣ"),
  search: traceContains(TRIE, "ΠΟΤΕ"),
  prefix: traceContains(TRIE, "ΠΟΤ"),
  miss: traceContains(TRIE, "ΝΟΤΑ"),
  complete: traceComplete(TRIE, "ΝΕ"),
  longest: traceLongest(TRIE, LONG_TEXT),
  delete: traceDelete(TRIE, "ΝΕΡΟ"),
  slots: traceSlots(TRIE),
} satisfies Record<string, TrieRun>;
type RunName = keyof typeof RUNS;

/** hundreds of made-up words, and a prefix of two letters */
export const COSTS = prefixCosts(30, 100, "ΚΑ");
export const BIG = COSTS[COSTS.length - 1];
export const total = (run: TrieRun) => run.trace.at(-1)?.counters?.looked ?? 0;
/** how many words come out of a run, so that the shelf has room from the start */
export const roomFor = (run: TrieRun) => run.after.out.length;
/** thousands with a Greek point */
export const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ".");
const ALL_SLOTS = ALPHABET.length * (TRIE.nodes.length + 1);

export interface TrieCtx {
  kind: TrieKind;
  micro: Trace<TrieState>;
  idle: TrieState;
  counters: Record<string, number>;
  line: string;
  note?: string;
}
export interface TrieStep {
  id: string;
  title: string;
  kind: TrieKind;
  run: RunName;
  /** no run: show this line */
  line?: string;
  view(ctx: TrieCtx): StepView;
}

export const TRIE_STEPS: TrieStep[] = [
  {
    id: "letters",
    title: "Ένα γράμμα ανά κόμβο",
    kind: "letters",
    run: "letters",
    view: () => ({
      title: "Ένα γράμμα ανά κόμβο",
      badge: "Έννοια",
      body: [
        "Ένα **trie** (διαβάζεται «τράι») αποθηκεύει λέξεις γράφοντάς τες προς τα κάτω, ένα γράμμα σε κάθε κόμβο. Η λέξη είναι ο **δρόμος** από τη ρίζα.",
        "Εδώ μπαίνει η λέξη **ΝΕΟ**. Ο τελευταίος κόμβος παίρνει ένα σημάδι ✓: εδώ τελειώνει λέξη.",
      ],
      what: "Πάτα **Εκτέλεση**: κάθε γράμμα της λέξης κατεβαίνει ένα ράφι πιο κάτω.",
      why: "Στο δέντρο αναζήτησης η τιμή βρίσκεται μέσα στον κόμβο. Εδώ βρίσκεται στη **θέση** του: ποιοι κόμβοι είναι από πάνω του.",
      observe:
        "Η ρίζα δεν έχει γράμμα. Το βάθος ενός κόμβου είναι το πλήθος των γραμμάτων που διαβάσαμε ως εκεί.",
    }),
  },
  {
    id: "shared",
    title: "Κοινές αρχές",
    kind: "shared",
    run: "shared",
    view: (c) => ({
      title: "Κοινές αρχές",
      badge: "Εισαγωγή",
      body: [
        "Προσθέτουμε το **ΝΕΡΟ**. Τα Ν και Ε υπάρχουν ήδη, και τα ξαναχρησιμοποιούμε. Νέα είναι μόνο τα Ρ και Ο.",
        "Λέξεις που αρχίζουν ίδια μοιράζονται τους πρώτους κόμβους τους. Η κοινή αρχή αποθηκεύεται **μία φορά**.",
      ],
      what: "Πάτα **Εκτέλεση**: στα δύο πρώτα γράμματα δεν φτιάχνεται τίποτα.",
      why: "Κάθε κόμβος έχει το πολύ ένα παιδί για κάθε γράμμα. Άρα για μια αρχή υπάρχει ένας μόνο δρόμος, όποια λέξη κι αν τον ζητά.",
      observe: `Οι δύο λέξεις έχουν ${writtenOut(c.idle)} γράμματα και χρειάστηκαν ${c.idle.nodes.length} κόμβους. Στα μεγάλα λεξικά οι κοινές αρχές είναι πολύ περισσότερες.`,
    }),
  },
  {
    id: "inside",
    title: "Λέξη μέσα σε λέξη",
    kind: "inside",
    run: "inside",
    view: () => ({
      title: "Λέξη μέσα σε λέξη",
      badge: "Εισαγωγή",
      body: [
        "Το **ΝΕΟΣ** συνεχίζει εκεί όπου τελειώνει το ΝΕΟ. Χρειάζεται έναν μόνο κόμβο ακόμη.",
        "Το ΝΕΟ παραμένει λέξη, κι ας μην είναι πια φύλλο. Αυτό το λέει το **σημάδι**, όχι το αν ο δρόμος τελειώνει.",
      ],
      what: "Πάτα **Εκτέλεση** και δες ότι στο τέλος υπάρχουν δύο σημάδια στον ίδιο δρόμο.",
      why: "Χωρίς σημάδι θα ήταν αδύνατο να ξεχωρίσεις το «αποθήκευσα ΝΕΟ και ΝΕΟΣ» από το «αποθήκευσα μόνο ΝΕΟΣ».",
      observe:
        "Ανάποδα, κάθε φύλλο είναι σίγουρα τέλος λέξης. Αλλιώς δεν θα υπήρχε λόγος να υπάρχει.",
    }),
  },
  {
    id: "search",
    title: "Αναζήτηση λέξης",
    kind: "search",
    run: "search",
    view: (c) => ({
      title: "Αναζήτηση λέξης",
      badge: "Πράξη",
      body: [
        "Μπήκαν και οι λέξεις ΠΟΤΕ και ΠΟΤΟ. Υπάρχει η λέξη **ΠΟΤΕ**; Ακολουθούμε Π, Ο, Τ, Ε από τη ρίζα, και ο τελευταίος κόμβος έχει σημάδι. Ναι.",
        `Τέσσερα γράμματα, ${c.counters.looked} βήματα.`,
      ],
      what: "Πάτα **Εκτέλεση**: σε κάθε κόμβο ρωτάμε μόνο για ένα παιδί, εκείνο με το επόμενο γράμμα.",
      why: "Το πλήθος των βημάτων είναι το **μήκος της λέξης**. Δεν εμφανίζεται πουθενά το πόσες λέξεις είναι αποθηκευμένες, πέντε ή πέντε εκατομμύρια.",
      observe:
        "Και το hash table θέλει χρόνο ανάλογο με το μήκος, για να υπολογίσει το hash. Το κέρδος του trie φαίνεται στα επόμενα βήματα.",
    }),
  },
  {
    id: "prefix",
    title: "Ο δρόμος δεν είναι λέξη",
    kind: "prefix",
    run: "prefix",
    view: () => ({
      title: "Ο δρόμος δεν είναι λέξη",
      badge: "Παγίδα",
      body: [
        "Υπάρχει η λέξη **ΠΟΤ**; Ο δρόμος Π, Ο, Τ υπάρχει ολόκληρος. Ο τελευταίος κόμβος όμως **δεν** έχει σημάδι.",
        "Δεν είναι λέξη. Είναι **πρόθεμα** (prefix): η αρχή λέξεων που υπάρχουν.",
      ],
      what: "Πάτα **Εκτέλεση**: ο δρόμος δεν κόβεται πουθενά, και όμως η απάντηση είναι false.",
      why: "Δύο διαφορετικές ερωτήσεις στον ίδιο κόμβο. «Υπάρχει λέξη που **αρχίζει** έτσι;» θέλει μόνο τον δρόμο. «Υπάρχει αυτή η **λέξη**;» θέλει και το σημάδι.",
      observe:
        "Αν η `contains` ξεχάσει το `n.end`, κάνει ακριβώς ό,τι η `startsWith`. Είναι το πιο συχνό λάθος στα tries.",
    }),
  },
  {
    id: "miss",
    title: "Το «όχι» έρχεται νωρίς",
    kind: "miss",
    run: "miss",
    view: (c) => ({
      title: "Το «όχι» έρχεται νωρίς",
      badge: "Πράξη",
      body: [
        "Υπάρχει η λέξη **ΝΟΤΑ**; Το Ν υπάρχει. Κάτω του όμως δεν υπάρχει Ο.",
        "Σταματάμε εκεί. Τα Τ και Α δεν χρειάστηκε να διαβαστούν καν.",
      ],
      what: "Πάτα **Εκτέλεση**: η κόκκινη θέση είναι ο κόμβος που λείπει.",
      why: "Κάτω από το Ν βρίσκονται **όλες** οι λέξεις που αρχίζουν από Ν. Αν καμία δεν έχει δεύτερο γράμμα Ο, δεν υπάρχει λόγος να συνεχίσουμε.",
      observe: `Διαβάστηκε μόνο ${c.counters.looked} κόμβος. Ένα hash table θα έπρεπε να διαβάσει και τα τέσσερα γράμματα πριν απαντήσει.`,
    }),
  },
  {
    id: "complete",
    title: "Όλες όσες αρχίζουν έτσι",
    kind: "complete",
    run: "complete",
    view: (c) => ({
      title: "Όλες όσες αρχίζουν έτσι",
      badge: "Η δύναμή του",
      body: [
        "Ποιες λέξεις αρχίζουν από **ΝΕ**; Πηγαίνουμε στο τέλος του προθέματος. Ό,τι βρίσκεται από κάτω είναι η απάντηση, και **τίποτα άλλο**.",
        `Βγαίνουν ${c.idle.out.join(", ")}.`,
      ],
      what: "Πάτα **Εκτέλεση**: γκρι είναι οι κόμβοι που δεν διαβάζονται ποτέ. Κάθε ✓ ρίχνει μια λέξη στο ράφι.",
      why: "Ένα hash table σκορπίζει τις λέξεις με κοινή αρχή σε άσχετα buckets. Για την ίδια ερώτηση θα έπρεπε να διαβάσει **όλα** τα κλειδιά.",
      observe:
        "Οι λέξεις βγαίνουν **αλφαβητικά**, χωρίς ταξινόμηση, αρκεί να επισκέπτεσαι τα παιδιά με σειρά. Έτσι δουλεύει το autocomplete.",
    }),
  },
  {
    id: "longest",
    title: "Η μακρύτερη που ταιριάζει",
    kind: "longest",
    run: "longest",
    view: (c) => ({
      title: "Η μακρύτερη που ταιριάζει",
      badge: "Πράξη",
      body: [
        `Η ανάποδη ερώτηση: μας δίνουν το κείμενο **${LONG_TEXT}**. Ποια είναι η **μακρύτερη αποθηκευμένη λέξη** με την οποία αρχίζει;`,
        `Κατεβαίνουμε όσο υπάρχει δρόμος, και κρατάμε κάθε σημάδι που συναντάμε. Η τελευταία υποψήφια κερδίζει: **${c.idle.answer}**.`,
      ],
      what: "Πάτα **Εκτέλεση**: πρώτα κρατάμε το ΝΕΟ, και ένα γράμμα μετά το αντικαθιστά το ΝΕΟΣ.",
      why: "Κάθε επόμενο σημάδι βρίσκεται πιο βαθιά, άρα ανήκει σε μακρύτερη λέξη. Όταν κοπεί ο δρόμος, δεν μπορεί να υπάρξει άλλη.",
      observe:
        "Έτσι διαλέγουν οι routers πού θα στείλουν ένα πακέτο: ανάμεσα στις διευθύνσεις δικτύων που ταιριάζουν, κερδίζει το μακρύτερο πρόθεμα.",
    }),
  },
  {
    id: "delete",
    title: "Διαγραφή χωρίς ζημιές",
    kind: "delete",
    run: "delete",
    view: () => ({
      title: "Διαγραφή χωρίς ζημιές",
      badge: "Πράξη",
      body: [
        "Για να φύγει το **ΝΕΡΟ** αρκεί να σβήσουμε το σημάδι του. Μένουν όμως δύο κόμβοι που δεν τους χρειάζεται κανείς.",
        "Ανεβαίνουμε και αφαιρούμε όσους **δεν έχουν παιδιά ούτε σημάδι**. Το Ε μένει, γιατί από εκεί περνά και το ΝΕΟ.",
      ],
      what: "Πάτα **Εκτέλεση**: φεύγουν το Ο και το Ρ, και στο Ε σταματάμε.",
      why: "Ένας κόμβος ανήκει σε **όλες** τις λέξεις που περνούν από μέσα του. Φεύγει μόνο όταν δεν περνά καμία.",
      observe:
        "Σταματάμε στον πρώτο που χρειάζεται ακόμη. Από πάνω του υπάρχει πάντα τουλάχιστον ένα παιδί: αυτός.",
    }),
  },
  {
    id: "slots",
    title: "Τι κρατά ένας κόμβος",
    kind: "slots",
    run: "slots",
    view: () => ({
      title: "Τι κρατά ένας κόμβος",
      badge: "Μνήμη",
      body: [
        `Πώς βρίσκει ένας κόμβος το παιδί του; Ο πιο γρήγορος τρόπος είναι ένας **πίνακας με μία θέση για κάθε γράμμα**: ${ALPHABET.length} θέσεις.`,
        `Σε ${TRIE.nodes.length + 1} κόμβους αυτό σημαίνει ${ALL_SLOTS} θέσεις, και γεμάτες είναι μόνο ${TRIE.nodes.length}.`,
      ],
      what: "Πάτα **Εκτέλεση**: για κάθε κόμβο φαίνεται μπροστά ο πίνακάς του. Πράσινη είναι μια θέση με παιδί.",
      why: "Κάθε κόμβος εκτός από τη ρίζα γεμίζει ακριβώς μία θέση, στον γονιό του. Όλες οι άλλες είναι null και πιάνουν χώρο.",
      observe:
        "Με `HashMap` ή `TreeMap` στον κόμβο κρατάς μόνο τα παιδιά που υπάρχουν, με λίγο πιο αργή κάθοδο. Με όλους τους χαρακτήρες Unicode ο πίνακας δεν είναι καν επιλογή.",
    }),
  },
  {
    id: "cost",
    title: "Τι κερδίζει η ερώτηση προθέματος",
    kind: "cost",
    run: "complete",
    line: "ac-child",
    view: () => ({
      title: "Τι κερδίζει η ερώτηση προθέματος",
      badge: "Σύνοψη",
      body: [
        `Σε ${thousands(BIG.words)} φτιαχτές λέξεις, ποιες αρχίζουν από ΚΑ; Ένα HashSet κοιτάζει και τις **${thousands(BIG.set)}**. Το trie κοιτάζει **${BIG.trie}** κόμβους και βρίσκει τις ίδιες ${BIG.found}.`,
        "Αναζήτηση και εισαγωγή κοστίζουν O(L), με L το μήκος της λέξης. Η ερώτηση προθέματος κοστίζει όσο το πρόθεμα και όσα βρίσκονται από κάτω του.",
      ],
      what: "Μία στήλη για κάθε εκατό λέξεις: η στήλη 30 είναι οι 3.000. Πίσω το HashSet, μπροστά το trie, στην ίδια κλίμακα.",
      why: "Το HashSet πληρώνει για το **μέγεθος του λεξικού**. Το trie πληρώνει για το **μέγεθος της απάντησης**.",
      observe:
        "Αν δεν ρωτάς ποτέ για προθέματα, διάλεξε HashSet: είναι πιο απλό, πιο συμπαγές στη μνήμη και συνήθως πιο γρήγορο.",
    }),
  },
];

/** Execution context of step `k`. */
export function trieCtx(k: number): TrieCtx {
  const { kind, run, line } = TRIE_STEPS[k];
  const { trace, after } = RUNS[run];
  const end = trace[trace.length - 1];
  return {
    kind,
    micro: line ? [] : trace,
    idle: line ? still(TRIE) : after,
    counters: end.counters ?? {},
    line: line ?? end.line!,
    note: line ? undefined : end.message,
  };
}
/** prefix of a full code label (fd-step → fd) */
export const prefixOf = (line: string) => line.split("-")[0];

export function trieSearchText(): { title: string; text: string }[] {
  return TRIE_STEPS.map((s, k) => {
    const v = s.view(trieCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}
