/**
 * Visual story of "Singly Linked Lists": 8 → 15 → 23 → 42 at scattered heap
 * addresses. Traverse to position 2, insert 31 after 15 (three steps, one per
 * write), delete 15 by bypass, push 4 at the front. Each operation starts from
 * the list the previous one left behind.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  hex,
  makeList,
  traceDeleteAfter,
  traceGet,
  traceInsertAfter,
  tracePushFront,
  valuesOf,
  type ListState,
} from "@/lib/algorithms/linked-lists/list";
import type { Trace } from "@/lib/trace/types";

export type LLKind = "intro" | "get" | "insert" | "delete" | "front" | "recap";

export const START = makeList([8, 15, 23, 42], [0x24, 0x10, 0x2c, 0x18]);
export const GET_K = 2;
export const INSERT = { after: "n15", value: 31, addr: 0x1c };
export const DELETE_AFTER = "n8";
export const FRONT = { value: 4, addr: 0x14 };

const GET = traceGet(START, GET_K);
const INS = traceInsertAfter(START, INSERT.after, INSERT.value, INSERT.addr);
const DEL = traceDeleteAfter(INS.after, DELETE_AFTER);
const PF = tracePushFront(DEL.after, FRONT.value, FRONT.addr);

export interface LLCtx {
  kind: LLKind;
  idle: ListState;
  micro: Trace<ListState>;
  counters: Record<string, number>;
  note?: string;
}

export interface LLStep {
  id: string;
  title: string;
  kind: LLKind;
  /** insert steps: index into the insert trace */
  at?: number;
  view(ctx: LLCtx): StepView;
}

const list = (s: ListState) => valuesOf(s).join(" → ");
const addrOf = (s: ListState, v: number) => hex(s.nodes.find((n) => n.v === v)!.addr);

