/**
 * Visual story of "Fast & Slow Pointers": find the middle of 4 → 9 → 15 → 22
 * → 30 in one pass, then of the same list with 37 added (even length). Then a
 * bug makes 37 point back to 15: the same two cursors detect the loop, and a
 * second phase finds where it starts. Steps are slices of three runs.
 */
import type { StepView } from "@/components/workspace/StepExplanationPanel";
import {
  makeList,
  shape,
  traceCycle,
  traceEntry,
  traceMiddle,
  valueOf,
  type FSState,
} from "@/lib/algorithms/fast-slow/floyd";
import type { Trace } from "@/lib/trace/types";

export type FSKind = "intro" | "middle" | "even" | "loop" | "cycle" | "entry" | "recap";

export const ODD = makeList([4, 9, 15, 22, 30]);
export const EVEN = makeList([4, 9, 15, 22, 30, 37]);
/** the bug: 37 points back to 15 (index 2) instead of null */
export const LOOP = makeList([4, 9, 15, 22, 30, 37], 2);

const MID = traceMiddle(ODD);
const MID6 = traceMiddle(EVEN);
const CYC = traceCycle(LOOP);
const ENT = traceEntry(CYC.after);

export interface FSCtx {
  kind: FSKind;
  idle: FSState;
  micro: Trace<FSState>;
  counters: Record<string, number>;
  line: string;
  note?: string;
}

export interface FSStep {
  id: string;
  title: string;
  kind: FSKind;
  /** slice of the run: trace indices from..to (inclusive) */
  from?: number;
  to?: number;
  view(ctx: FSCtx): StepView;
}

const val = (s: FSState, id: string | null | undefined) => valueOf(s, id ?? null);
const at = (t: Trace<FSState>, k: number) => t[k].state;
const SHAPE = shape(LOOP);
const roundsTo = (t: Trace<FSState>, k: number) => t[k].counters!.rounds;
const meetRound = CYC.after.rounds.length;
const n5 = ODD.nodes.length;
const n6 = EVEN.nodes.length;

