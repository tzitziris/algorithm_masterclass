/**
 * Visual story of "Merge Intervals": five bookings, out of order. Steps 2–7
 * are consecutive slices of ONE real merge run; step 8 sweeps the same
 * bookings to count how many rooms are needed at the same time.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  traceMerge,
  traceRooms,
  type Interval,
  type MergeState,
  type RoomsState,
} from "@/lib/algorithms/merge-intervals/intervals";
import type { Trace } from "@/lib/trace/types";

export type MIKind = "intro" | "merge" | "rooms";

export const BOOKINGS: Interval[] = [
  { id: "A", s: 8, e: 10 },
  { id: "B", s: 1, e: 3 },
  { id: "C", s: 15, e: 18 },
  { id: "D", s: 2, e: 6 },
  { id: "E", s: 10, e: 12 },
];
export const T0 = 0;
export const T1 = 19;

export type MIState = { mode: "merge"; s: MergeState } | { mode: "rooms"; s: RoomsState };

export interface MICtx {
  kind: MIKind;
  idle: MIState;
  micro: Trace<MIState>;
  counters: Record<string, number>;
  note?: string;
  merged: { s: number; e: number }[];
  rooms: number;
}

export interface MIStep {
  id: string;
  title: string;
  kind: MIKind;
  /** merge steps: trace indexes [from, to] */
  span?: [number, number];
  view(ctx: MICtx): StepView;
}

const STORY = traceMerge(BOOKINGS);
const ROOMS = traceRooms(BOOKINGS);
const st = (i: number) => STORY.trace[i].state;
const spanText = (m: { s: number; e: number }) => `[${m.s}, ${m.e}]`;