export const LL_STEPS: LLStep[] = [
  {
    id: "chain",
    title: "Μια αλυσίδα από κόμβους",
    kind: "intro",
    view: () => ({
      title: "Μια αλυσίδα από κόμβους",
      badge: "Έννοια",
      body: [
        "Μια **συνδεδεμένη λίστα** κρατά κάθε τιμή σε δικό της **κόμβο**. Δίπλα στην τιμή, ο κόμβος κρατά έναν δείκτη: τη διεύθυνση του επόμενου κόμβου.",
        `Η λίστα θυμάται μόνο πού είναι ο πρώτος κόμβος: το **head** (${addrOf(START, 8)}). Ο τελευταίος δείχνει στο τίποτα: null. Εδώ: ${list(START)}.`,
      ],
      what: "Κάθε κόμβος έχει δύο κομμάτια: την τιμή (μπλε) και τον δείκτη (γκρι), που γράφει τη διεύθυνση του επόμενου. Από κάτω είναι η μνήμη: εκεί βρίσκεται πραγματικά κάθε κόμβος.",
      why: "Οι κόμβοι δεν χρειάζεται να είναι συνεχόμενοι στη μνήμη. Μπαίνουν όπου βρεθεί ελεύθερος χώρος, και η σειρά τους ορίζεται μόνο από τους δείκτες.",
      observe: `Στη μνήμη η σειρά είναι 15, 42, 8, 23 (κατά διεύθυνση), ενώ η λίστα διαβάζεται ${list(START)}.`,
      callout: {
        title: "Εικόνα",
        text: "Κυνήγι θησαυρού: κάθε στοιχείο λέει πού θα βρεις το επόμενο.",
      },
    }),
  },
  {
    id: "follow",
    title: "Ακολούθησε τους δείκτες",
    kind: "get",
    view: () => ({
      title: "Ακολούθησε τους δείκτες",
      badge: "Διάσχιση",
      body: [
        `Οι κόμβοι δεν έχουν index. Για να φτάσεις στη θέση ${GET_K}, ξεκινάς από το head και πηδάς από δείκτη σε δείκτη, ένας κόμβος τη φορά: ${GET_K} άλματα ως τον ${valuesOf(START)[GET_K]}.`,
        "Δεν υπάρχει τύπος διεύθυνσης όπως στον πίνακα (base + 4·i): η διεύθυνση κάθε κόμβου είναι γραμμένη μόνο μέσα στον προηγούμενο.",
      ],
      what: "Πάτα **Εκτέλεση**: ο δείκτης cur περνά από κόμβο σε κόμβο, και η διακεκομμένη γραμμή δείχνει πού πηγαίνει κάθε φορά στη μνήμη.",
      why: "Για να μάθεις πού είναι ο k-οστός κόμβος, πρέπει να διαβάσεις τους k δείκτες πριν από αυτόν.",
      observe:
        "Τα άλματα στη μνήμη πάνε μπρος-πίσω: 0x24 → 0x10 → 0x2C. Γι' αυτό οι λίστες είναι και πιο αργές στην cache από τους πίνακες.",
      callout: {
        title: "Κόστος",
        text: "Το k-οστό στοιχείο θέλει k άλματα: O(n). Ο πίνακας πηγαίνει κατευθείαν, σε O(1).",
      },
    }),
  },
  {
    id: "new-node",
    title: "Νέος κόμβος",
    kind: "insert",
    at: 0,
    view: () => ({
      title: "Νέος κόμβος",
      badge: "Εισαγωγή · 1 από 3",
      body: [
        `Θα βάλουμε το ${INSERT.value} μετά το 15. Πρώτα φτιάχνουμε έναν κόμβο γι' αυτό, σε όποιο ελεύθερο σημείο της μνήμης: ${hex(INSERT.addr)}.`,
        "Κανείς δεν δείχνει σε αυτόν, άρα δεν ανήκει ακόμη στη λίστα: στέκεται στο πλάι.",
      ],
      what: "Ο κίτρινος κόμβος είναι μπροστά από τη λίστα, με δείκτη null. Στη μνήμη πήρε την ελεύθερη θέση 0x1C.",
      why: "Κανείς δεν χρειάστηκε να κάνει χώρο. Οι υπόλοιποι κόμβοι μένουν ακριβώς εκεί που ήταν.",
      observe: "Σε πίνακα, η εισαγωγή στη μέση θα μετακινούσε όλα τα επόμενα στοιχεία μία θέση.",
    }),
  },
  {
    id: "point-forward",
    title: "Δείξε μπροστά",
    kind: "insert",
    at: 1,
    view: () => ({
      title: "Δείξε μπροστά",
      badge: "Εισαγωγή · 2 από 3",
      body: [
        `Αντίγραψε τον δείκτη του 15 στον νέο κόμβο: ο ${INSERT.value} δείχνει τώρα στον 23 (${addrOf(START, 23)}).`,
        `Η λίστα είναι ακόμη ${list(START)}. Τίποτα δεν χάλασε, και κανείς δεν βλέπει ακόμη τον ${INSERT.value}.`,
      ],
      what: "Ο δείκτης του νέου κόμβου γράφτηκε (κίτρινος) και ένα διακεκομμένο βέλος φεύγει από αυτόν προς τον 23.",
      why: "Αυτό γίνεται **πρώτο**. Αν άλλαζες πρώτα τον δείκτη του 15, θα έχανες τον μόνο τρόπο να φτάσεις στον 23 και σε όλη την υπόλοιπη λίστα.",
      observe: "Δύο κόμβοι δείχνουν τώρα στον 23. Αυτό είναι επιτρεπτό, για μια στιγμή.",
      callout: {
        title: "Η σειρά μετράει",
        text: "node.next = prev.next πριν από prev.next = node. Ανάποδα, η υπόλοιπη λίστα χάνεται.",
      },
    }),
  },
  {
    id: "relink",
    title: "Ξανασύνδεσε",
    kind: "insert",
    at: 2,
    view: () => ({
      title: "Ξανασύνδεσε",
      badge: "Εισαγωγή · 3 από 3",
      body: [
        `Τώρα δείξε από τον 15 στον νέο κόμβο. Ο ${INSERT.value} μπαίνει στη σειρά: **${list(INS.after)}**.`,
        "Το διάγραμμα κάνει χώρο, αλλά κοίτα τη μνήμη: κανένας κόμβος δεν άλλαξε διεύθυνση. Όλα έγιναν με δύο εγγραφές δεικτών.",
      ],
      what: "Ο δείκτης του 15 γράφει πλέον 0x1C. Οι κόμβοι γλίστρησαν στο διάγραμμα, αλλά οι κύβοι στη μνήμη έμειναν ακίνητοι.",
      why: "Η σειρά της λίστας ζει στους δείκτες, όχι στις θέσεις μνήμης.",
      observe: "Ο πίνακας θα μετακινούσε το 23 και το 42 στη μνήμη.",
      callout: {
        title: "Κόστος",
        text: "O(1), εφόσον στέκεσαι ήδη στον κόμβο prev. Το να τον βρεις κοστίζει O(n).",
      },
    }),
  },
  {
    id: "bypass",
    title: "Διαγραφή με παράκαμψη",
    kind: "delete",
    view: () => ({
      title: "Διαγραφή με παράκαμψη",
      badge: "Διαγραφή",
      body: [
        "Για να αφαιρέσεις το 15, κάνε τον προηγούμενο κόμβο (8) να δείχνει κατευθείαν μετά από αυτό: στον 31.",
        `Ο 15 δείχνει ακόμη στον 31, αλλά κανείς δεν δείχνει στον 15. Βγαίνει από τη σειρά και η λίστα κλείνει χωρίς αυτόν: **${list(DEL.after)}**.`,
      ],
      what: "Ο κόκκινος κόμβος πήγε πίσω από τη λίστα. Το βέλος του υπάρχει ακόμη, αλλά κανένα βέλος δεν καταλήγει σε αυτόν.",
      why: "Χρειάζεσαι τον **προηγούμενο** κόμβο, γιατί αυτός κρατά τον δείκτη που πρέπει να αλλάξει. Σε απλά συνδεδεμένη λίστα δεν μπορείς να πας πίσω.",
      observe:
        "Στη Java ο garbage collector θα ελευθερώσει τη μνήμη του 15 κάποια στιγμή. Στη C θα έπρεπε να καλέσεις free.",
      callout: {
        title: "Κόστος",
        text: "Μία εγγραφή δείκτη: O(1), πάλι εφόσον στέκεσαι ήδη στον προηγούμενο κόμβο.",
      },
    }),
  },
  {
    id: "front",
    title: "Εισαγωγή στην αρχή",
    kind: "front",
    view: () => ({
      title: "Εισαγωγή στην αρχή",
      badge: "Το δυνατό σημείο",
      body: [
        `Βάλε το ${FRONT.value} πρώτο: νέος κόμβος, ο δείκτης του δείχνει στο σημερινό head, και το head δείχνει πια σε αυτόν.`,
        `Τρία βήματα, πάντα ίδια, όσο μεγάλη κι αν είναι η λίστα: **${list(PF.after)}**. Ο πίνακας θα μετακινούσε **όλα** τα στοιχεία.`,
      ],
      what: "Πάτα **Εκτέλεση**: ο νέος κόμβος εμφανίζεται, δείχνει στον 8, και το chip head αλλάζει διεύθυνση.",
      why: "Η αρχή της λίστας είναι το μόνο σημείο όπου «στέκεσαι» πάντα χωρίς ψάξιμο: το head.",
      observe:
        "Για το τέλος της λίστας θα χρειαζόταν διάσχιση O(n), εκτός αν κρατάς και δείκτη tail.",
      callout: {
        title: "Στην πράξη",
        text: "Έτσι λειτουργεί μια στοίβα πάνω σε λίστα: push και pop στην αρχή, O(1).",
      },
    }),
  },
  {
    id: "trade",
    title: "Τι ανταλλάσσεις",
    kind: "recap",
    view: () => ({
      title: "Τι ανταλλάσσεις",
      badge: "Ανακεφαλαίωση",
      body: [
        `Η λίστα είναι πια ${list(PF.after)}. Ο 15 που αφαιρέθηκε δεν φαίνεται πια: η θέση του ${addrOf(INS.after, 15)} είναι ελεύθερη.`,
        "Οι συνδεδεμένες λίστες κάνουν φθηνή την εισαγωγή και τη διαγραφή εκεί όπου στέκεσαι. Το πληρώνουν με αργή πρόσβαση στο k-οστό στοιχείο και έναν επιπλέον δείκτη ανά στοιχείο.",
      ],
      what: "Στο πάνελ, ο πίνακας κόστους συγκρίνει λίστα και πίνακα για κάθε πράξη.",
      why: "Ένας κόμβος στη Java κοστίζει πολύ περισσότερο από την τιμή του: header αντικειμένου και αναφορά next.",
      observe:
        "Στην πράξη, το ArrayList είναι σχεδόν πάντα πιο γρήγορο από το LinkedList, εκτός αν αφαιρείς και προσθέτεις συνεχώς στη μέση με iterator.",
      callout: {
        title: "Κανόνας",
        text: "Πολλές εισαγωγές και διαγραφές εκεί όπου βρίσκεσαι: λίστα. Πολλά «δώσε μου το k-οστό»: πίνακας.",
      },
    }),
  },
];