export const FS_STEPS: FSStep[] = [
  {
    id: "two-speeds",
    title: "Δύο δρομείς, δύο ταχύτητες",
    kind: "intro",
    view: () => ({
      title: "Δύο δρομείς, δύο ταχύτητες",
      badge: "Έννοια",
      body: [
        "Η συνδεδεμένη λίστα δεν έχει δείκτες θέσης και δεν ξέρει το μήκος της. Για να βρεις το μέσο, θα μπορούσες να τη διασχίσεις μία φορά για να μετρήσεις, και άλλη μισή για να φτάσεις στη μέση.",
        "Ή στέλνεις **δύο δρομείς** μαζί: ο **slow** κάνει ένα άλμα κάθε γύρο, ο **fast** δύο.",
      ],
      what: "Και οι δύο δρομείς ξεκινούν από το head. Ο slow είναι τιρκουάζ, ο fast πορτοκαλί.",
      why: "Ο fast τρέχει με διπλή ταχύτητα. Όταν τελειώσει τη διαδρομή, ο slow θα έχει κάνει ακριβώς τη μισή.",
      observe: `Η λίστα έχει ${n5} κόμβους και τελειώνει στο null (το διακεκομμένο πλακίδιο).`,
      callout: { title: "Γνωστό και ως", text: "Η χελώνα και ο λαγός (ο αλγόριθμος του Floyd)." },
    }),
  },
  {
    id: "one-round",
    title: "Ένας γύρος",
    kind: "middle",
    from: 0,
    to: 1,
    view: () => ({
      title: "Ένας γύρος",
      badge: "Βήμα",
      body: [
        "Σε κάθε γύρο ο slow ακολουθεί **έναν** δείκτη next και ο fast **δύο**.",
        `Μετά τον πρώτο γύρο ο slow είναι στο ${val(at(MID.trace, 1), at(MID.trace, 1).slow)} και ο fast στο ${val(at(MID.trace, 1), at(MID.trace, 1).fast)}. Ο fast απέχει πάντα από το head διπλάσια απόσταση από τον slow.`,
      ],
      what: "Πάτα **Εκτέλεση**. Τα βέλη που ακολούθησε ο καθένας παίρνουν το χρώμα του: ένα τιρκουάζ, δύο πορτοκαλί.",
      why: "Ο fast δεν πηδά στη μνήμη: διαβάζει κι αυτός δείκτες next, απλώς δύο ανά γύρο.",
      observe: "Το πρώτο βέλος το ακολούθησαν και οι δύο, γι' αυτό έχει δύο χρώματα.",
    }),
  },
  {
    id: "middle",
    title: "Το μέσο",
    kind: "middle",
    from: 1,
    to: 3,
    view: () => {
      const end = MID.after;
      return {
        title: "Το μέσο",
        badge: "Αποτέλεσμα",
        body: [
          `Άλλος ένας γύρος, και ο fast είναι στον τελευταίο κόμβο (${val(end, end.fast)}): δεν μπορεί να κάνει δύο ακόμη άλματα, άρα η διαδρομή σταματά.`,
          `Ο fast κάλυψε όλη τη λίστα (${end.fastHops} άλματα), ο slow τη μισή (${end.slowHops}). Άρα ο slow στέκεται στο μέσο: **${val(end, end.slow)}**.`,
        ],
        what: "Ο έλεγχος του while αποτυγχάνει: fast.next είναι null. Η συνάρτηση επιστρέφει τον slow.",
        why: `Μετά από k γύρους, ο slow έχει κάνει k άλματα και ο fast 2k. Όταν ο fast φτάσει στο τέλος, ο slow είναι στη μέση. Εδώ χρειάστηκαν ${roundsTo(MID.trace, MID.trace.length - 1)} γύροι.`,
        observe: "Δεν μετρήσαμε πόσοι είναι οι κόμβοι. Η λίστα διασχίστηκε μία φορά.",
        callout: {
          title: "Κόστος",
          text: "Ένα πέρασμα, χωρίς μέτρημα, και μόνο δύο μεταβλητές επιπλέον μνήμη: O(n) χρόνος, O(1) μνήμη.",
        },
      };
    },
  },
  {
    id: "even",
    title: "Ζυγό πλήθος",
    kind: "even",
    view: () => {
      const end = MID6.after;
      return {
        title: "Ζυγό πλήθος",
        badge: "Ακραία περίπτωση",
        body: [
          `Πρόσθεσε το 37: τώρα οι κόμβοι είναι ${n6} και υπάρχουν **δύο** μεσαίοι, ο 15 και ο 22.`,
          `Αυτή τη φορά ο fast δεν σταματά στον τελευταίο κόμβο: κάνει το δεύτερο άλμα του και βγαίνει στο null. Ο slow σταματά στο **${val(end, end.slow)}**, τον δεύτερο από τους δύο μεσαίους.`,
        ],
        what: "Πάτα **Εκτέλεση**. Στον τελευταίο γύρο ο fast προσγειώνεται στο πλακίδιο null.",
        why: "Η συνθήκη `fast != null && fast.next != null` αφήνει τον fast να φύγει από τη λίστα όταν το πλήθος είναι ζυγό. Τότε ο slow έχει κάνει ένα άλμα περισσότερο.",
        observe: `${roundsTo(MID6.trace, MID6.trace.length - 1)} γύροι. Ο fast έκανε ${end.fastHops} άλματα, όσοι και οι κόμβοι.`,
        callout: {
          title: "Αν θέλεις τον πρώτο μεσαίο",
          text: "Γράψε τη συνθήκη `fast.next != null && fast.next.next != null`. Αυτή χρειάζεται όταν κόβεις τη λίστα στα δύο, για παράδειγμα στο merge sort.",
        },
      };
    },
  },
  {
    id: "loop",
    title: "Λίστα με κύκλο",
    kind: "loop",
    view: () => ({
      title: "Λίστα με κύκλο",
      badge: "Πρόβλημα",
      body: [
        `Τώρα ένα bug: ο τελευταίος κόμβος (${val(LOOP, SHAPE.order.at(-1))}) δεν δείχνει στο null, αλλά πίσω μέσα στη λίστα, στο ${val(LOOP, SHAPE.entry)}. Η λίστα δεν έχει πια τέλος.`,
        "Ό,τι διασχίζει αυτή τη λίστα «μέχρι το null» θα κάνει γύρους για πάντα. Πώς το καταλαβαίνει ένα πρόγραμμα χωρίς να θυμάται κάθε κόμβο που έχει δει;",
      ],
      what: `Ο κόκκινος δείκτης κλείνει τον κύκλο. Οι κόμβοι του κύκλου στήθηκαν σε δαχτυλίδι: ${SHAPE.mu} κόμβοι πριν από αυτόν, ${SHAPE.lambda} μέσα του.`,
      why: "Ο προφανής τρόπος είναι ένα σύνολο (HashSet) με όσους κόμβους έχεις επισκεφθεί: μόλις ξαναδείς κάποιον, έχεις κύκλο. Κοστίζει όμως O(n) μνήμη.",
      observe: "Το σχήμα μοιάζει με το γράμμα ρ: μια ουρά που καταλήγει σε δαχτυλίδι.",
    }),
  },
  {
    id: "send-round",
    title: "Στείλ' τους γύρω",
    kind: "cycle",
    from: 0,
    to: 2,
    view: () => {
      const s = at(CYC.trace, 2);
      return {
        title: "Στείλ' τους γύρω",
        badge: "Βήμα",
        body: [
          `Ίδιοι δύο δρομείς, ίδιος κανόνας. Μετά από δύο γύρους ο slow είναι στο ${val(s, s.slow)} και ο fast στο ${val(s, s.fast)}.`,
          "Ο slow μόλις μπήκε στον κύκλο. Ο fast είναι ήδη μέσα και δεν πρόκειται να βρει null: έχει πάντα κάπου να πάει.",
        ],
        what: "Πάτα **Εκτέλεση**. Στη μέση του δαχτυλιδιού εμφανίζεται η απόσταση: πόσα άλματα χρειάζεται ο fast για να φτάσει τον slow.",
        why: "Μόλις μπουν και οι δύο στον κύκλο, δεν υπάρχει πια «μπροστά» και «πίσω»: ο fast απλώς κυνηγά τον slow γύρω από το δαχτυλίδι.",
        observe: `Απόσταση fast → slow: ${s.rounds.at(-1)!.gap}.`,
      };
    },
  },
  {
    id: "behind",
    title: "Ο fast έρχεται από πίσω",
    kind: "cycle",
    from: 2,
    to: 3,
    view: () => {
      const s = at(CYC.trace, 3);
      return {
        title: "Ο fast έρχεται από πίσω",
        badge: "Βήμα",
        body: [
          `Ο fast ακολουθεί τον δείκτη που γυρίζει πίσω και πέφτει στο ${val(s, s.fast)}, από όπου ο slow μόλις έφυγε. Ο slow είναι ένα βήμα μπροστά, στο ${val(s, s.slow)}.`,
          "Σε κάθε γύρο ο fast κάνει δύο άλματα και ο slow ένα: η απόσταση ανάμεσά τους μικραίνει **κατά ένα**.",
        ],
        what: "Ο ένας από τους δύο πορτοκαλί δείκτες του γύρου είναι αυτός που κλείνει τον κύκλο.",
        why: "Επειδή η απόσταση πέφτει ακριβώς κατά ένα, ο fast δεν μπορεί να «πηδήξει πάνω» από τον slow: θα περάσει υποχρεωτικά από το 0.",
        observe: `Απόσταση fast → slow: ${s.rounds.at(-2)!.gap} → ${s.rounds.at(-1)!.gap}. Ο πίνακας γύρων στο πάνελ το δείχνει.`,
      };
    },
  },
  {
    id: "meet",
    title: "Συναντιούνται",
    kind: "cycle",
    from: 3,
    to: 4,
    view: () => {
      const s = CYC.after;
      return {
        title: "Συναντιούνται",
        badge: "Αποτέλεσμα",
        body: [
          `Έναν γύρο μετά είναι στον ίδιο κόμβο, στο **${val(s, s.met)}**. Δύο δρομείς που προχωρούν μόνο μπροστά με διαφορετική ταχύτητα μπορούν να συναντηθούν μόνο αν η λίστα γυρίζει πίσω στον εαυτό της: **υπάρχει κύκλος**.`,
          "Αν δεν υπήρχε, ο fast θα έφτανε απλώς στο τέλος, όπως πριν.",
        ],
        what: `Ο κόμβος της συνάντησης γίνεται πράσινος. ${meetRound} γύροι: ο slow έκανε ${s.slowHops} άλματα, ο fast ${s.fastHops}.`,
        why: `Από τη στιγμή που μπαίνει ο slow στον κύκλο, ο fast τον πιάνει σε λιγότερους από λ = ${SHAPE.lambda} γύρους. Συνολικά O(n) γύροι.`,
        observe: "Ο κόμβος της συνάντησης δεν είναι απαραίτητα η αρχή του κύκλου. Εδώ δεν είναι.",
        callout: {
          title: "Κόστος",
          text: "O(n) χρόνος και O(1) μνήμη. Ένα HashSet με όσους κόμβους έχεις δει θα κόστιζε O(n) μνήμη.",
        },
      };
    },
  },
  {
    id: "entry",
    title: "Πού αρχίζει ο κύκλος",
    kind: "entry",
    view: () => {
      const s = ENT.after;
      return {
        title: "Πού αρχίζει ο κύκλος",
        badge: "Δεύτερη φάση",
        body: [
          "Για να διορθώσεις το bug πρέπει να ξέρεις **πού** ξεκινά ο κύκλος. Γύρνα τον slow στο head, άφησε τον fast στο σημείο συνάντησης, και κινήσου με **ένα** άλμα ο καθένας.",
          `Συναντιούνται ξανά ακριβώς στην αρχή του κύκλου: στο **${val(s, s.entry)}**. Χρειάστηκαν ${s.rounds.length} άλματα, όσοι και οι κόμβοι πριν από τον κύκλο (μ = ${SHAPE.mu}).`,
        ],
        what: "Πάτα **Εκτέλεση**. Και οι δύο δρομείς κινούνται τώρα με την ίδια ταχύτητα. Το πράσινο διακεκομμένο περίγραμμα θυμίζει πού συναντήθηκαν.",
        why: `Ως τη συνάντηση ο slow έκανε ${CYC.after.slowHops} άλματα και ο fast ${CYC.after.fastHops}. Η διαφορά (${CYC.after.fastHops - CYC.after.slowHops}) είναι ολόκληροι γύροι του κύκλου, άρα από το σημείο συνάντησης, μ ακόμη άλματα σε φέρνουν στην αρχή του κύκλου, όσα χρειάζεται και ο slow από το head.`,
        observe: `Για να διορθωθεί το bug, πρέπει να γίνει null ο δείκτης next του ${val(LOOP, SHAPE.order.at(-1))}: του τελευταίου κόμβου του κύκλου, που γυρίζει πίσω στην αρχή.`,
        callout: {
          title: "Στις συνεντεύξεις",
          text: "Το «βρες την αρχή του κύκλου» (Linked List Cycle II) είναι η συνέχεια που ζητούν σχεδόν πάντα μετά το «έχει κύκλο;».",
        },
      };
    },
  },
  {
    id: "recap",
    title: "Τι κοστίζει",
    kind: "recap",
    view: () => ({
      title: "Τι κοστίζει",
      badge: "Σύνοψη",
      body: [
        "Δύο δείκτες με διαφορετική ταχύτητα απαντούν σε ερωτήσεις για το **σχήμα** της λίστας χωρίς να τη μετρήσουν και χωρίς να θυμούνται τι έχουν δει: πού είναι το μέσο, αν έχει κύκλο, πού ξεκινά ο κύκλος.",
        "Το κέρδος είναι η μνήμη: O(1) αντί για O(n). Ο χρόνος μένει O(n) και στις δύο λύσεις.",
      ],
      what: "Στο πάνελ, ο πίνακας συγκρίνει τη λύση με HashSet ή μέτρημα με τη λύση των δύο δρομέων.",
      why: "Όταν η ερώτηση αφορά μια θέση που εξαρτάται από το μήκος (μέσο, k-οστός από το τέλος) ή έναν κύκλο, οι δύο ταχύτητες κάνουν τη δουλειά ενός μετρητή.",
      observe: `Η λίστα του bug: ${SHAPE.mu} κόμβοι πριν από τον κύκλο και ${SHAPE.lambda} μέσα σε αυτόν, με αρχή το ${val(LOOP, SHAPE.entry)}.`,
      callout: {
        title: "Ίδια ιδέα αλλού",
        text: "Ο ίδιος αλγόριθμος βρίσκει κύκλους σε κάθε ακολουθία x → f(x): για παράδειγμα στο «Happy Number» και στο «Find the Duplicate Number».",
      },
    }),
  },
];