export const MI_STEPS: MIStep[] = [
  {
    id: "overlapping",
    title: "Επικαλυπτόμενα διαστήματα",
    kind: "intro",
    view: () => ({
      title: "Επικαλυπτόμενα διαστήματα",
      badge: "Πρόβλημα",
      body: [
        `Πέντε κρατήσεις σε έναν άξονα χρόνου, με τη σειρά που ήρθαν. Κάθε σανίδα είναι μία κράτηση, από την ώρα που ξεκινά ως την ώρα που τελειώνει. Κάποιες επικαλύπτονται.`,
        "Θέλουμε να ενώσουμε όσες επικαλύπτονται, ώστε να μείνει μια λίστα από **χωριστά** διαστήματα απασχόλησης. Το χρειάζονται ημερολόγια, allocators μνήμης, εργαλεία γονιδιώματος.",
      ],
      what: "Ο χρόνος τρέχει από αριστερά προς τα δεξιά. Η κάθε σειρά είναι μία κράτηση· η μπροστινή σειρά θα κρατήσει το αποτέλεσμα.",
      why: "Χωρίς σειρά, κάθε διάστημα θα έπρεπε να συγκριθεί με κάθε άλλο: O(n²) ζεύγη.",
      observe: "Τα B και D επικαλύπτονται· τα A και E απλώς ακουμπούν στο 10.",
    }),
  },
  {
    id: "sort",
    title: "Ταξινόμηση κατά αρχή",
    kind: "merge",
    span: [0, 0],
    view: () => ({
      title: "Ταξινόμηση κατά αρχή",
      badge: "Προετοιμασία",
      body: [
        `Βάλε τα διαστήματα στη σειρά με την οποία **ξεκινούν**: ${st(0)
          .items.map((it) => `${it.id} (${it.s})`)
          .join(", ")}.`,
        "Με αυτή τη σειρά, ό,τι επικαλύπτει ένα διάστημα έρχεται **αμέσως μετά** από αυτό. Ένα πέρασμα θα αρκεί.",
      ],
      what: "Οι σανίδες άλλαξαν σειρές: τώρα ξεκινούν όλο και πιο δεξιά καθώς πλησιάζουν μπροστά.",
      why: "Αν ένα επόμενο διάστημα δεν επικαλύπτει το τρέχον τμήμα, κανένα μεταγενέστερο δεν μπορεί να το επικαλύψει: όλα ξεκινούν ακόμη πιο αργά.",
      observe: "Η ταξινόμηση κοστίζει O(n log n) και είναι το ακριβότερο κομμάτι.",
    }),
  },
  {
    id: "start-run",
    title: "Ξεκίνα ένα τμήμα",
    kind: "merge",
    span: [1, 1],
    view: () => ({
      title: "Ξεκίνα ένα τμήμα",
      badge: "Βήμα",
      body: [
        `Το αποτέλεσμα ξεκινά με το πρώτο διάστημα: ένα **τρέχον τμήμα** ${spanText(st(1).merged[0])}.`,
        "Η διακεκομμένη γραμμή είναι το τέλος του τμήματος: μόνο με αυτήν θα συγκρίνουμε.",
      ],
      what: "Στη μπροστινή σειρά εμφανίζεται η πρώτη σανίδα του αποτελέσματος (μπλε: ακόμη ανοιχτή).",
      why: "Το τρέχον τμήμα συνοψίζει όλα τα διαστήματα που έχουν ενωθεί μέχρι τώρα με έναν αριθμό: το τέλος του.",
      observe: "Δεν χρειάζεται να θυμόμαστε τα επιμέρους διαστήματα του τμήματος.",
    }),
  },
  {
    id: "overlap",
    title: "Επικάλυψη: τέντωσε",
    kind: "merge",
    span: [2, 2],
    view: () => ({
      title: "Επικάλυψη: τέντωσε",
      badge: "Βήμα",
      body: [
        `Το D ξεκινά στο 2. Το τμήμα δεν τελειώνει πριν από το 3, άρα επικαλύπτονται. Τέντωσε το τμήμα ως εκεί που τελειώνει το D: **${st(2).merged[0].e}**.`,
        "Συγκρίθηκαν μόνο δύο αριθμοί: η αρχή του D και το τέλος του τμήματος.",
      ],
      what: "Η σανίδα του αποτελέσματος μάκρυνε (κίτρινη) και η γραμμή σάρωσης έμεινε στο παλιό τέλος, εκεί όπου έγινε η σύγκριση.",
      why: "Τέλος = max(τέλος τμήματος, τέλος D): αν το D ήταν ολόκληρο μέσα στο τμήμα, το τέλος δεν θα άλλαζε.",
      observe: "Το D και το B είναι πια ένα: [1, 6].",
    }),
  },
  {
    id: "gap",
    title: "Κενό: ξεκίνα ξανά",
    kind: "merge",
    span: [3, 3],
    view: () => ({
      title: "Κενό: ξεκίνα ξανά",
      badge: "Βήμα",
      body: [
        "Το A ξεκινά στο 8, αφού το τμήμα έχει τελειώσει στο 6. Υπάρχει κενό, άρα το τμήμα **κλείνει**: το κρατάμε στο αποτέλεσμα.",
        "Και ξεκινά νέο τμήμα από το A: [8, 10].",
      ],
      what: "Η πρώτη σανίδα του αποτελέσματος έγινε πράσινη (κλειστή)· δίπλα της ανοίγει νέα μπλε. Η γραμμή σάρωσης στο 6 είναι κόκκινη: εκεί βρέθηκε το κενό.",
      why: "Αφού τα διαστήματα είναι ταξινομημένα, κανένα επόμενο δεν θα ξεκινήσει πριν από το 8: το [1, 6] δεν θα ξαναχρειαστεί.",
      observe: "Ένα κλειστό τμήμα δεν αλλάζει ποτέ ξανά.",
    }),
  },
  {
    id: "touch",
    title: "Όταν απλώς ακουμπούν",
    kind: "merge",
    span: [4, 4],
    view: () => ({
      title: "Όταν απλώς ακουμπούν",
      badge: "Ακραία περίπτωση",
      body: [
        "Το E ξεκινά στο 10, ακριβώς εκεί που τελειώνει το τμήμα. Επειδή τα διαστήματα είναι **κλειστά** ([8, 10] περιέχει το 10), ακουμπούν και συγχωνεύονται: [8, 12].",
        "Η συνθήκη είναι `start ≤ end`. Με `<` θα έμεναν χωριστά.",
      ],
      what: "Η γραμμή σάρωσης στο 10 αγγίζει ακριβώς την αρχή του E· το τμήμα τεντώνεται ως το 12.",
      why: "Η εκφώνηση αποφασίζει: για κρατήσεις αιθουσών ([10:00, 11:00) ημιανοιχτά) το 10 δεν συγκρούεται, για κλειστά διαστήματα αριθμών ναι.",
      observe: "Πάντα ρώτα: «τα άκρα ανήκουν στο διάστημα;»",
      callout: {
        title: "Προσοχή",
        text: "Το `≤` ή `<` είναι η πιο συχνή αιτία λάθους σε προβλήματα διαστημάτων.",
      },
    }),
  },
  {
    id: "result",
    title: "Τρία χωριστά τμήματα",
    kind: "merge",
    span: [5, 6],
    view: ({ merged }) => ({
      title: "Τρία χωριστά τμήματα",
      badge: "Αποτέλεσμα",
      body: [
        `Το C (15) αφήνει κενό μετά το 12, κλείνει το [8, 12] και ανοίγει το τελευταίο τμήμα. Στο τέλος κρατάμε και αυτό. Πέντε κρατήσεις έγιναν **${merged.length}** χωριστά τμήματα: ${merged.map(spanText).join(", ")}.`,
        "Κάθε διάστημα εξετάστηκε μία φορά μετά την ταξινόμηση. Χωρίς ταξινόμηση, κάθε διάστημα θα έπρεπε να ελεγχθεί με κάθε άλλο.",
      ],
      what: "Πάτα **Εκτέλεση** για τα δύο τελευταία βήματα. Η μπροστινή σειρά είναι το αποτέλεσμα: όλες οι σανίδες πράσινες.",
      why: "Ταξινόμηση O(n log n), μετά ένα πέρασμα O(n): σύνολο O(n log n).",
      observe: "Το αποτέλεσμα βγαίνει ήδη ταξινομημένο.",
      callout: {
        title: "Κόστος",
        text: "O(n log n) για την ταξινόμηση, O(n) για το πέρασμα, O(n) μνήμη για το αποτέλεσμα.",
      },
    }),
  },
  {
    id: "rooms",
    title: "Πόσες αίθουσες χρειάζονται",
    kind: "rooms",
    view: ({ rooms }) => ({
      title: "Πόσες αίθουσες χρειάζονται",
      badge: "Παραλλαγή",
      body: [
        "Άλλη ερώτηση πάνω στα ίδια διαστήματα: αν κάθε κράτηση είναι μια συνάντηση, πόσες αίθουσες χρειάζονται **ταυτόχρονα**; Σάρωσε τον χρόνο: κάθε αρχή +1, κάθε τέλος −1.",
        `Το μέγιστο πλήθος συναντήσεων σε εξέλιξη είναι **${rooms}**: τόσες αίθουσες αρκούν.`,
      ],
      what: "Πάτα **Εκτέλεση**: η γραμμή σάρωσης πηδά από γεγονός σε γεγονός. Οι πορτοκαλί σανίδες είναι σε εξέλιξη.",
      why: "Τα γεγονότα ταξινομούνται κατά χρόνο, με τα τέλη πριν από τις αρχές στην ίδια στιγμή (μια συνάντηση που τελειώνει στις 10 ελευθερώνει την αίθουσα για αυτή που ξεκινά στις 10).",
      observe:
        "Εδώ τα ακουμπισμένα A και E ΔΕΝ συγκρούονται: άλλη ερώτηση, άλλη σύμβαση για τα άκρα.",
      callout: {
        title: "Interview",
        text: "«Meeting Rooms II»: σάρωση γεγονότων ή min-heap με τις ώρες λήξης, O(n log n).",
      },
    }),
  },
];