/** Execution context of step `k`. */
export function llCtx(k: number): LLCtx {
  const def = LL_STEPS[k];
  const one = (t: Trace<ListState>[number]) => ({
    kind: def.kind,
    idle: t.state,
    micro: [],
    counters: t.counters ?? {},
    note: t.message,
  });
  const full = (t: Trace<ListState>): LLCtx => {
    const last = t[t.length - 1];
    return {
      kind: def.kind,
      idle: last.state,
      micro: t,
      counters: last.counters ?? {},
      note: last.message,
    };
  };
  switch (def.kind) {
    case "intro":
      return { kind: "intro", idle: START, micro: [], counters: {} };
    case "get":
      return full(GET.trace);
    case "insert":
      return one(INS.trace[def.at!]);
    case "delete":
      return one(DEL.trace[0]);
    case "front":
      return full(PF.trace);
    case "recap":
      return { kind: "recap", idle: PF.after, micro: [], counters: {} };
  }
}

export function llSearchText(): { title: string; text: string }[] {
  return LL_STEPS.map((s, k) => {
    const v = s.view(llCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}

export const CODE_PREFIX: Record<LLKind, string> = {
  intro: "nd",
  get: "gt",
  insert: "in",
  delete: "dl",
  front: "pf",
  recap: "nd",
};
export const RUNS = { get: GET, insert: INS, del: DEL, front: PF };