/** Execution context of step `k`. */
export function fsCtx(k: number): FSCtx {
  const def = FS_STEPS[k];
  const slice = (t: Trace<FSState>, from = 0, to = t.length - 1): FSCtx => {
    const last = t[to];
    return {
      kind: def.kind,
      idle: last.state,
      micro: t.slice(from, to + 1),
      counters: last.counters ?? {},
      line: last.line ?? "start",
      note: last.message,
    };
  };
  switch (def.kind) {
    case "intro": {
      const c = slice(MID.trace, 0, 0);
      return { ...c, micro: [] };
    }
    case "middle":
      return slice(MID.trace, def.from, def.to);
    case "even":
      return slice(MID6.trace);
    case "loop": {
      const c = slice(CYC.trace, 0, 0);
      return {
        ...c,
        micro: [],
        note: `Ο 37 δείχνει στο ${val(LOOP, SHAPE.entry)}: μια διάσχιση «μέχρι το null» δεν τελειώνει ποτέ.`,
      };
    }
    case "cycle":
      return slice(CYC.trace, def.from, def.to);
    case "entry":
      return slice(ENT.trace);
    case "recap":
      return { ...slice(ENT.trace), micro: [] };
  }
}

export function fsSearchText(): { title: string; text: string }[] {
  return FS_STEPS.map((s, k) => {
    const v = s.view(fsCtx(k));
    return {
      title: s.title,
      text: [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" "),
    };
  });
}

export const CODE_PREFIX: Record<FSKind, string> = {
  intro: "md",
  middle: "md",
  even: "md",
  loop: "cy",
  cycle: "cy",
  entry: "en",
  recap: "en",
};
export const RUNS = { middle: MID, even: MID6, cycle: CYC, entry: ENT };
