/**
 * Visual story of "LRU Cache": capacity 3, holding R, M, K (most recent first).
 * get(K) moves K to the front; put(X, 4) evicts M; get(M) misses; put(R, 9)
 * overwrites R and moves it to the front. Each operation starts from the cache
 * the previous one left, and the steps are slices of those runs.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import { bucketOf, hex, makeCache, traceOps, type LRUState } from "@/lib/algorithms/lru-cache/lru";
import type { Trace } from "@/lib/trace/types";

export type LRUKind = "intro" | "get" | "put" | "recap";

export const START = makeCache(3, [
  ["K", 1, 0x24],
  ["M", 2, 0x10],
  ["R", 3, 0x34],
]);
const [G1, P1, G2, P2] = traceOps(
  START,
  [
    { kind: "get", key: "K" },
    { kind: "put", key: "X", val: 4 },
    { kind: "get", key: "M" },
    { kind: "put", key: "R", val: 9 },
  ],
  [0x1c],
);

export interface LRUCtx {
  kind: LRUKind;
  idle: LRUState;
  micro: Trace<LRUState>;
  counters: Record<string, number>;
  line: string;
  note?: string;
}

export interface LRUStep {
  id: string;
  title: string;
  kind: LRUKind;
  run?: Trace<LRUState>;
  from?: number;
  to?: number;
  view(ctx: LRUCtx): StepView;
}

const keys = (s: LRUState) => s.order.map((id) => s.nodes.find((n) => n.id === id)!.key).join(", ");
const addr = (s: LRUState, key: string) => hex(s.nodes.find((n) => n.key === key)!.addr);

export const LRU_STEPS: LRUStep[] = [
  {
    id: "limit",
    title: "Cache με όριο",
    kind: "intro",
    view: () => ({
      title: "Cache με όριο",
      badge: "Πρόβλημα",
      body: [
        "Μια cache κρατά πρόσφατες απαντήσεις ώστε να μη χρειάζεται να τις ξαναϋπολογίσεις. Ο χώρος της είναι περιορισμένος: όταν γεμίσει, κάτι πρέπει να φύγει. Ένας καλός κανόνας: φεύγει αυτό που χρησιμοποιήθηκε **λιγότερο πρόσφατα** (Least Recently Used).",
        `Αυτή η cache χωράει ${START.cap} κλειδιά και έχει ήδη τρία: από τον πιο πρόσφατο στον παλιότερο, ${keys(START)}.`,
      ],
      what: "Πίσω, ο hash map με 8 buckets: κάθε κλειδί πηγαίνει στο bucket hash(κλειδί) mod 8 και κρατά τη διεύθυνση του κόμβου του. Μπροστά, μια διπλά συνδεδεμένη λίστα κατά σειρά χρήσης.",
      why: "Χρειαζόμαστε δύο πράγματα σε O(1): να βρίσκουμε ένα κλειδί, και να ξέρουμε ποιο είναι το παλιότερο. Ο map κάνει το πρώτο, η λίστα το δεύτερο.",
      observe:
        "Η λίστα έχει δύο ψεύτικους κόμβους, HEAD και TAIL (sentinels). Ο πιο πρόσφατος είναι πάντα το HEAD.next, ο παλιότερος το TAIL.prev.",
    }),
  },
  {
    id: "find",
    title: "Βρες το αμέσως",
    kind: "get",
    run: G1.trace,
    from: 0,
    to: 0,
    view: () => ({
      title: "Βρες το αμέσως",
      badge: "get",
      body: [
        "Ζητάμε το K. Αν περπατούσαμε τη λίστα για να το βρούμε, θα κόστιζε O(n).",
        `Γι' αυτό δίπλα στη λίστα υπάρχει ο hash map: το K πέφτει στο bucket ${bucketOf("K")}, που κρατά τη διεύθυνση του κόμβου του (${addr(START, "K")}). Ένα βήμα, και είμαστε πάνω στον κόμβο.`,
      ],
      what: `Το bucket ${bucketOf("K")} και ο κόμβος K γίνονται πορτοκαλί, και η γραμμή ανάμεσά τους δυναμώνει.`,
      why: "Ο map δεν κρατά την τιμή μόνο, κρατά τον ίδιο τον κόμβο. Αυτό επιτρέπει να τον μετακινήσουμε στη λίστα χωρίς ψάξιμο.",
      observe: "Ο K είναι στο τέλος της λίστας: ήταν ο επόμενος υποψήφιος για εκδίωξη.",
    }),
  },
  {
    id: "unhook",
    title: "Ξεκρέμασέ το",
    kind: "get",
    run: G1.trace,
    from: 0,
    to: 1,
    view: () => ({
      title: "Ξεκρέμασέ το",
      badge: "get",
      body: [
        "Ο K μόλις χρησιμοποιήθηκε, άρα δεν είναι πια ο παλιότερος. Βγαίνει από τη θέση του.",
        "Επειδή η λίστα είναι διπλά συνδεδεμένη, ο K ξέρει και τους δύο γείτονές του: δύο εγγραφές δεικτών, χωρίς ψάξιμο.",
      ],
      what: "Πάτα **Εκτέλεση**: ο K βγαίνει μπροστά από τη λίστα. Οι γείτονές του (M και TAIL) δείχνουν πια ο ένας στον άλλον. Οι διακεκομμένοι δείκτες του K δείχνουν ακόμη τους παλιούς γείτονες, αλλά κανείς δεν δείχνει σε αυτόν.",
      why: "Σε απλά συνδεδεμένη λίστα, για να βγάλεις έναν κόμβο χρειάζεσαι τον προηγούμενο, και θα έπρεπε να τον βρεις με διάσχιση.",
      observe:
        "Η γραμμή από το bucket του K τον ακολουθεί: ο map δείχνει στον ίδιο κόμβο, όπου κι αν είναι.",
    }),
  },
  {
    id: "to-front",
    title: "Στην αρχή",
    kind: "get",
    run: G1.trace,
    from: 1,
    to: 2,
    view: () => ({
      title: "Στην αρχή",
      badge: "get",
      body: [
        "Ο K μπαίνει στην αρχή, αμέσως μετά το HEAD: τέσσερις εγγραφές δεικτών. Η get επιστρέφει την τιμή του, 1.",
        `Η λίστα είναι ξανά σε σειρά χρήσης: ${keys(G1.after)}. Τώρα ο M είναι αυτός που κινδυνεύει.`,
      ],
      what: "Πάτα **Εκτέλεση**: ο K γλιστρά στην πρώτη θέση, και ο R και ο M μετακινούνται μία θέση δεξιά.",
      why: "Κάθε φορά που χρησιμοποιείς ένα κλειδί, το βάζεις μπροστά. Έτσι το πίσω άκρο της λίστας είναι πάντα το λιγότερο πρόσφατο.",
      observe: `Συνολικά η get έκανε 1 αναζήτηση στον map και ${G1.trace.at(-1)!.counters!.writes} εγγραφές δεικτών: O(1), όσο μεγάλη κι αν είναι η cache.`,
    }),
  },
  {
    id: "evict",
    title: "Γεμάτη: φεύγει ο παλιότερος",
    kind: "put",
    run: P1.trace,
    from: 0,
    to: 1,
    view: () => ({
      title: "Γεμάτη: φεύγει ο παλιότερος",
      badge: "put",
      body: [
        "Τώρα αποθηκεύουμε το X = 4. Ο map δεν το έχει, και η cache είναι γεμάτη: κάποιος πρέπει να φύγει.",
        "Φεύγει ο λιγότερο πρόσφατος, αυτός που είναι στο TAIL.prev: ο **M**. Βγαίνει από τη λίστα με δύο εγγραφές, και το κλειδί του σβήνεται από τον map.",
      ],
      what: "Πάτα **Εκτέλεση**: πρώτα η αναζήτηση του X (άδειο bucket), μετά ο M πέφτει έξω από τη λίστα (κόκκινος) και το bucket του αδειάζει.",
      why: "Ο κόμβος θυμάται το κλειδί του. Χωρίς αυτό, δεν θα ξέραμε ποια καταχώριση να σβήσουμε από τον map.",
      observe:
        "Χωρίς το TAIL sentinel θα έπρεπε να ελέγχεις αν ο παλιότερος είναι και ο μόνος κόμβος. Με αυτό, ο κώδικας δεν έχει if.",
    }),
  },
  {
    id: "insert",
    title: "Νέος κόμβος μπροστά",
    kind: "put",
    run: P1.trace,
    from: 1,
    to: 3,
    view: () => ({
      title: "Νέος κόμβος μπροστά",
      badge: "put",
      body: [
        `Ο νέος κόμβος X = 4 δημιουργείται (στη διεύθυνση ${addr(P1.after, "X")}) και μπαίνει στην αρχή, ως ο πιο πρόσφατος. Ο map αποκτά την καταχώριση X → κόμβος.`,
        `Η cache: ${keys(P1.after)}. Ξανά ${P1.after.order.length} από ${P1.after.cap}.`,
      ],
      what: `Πάτα **Εκτέλεση**: ο X εμφανίζεται κίτρινος έξω από τη λίστα, μετά μπαίνει μετά το HEAD, και το bucket ${bucketOf("X")} γεμίζει.`,
      why: "Η εισαγωγή στην αρχή είναι η ίδια κίνηση με τη get: τέσσερις εγγραφές. Ο map ενημερώνεται σε O(1).",
      observe: `Συνολικά η put έκανε ${P1.trace.at(-1)!.counters!.writes} εγγραφές δεικτών: 2 για την εκδίωξη και 4 για την εισαγωγή.`,
    }),
  },
  {
    id: "miss",
    title: "Αστοχία",
    kind: "get",
    run: G2.trace,
    view: () => ({
      title: "Αστοχία",
      badge: "get",
      body: [
        "Ζητάμε ξανά το M. Ο map δεν το έχει πια: εκδιώχθηκε στο προηγούμενο βήμα. Η get επιστρέφει −1.",
        "Μια αστοχία δεν αλλάζει τίποτα: ούτε η σειρά της λίστας ούτε ο map. Στην πράξη, ο καλών θα υπολογίσει την τιμή από την αρχή και θα κάνει put.",
      ],
      what: `Το bucket ${bucketOf("M")} γίνεται πορτοκαλί, αλλά είναι άδειο: κόκκινη ετικέτα «δεν υπάρχει».`,
      why: "Η αναζήτηση στον map κοστίζει O(1) είτε βρει το κλειδί είτε όχι.",
      observe:
        "Το ποσοστό ευστοχίας (hit rate) είναι το μέτρο μιας cache: πόσες get βρίσκουν το κλειδί.",
    }),
  },
  {
    id: "update",
    title: "Ενημέρωση τιμής",
    kind: "put",
    run: P2.trace,
    view: () => ({
      title: "Ενημέρωση τιμής",
      badge: "put",
      body: [
        "put(R, 9): το R υπάρχει ήδη. Δεν χρειάζεται εκδίωξη ούτε νέος κόμβος: αλλάζει η τιμή του κόμβου σε 9.",
        `Και επειδή το R μόλις χρησιμοποιήθηκε, πηγαίνει μπροστά, όπως στη get. Η cache: ${keys(P2.after)}.`,
      ],
      what: "Πάτα **Εκτέλεση**: ο R γίνεται κίτρινος (η τιμή γράφτηκε), βγαίνει από τη θέση του και μπαίνει μετά το HEAD.",
      why: "Αν η put έφτιαχνε νέο κόμβο για υπάρχον κλειδί, η λίστα θα είχε δύο κόμβους για το ίδιο κλειδί, και ο ένας θα έμενε ορφανός.",
      observe: "Ο κόμβος έμεινε στην ίδια διεύθυνση: ο map δεν χρειάστηκε καμία αλλαγή.",
    }),
  },
  {
    id: "recap",
    title: "Δύο δομές, μία δουλειά",
    kind: "recap",
    view: () => ({
      title: "Δύο δομές, μία δουλειά",
      badge: "Σύνοψη",
      body: [
        "Καμία από τις δύο δομές δεν τα καταφέρνει μόνη της: ο map βρίσκει ένα κλειδί αμέσως αλλά δεν έχει σειρά, και η λίστα κρατά τη σειρά αλλά δεν βρίσκει τίποτα γρήγορα.",
        "Μαζί, κάθε πράξη είναι μία αναζήτηση και λίγες εγγραφές δεικτών: **O(1)** για get και put, όσο μεγάλη κι αν είναι η cache.",
      ],
      what: "Στο πάνελ, ο πίνακας δείχνει τι κοστίζει κάθε πράξη με κάθε δομή.",
      why: "Ο κόμβος κρατά και το κλειδί (για να σβηστεί από τον map στην εκδίωξη) και τους δύο δείκτες (για να βγει από τη λίστα σε O(1)).",
      observe:
        "Στη Java, το LinkedHashMap είναι ακριβώς αυτός ο συνδυασμός: με accessOrder = true και removeEldestEntry, γίνεται LRU cache σε λίγες γραμμές.",
      callout: {
        title: "Στις συνεντεύξεις",
        text: "Το «LRU Cache» είναι από τις πιο συχνές ερωτήσεις σχεδιασμού δομής. Η αναμενόμενη απάντηση είναι ακριβώς αυτή: HashMap + διπλά συνδεδεμένη λίστα με sentinels.",
      },
    }),
  },
];

/** Execution context of step `k`. */
export function lruCtx(k: number): LRUCtx {
  const def = LRU_STEPS[k];
  if (def.kind === "intro")
    return { kind: "intro", idle: START, micro: [], counters: {}, line: "begin" };
  if (def.kind === "recap") {
    const last = P2.trace.at(-1)!;
    return {
      kind: "recap",
      idle: last.state,
      micro: [],
      counters: last.counters ?? {},
      line: "front",
    };
  }
  const t = def.run!;
  const from = def.from ?? 0;
  const to = def.to ?? t.length - 1;
  return {
    kind: def.kind,
    idle: t[to].state,
    micro: from === to ? [] : t.slice(from, to + 1),
    counters: t[to].counters ?? {},
    line: t[to].line ?? "lookup",
    note: t[to].message,
  };
}

export function lruSearchText(): { title: string; text: string }[] {
  return LRU_STEPS.map((s, k) => {
    const v = s.view(lruCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}

export const CODE_PREFIX: Record<LRUKind, string> = {
  intro: "lc",
  get: "lg",
  put: "lp",
  recap: "lp",
};
export const RUNS = { get: G1, put: P1, miss: G2, update: P2 };
