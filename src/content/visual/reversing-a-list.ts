/**
 * Visual story of "Reversing a List": 6 → 14 → 23 → 31 at scattered heap
 * addresses is reversed in place with prev / cur / next. Steps 2–8 are slices
 * of one run (one pointer write at a time); step 9 runs the classic bug where
 * next is not saved, on the original list.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  hex,
  makeRevList,
  traceReverse,
  traceReverseBroken,
  valuesFrom,
  type RevState,
} from "@/lib/algorithms/reversing-a-list/reverse";
import type { Trace } from "@/lib/trace/types";

export type RevKind = "intro" | "reverse" | "broken" | "recap";

export const START = makeRevList([6, 14, 23, 31], [0x24, 0x10, 0x2c, 0x18]);
const REV = traceReverse(START);
const BROKEN = traceReverseBroken(START);

export interface RevCtx {
  kind: RevKind;
  idle: RevState;
  micro: Trace<RevState>;
  counters: Record<string, number>;
  line: string;
  note?: string;
}

export interface RevStep {
  id: string;
  title: string;
  kind: RevKind;
  from?: number;
  to?: number;
  view(ctx: RevCtx): StepView;
}

const read = (s: RevState, id: string | null | undefined) =>
  valuesFrom(s, id).join(" → ") || "τίποτα";
const at = (k: number) => REV.trace[k].state;
const v = (s: RevState, id: string | null | undefined) =>
  id ? String(s.nodes.find((n) => n.id === id)!.v) : "null";
const addr = (val: number) => hex(START.nodes.find((n) => n.v === val)!.addr);
const fwd = read(START, START.head);
const back = read(REV.after, REV.after.head);

export const REV_STEPS: RevStep[] = [
  {
    id: "turn-around",
    title: "Γύρνα κάθε δείκτη ανάποδα",
    kind: "intro",
    view: () => ({
      title: "Γύρνα κάθε δείκτη ανάποδα",
      badge: "Πρόβλημα",
      body: [
        `Η λίστα διαβάζεται ${fwd}. Θέλουμε να διαβάζεται ανάποδα: ${back}.`,
        "Σε πίνακα θα αντάλλασσες τιμές. Σε συνδεδεμένη λίστα οι κόμβοι μένουν ακριβώς εκεί που είναι: αρκεί να **γυρίσει ανάποδα κάθε δείκτης**.",
      ],
      what: "Κάθε κόμβος έχει την τιμή του και ένα μπλοκ δείκτη με τη διεύθυνση του επόμενου. Από κάτω, η μνήμη (heap) με τη θέση κάθε κόμβου.",
      why: "Η σειρά της λίστας δεν είναι οι θέσεις στη μνήμη, είναι οι δείκτες. Αν αλλάξεις τους δείκτες, αλλάζει η σειρά.",
      observe: `Ο τελευταίος κόμβος (31) δείχνει στο null. Μετά την αντιστροφή, στο null θα δείχνει ο πρώτος (6).`,
    }),
  },
  {
    id: "three-cursors",
    title: "Τρεις δρομείς",
    kind: "reverse",
    from: 0,
    to: 1,
    view: () => ({
      title: "Τρεις δρομείς",
      badge: "Προετοιμασία",
      body: [
        `Αν γυρίσεις τώρα τον δείκτη του 6, θα κόψεις την υπόλοιπη λίστα. Γι' αυτό πρώτα την κρατάς: ο **next** θυμάται τον κόμβο μετά τον cur (${v(at(1), at(1).nxt)}).`,
        "Ο **prev** είναι ο κόμβος στον οποίο πρέπει να δείξει ο cur. Για τον πρώτο κόμβο δεν υπάρχει τέτοιος: είναι το null, γιατί ο 6 θα γίνει το νέο τέλος.",
      ],
      what: "Πάτα **Εκτέλεση**: ο prev ξεκινά στο null αριστερά, ο cur στο head, και μετά ο next πιάνει τον 14.",
      why: "Ο δείκτης του cur είναι ο μόνος δρόμος προς τη συνέχεια. Πριν τον αλλάξεις, κράτα ένα αντίγραφό του.",
      observe:
        "Κανένας δείκτης δεν έχει αλλάξει ακόμη: οι διευθύνσεις στα μπλοκ δείκτη είναι ίδιες.",
      callout: {
        title: "Προσοχή",
        text: "Αν ξεχάσεις να κρατήσεις τον next, η υπόλοιπη λίστα γίνεται απρόσιτη τη στιγμή που γράφεις τον δείκτη. Το βήμα 9 το δείχνει.",
      },
    }),
  },
  {
    id: "turn",
    title: "Γύρνα τον δείκτη",
    kind: "reverse",
    from: 1,
    to: 2,
    view: () => ({
      title: "Γύρνα τον δείκτη",
      badge: "Εγγραφή",
      body: [
        "Τώρα είναι ασφαλές. **cur.next = prev**: ο 6 σταματά να δείχνει στον 14 και δείχνει στο null.",
        "Η λίστα είναι για λίγο σε δύο κομμάτια, και οι δρομείς κρατούν από μία άκρη τον καθένα: ο cur το γυρισμένο κομμάτι, ο next το υπόλοιπο.",
      ],
      what: `Το μπλοκ δείκτη του 6 γράφτηκε (κίτρινο): από ${addr(14)} έγινε null. Ο κόμβος έγινε πράσινος: ο δείκτης του έχει γυρίσει.`,
      why: "Μία εγγραφή δείκτη ανά κόμβο. Ο κόμβος δεν μετακινείται και η τιμή του δεν αντιγράφεται.",
      observe: "Από το head διαβάζεις τώρα μόνο το 6. Χωρίς τον next, ο 14 θα είχε χαθεί.",
    }),
  },
  {
    id: "step",
    title: "Ένα βήμα μπροστά",
    kind: "reverse",
    from: 2,
    to: 3,
    view: () => ({
      title: "Ένα βήμα μπροστά",
      badge: "Προχώρημα",
      body: [
        "Οι δρομείς προχωρούν έναν κόμβο: ο prev παίρνει τη θέση του cur, ο cur τη θέση του next.",
        "Ό,τι είναι πίσω από τον cur έχει ήδη αντιστραφεί. Ό,τι είναι από τον cur και μετά δεν έχει αγγιχτεί.",
      ],
      what: "Ο prev πηγαίνει στον 6, ο cur στον 14. Στο πάνελ, τα «δύο μισά» δείχνουν ποιο κομμάτι είναι γυρισμένο και ποιο απομένει.",
      why: "Η σειρά μετράει: πρώτα prev = cur, μετά cur = next. Αλλιώς θα έχανες τον κόμβο που μόλις γύρισες.",
      observe:
        "Ο next δεν φαίνεται για λίγο: θα πιάσει ξανά τον επόμενο στην αρχή του επόμενου γύρου.",
    }),
  },
  {
    id: "again",
    title: "Ξανά",
    kind: "reverse",
    from: 3,
    to: 6,
    view: () => ({
      title: "Ξανά",
      badge: "Βρόχος",
      body: [
        "Οι ίδιες τρεις κινήσεις: ο next πιάνει τον 23, ο δείκτης του 14 γυρίζει πίσω στον 6, και οι δρομείς προχωρούν.",
        "Σε κάθε γύρο ένας κόμβος περνά στο γυρισμένο κομμάτι.",
      ],
      what: `Πάτα **Εκτέλεση**. Το μπλοκ δείκτη του 14 γίνεται ${addr(6)}, η διεύθυνση του 6, και το βέλος του γυρίζει από πάνω προς τα αριστερά.`,
      why: "Ο βρόχος δεν χρειάζεται να ξέρει το μήκος της λίστας: σταματά όταν ο cur φτάσει στο null.",
      observe: `Το γυρισμένο κομμάτι διαβάζεται από τον prev: ${read(at(6), at(6).prev)}.`,
    }),
  },
  {
    id: "and-again",
    title: "Και ξανά",
    kind: "reverse",
    from: 6,
    to: 9,
    view: () => ({
      title: "Και ξανά",
      badge: "Βρόχος",
      body: [
        "Ο 23 δείχνει τώρα πίσω στον 14. Ο next βρίσκει τον 31: μένει ένας κόμβος.",
        `Το γυρισμένο κομμάτι είναι ${read(at(9), at(9).prev)}. Αυτό που απομένει είναι ${read(at(9), at(9).cur)}.`,
      ],
      what: "Πάτα **Εκτέλεση** και μέτρα: τρεις κινήσεις ανά κόμβο, μία από αυτές εγγραφή δείκτη.",
      why: "Κάθε κόμβος επισκέπτεται μία φορά: O(n) χρόνος.",
      observe: "Το head δείχνει ακόμη στον 6, που πια είναι το τέλος. Θα διορθωθεί στο τέλος.",
    }),
  },
  {
    id: "off-the-end",
    title: "Από την άκρη",
    kind: "reverse",
    from: 9,
    to: 12,
    view: () => ({
      title: "Από την άκρη",
      badge: "Τέλος βρόχου",
      body: [
        "Ο next είναι null. Ο 31 γυρίζει να δείχνει τον 23, και ο cur βγαίνει από την άκρη της λίστας: δεν απομένει τίποτα να γυρίσει, ο βρόχος σταματά.",
        "Ο prev στέκεται στον 31: τον τελευταίο κόμβο που επεξεργάστηκες.",
      ],
      what: "Ο cur και ο next καταλήγουν μαζί στο πλακίδιο null δεξιά.",
      why: "Ο prev είναι πάντα το πρώτο στοιχείο του γυρισμένου κομματιού. Τώρα που γύρισαν όλοι, είναι το νέο head.",
      observe: `Από τον prev η λίστα διαβάζεται ήδη ${read(at(12), at(12).prev)}.`,
    }),
  },
  {
    id: "new-head",
    title: "Νέο head",
    kind: "reverse",
    from: 12,
    to: 13,
    view: () => ({
      title: "Νέο head",
      badge: "Αποτέλεσμα",
      body: [
        "Ένα πράγμα είναι ακόμη λάθος: το head δείχνει στον 6, που τώρα είναι το τέλος. Μετακίνησέ το εκεί που είναι ο prev.",
        `Η λίστα διαβάζεται **${back}**. Κανένας κόμβος δεν μετακινήθηκε και κανένας δεν αντιγράφηκε: ένα πέρασμα και τρεις μεταβλητές επιπλέον μνήμη.`,
      ],
      what: `Το chip του head πηγαίνει στον 31 (${addr(31)}). Στη μνήμη από κάτω, όλοι οι κόμβοι είναι ακόμη στις ίδιες διευθύνσεις.`,
      why: `${START.nodes.length} κόμβοι, ${REV.after.done.length} εγγραφές δεικτών και μία για το head: ${REV.trace.at(-1)!.counters!.writes} συνολικά.`,
      observe:
        "Στην πράξη η συνάρτηση επιστρέφει τον prev και ο καλών γράφει head = reverse(head).",
      callout: { title: "Κόστος", text: "O(n) χρόνος, O(1) επιπλέον μνήμη." },
    }),
  },
  {
    id: "broken",
    title: "Αν ξεχάσεις το next",
    kind: "broken",
    view: () => ({
      title: "Αν ξεχάσεις το next",
      badge: "Συχνό λάθος",
      body: [
        "Ίδια λίστα, ίδιος βρόχος, αλλά χωρίς τη γραμμή `next = cur.next`. Η πρώτη εγγραφή, cur.next = prev, σβήνει τον μόνο δείκτη προς τον 14.",
        `Μετά ο κώδικας κάνει cur = cur.next, που μόλις έγινε null. Ο βρόχος σταματά μετά από έναν κόμβο, και η «αντεστραμμένη» λίστα είναι μόνο ${read(BROKEN.after, BROKEN.after.head)}.`,
      ],
      what: "Πάτα **Εκτέλεση**. Μετά την πρώτη εγγραφή, οι κόμβοι 14, 23 και 31 γίνονται κόκκινοι: κανένας δείκτης δεν τους φτάνει.",
      why: "Ο δείκτης next του cur είναι ο μόνος δρόμος προς τη συνέχεια. Αν τον αντικαταστήσεις χωρίς αντίγραφο, η υπόλοιπη λίστα χάνεται.",
      observe:
        "Οι χαμένοι κόμβοι πιάνουν ακόμη μνήμη στο heap. Στη Java θα τους μαζέψει ο garbage collector. Σε C θα ήταν διαρροή μνήμης.",
      callout: {
        title: "Κανόνας",
        text: "Κράτα, γύρνα, προχώρα: next = cur.next, cur.next = prev, prev = cur, cur = next. Με αυτή τη σειρά.",
      },
    }),
  },
  {
    id: "recap",
    title: "Τι κοστίζει",
    kind: "recap",
    view: () => ({
      title: "Τι κοστίζει",
      badge: "Σύνοψη",
      body: [
        "Η αντιστροφή με τρεις δείκτες είναι ένα πέρασμα με μία εγγραφή ανά κόμβο, χωρίς νέους κόμβους και χωρίς αντιγραφή τιμών.",
        "Η αναδρομική εκδοχή είναι πιο σύντομη στον κώδικα, αλλά κάθε κόμβος κρατά ένα frame στη στοίβα κλήσεων: O(n) μνήμη, και κίνδυνος StackOverflowError σε μεγάλες λίστες.",
      ],
      what: "Στο πάνελ, ο πίνακας συγκρίνει τρεις τρόπους αντιστροφής.",
      why: "Επί τόπου σημαίνει ότι αλλάζεις τους δείκτες της ίδιας της λίστας. Αν κάποιος άλλος κρατά αναφορά στο παλιό head, βλέπει πια μόνο τον 6.",
      observe: `Η λίστα κατέληξε ${back}, με τους κόμβους στις ίδιες διευθύνσεις.`,
      callout: {
        title: "Πού ξαναχρησιμοποιείται",
        text: "Στο Palindrome Linked List (αντιστροφή του δεύτερου μισού), στο Reverse Linked List II (ένα κομμάτι) και στο Reverse Nodes in k-Group. Δοκίμασε το κομμάτι [l, r] στο Εργαστήριο.",
      },
    }),
  },
];

/** Execution context of step `k`. */
export function revCtx(k: number): RevCtx {
  const def = REV_STEPS[k];
  const slice = (t: Trace<RevState>, from = 0, to = t.length - 1): RevCtx => ({
    kind: def.kind,
    idle: t[to].state,
    micro: t.slice(from, to + 1),
    counters: t[to].counters ?? {},
    line: t[to].line ?? "init",
    note: t[to].message,
  });
  switch (def.kind) {
    case "intro":
      return { kind: "intro", idle: START, micro: [], counters: {}, line: "begin" };
    case "reverse":
      return slice(REV.trace, def.from, def.to);
    case "broken":
      return slice(BROKEN.trace);
    case "recap":
      return { ...slice(REV.trace), micro: [], line: "head" };
  }
}

export function revSearchText(): { title: string; text: string }[] {
  return REV_STEPS.map((s, k) => {
    const view = s.view(revCtx(k));
    return {
      title: s.title,
      text: [view.title, ...view.body, view.what, view.why, view.observe, view.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}

export const CODE_PREFIX: Record<RevKind, string> = {
  intro: "rv",
  reverse: "rv",
  broken: "rb",
  recap: "rv",
};
export const RUNS = { reverse: REV, broken: BROKEN };