/** Execution context of step `k`. */
export function miCtx(k: number): MICtx {
  const def = MI_STEPS[k];
  const base = {
    kind: def.kind,
    merged: STORY.merged.map((m) => ({ s: m.s, e: m.e })),
    rooms: ROOMS.rooms,
  };
  if (def.kind === "intro") {
    const s: MergeState = { items: [...BOOKINGS], sorted: false, merged: [], open: false };
    return { ...base, idle: { mode: "merge", s }, micro: [], counters: {} };
  }
  if (def.kind === "rooms") {
    const last = ROOMS.trace[ROOMS.trace.length - 1];
    return {
      ...base,
      idle: { mode: "rooms", s: last.state },
      micro: ROOMS.trace.map((t) => ({ ...t, state: { mode: "rooms", s: t.state } })),
      counters: last.counters ?? {},
      note: last.message,
    };
  }
  const [a, b] = def.span!;
  const micro = STORY.trace.slice(a, b + 1);
  const last = micro[micro.length - 1];
  return {
    ...base,
    idle: { mode: "merge", s: last.state },
    micro:
      micro.length > 1 ? micro.map((t) => ({ ...t, state: { mode: "merge", s: t.state } })) : [],
    counters: last.counters ?? {},
    note: last.message,
  };
}

export function miSearchText(): { title: string; text: string }[] {
  return MI_STEPS.map((s, k) => {
    const v = s.view(miCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}

export const CODE_PREFIX: Record<MIKind, string> = { intro: "mg", merge: "mg", rooms: "rm" };
export const STORY_TRACE = STORY.trace;
