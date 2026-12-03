/**
 * A tiny, deterministic memory machine for the "Memory & Pointers" lesson.
 *
 * Memory is a row of CELLS words of WORD bytes each, at addresses
 * BASE, BASE + 4, BASE + 8, … Every cell holds either nothing, an int,
 * an address (a pointer/reference) or null. A program is a list of
 * instructions; `traceProgram` executes them and records every micro-step
 * (read a cell, hop along a pointer, compute an address, write a cell),
 * counting reads, writes and hops. The visual lesson only replays this trace.
 */
import { TraceRecorder, type Trace } from "@/lib/trace/types";

export const BASE = 100;
export const WORD = 4;
export const CELLS = 12;

export const addrOf = (k: number) => BASE + k * WORD;
export const indexOf = (addr: number) => (addr - BASE) / WORD;

export type CellKind = "empty" | "int" | "ref" | "null";

export interface Cell {
  addr: number;
  kind: CellKind;
  /** int value, or the address held by a reference */
  value: number | null;
  /** variable name or array element label (e.g. "a[2]") */
  owner?: string;
}

export interface Focus {
  read?: number[];
  write?: number[];
  hop?: { from: number; to: number };
  compute?: { at: number; text: string };
  error?: { at: number; text: string };
}

export interface MemState {
  cells: Cell[];
  /** variable name → address of its cell */
  vars: Record<string, number>;
  focus: Focus;
  /** last value read (shown as the result of an expression) */
  result?: string;
}

export type Instr =
  | { op: "set"; name: string; at: number; value: number }
  | { op: "addressOf"; name: string; at: number; of: string }
  | { op: "load"; ptr: string }
  | { op: "store"; ptr: string; value: number }
  | { op: "copy"; name: string; at: number; from: string }
  | { op: "null"; name: string }
  | { op: "alloc"; name: string; at: number; base: number; values: number[] }
  | { op: "index"; arr: string; i: number }
  | { op: "storeIndex"; arr: string; i: number; value: number };

export function emptyMemory(): MemState {
  return {
    cells: Array.from({ length: CELLS }, (_, k) => ({
      addr: addrOf(k),
      kind: "empty" as const,
      value: null,
    })),
    vars: {},
    focus: {},
  };
}

/** The lesson's program. `i` is the index read in step 8 (0…4; 4 is out of bounds). */
export function lessonProgram(i = 2): Instr[] {
  return [
    { op: "set", name: "x", at: addrOf(2), value: 42 }, // 0  x ← 42
    { op: "addressOf", name: "p", at: addrOf(5), of: "x" }, // 1  p ← &x
    { op: "load", ptr: "p" }, // 2  read *p
    { op: "store", ptr: "p", value: 7 }, // 3  *p ← 7
    { op: "copy", name: "q", at: addrOf(0), from: "p" }, // 4  q ← p
    { op: "null", name: "p" }, // 5  p ← null
    { op: "alloc", name: "a", at: addrOf(3), base: addrOf(7), values: [5, 8, 1, 9] }, // 6
    { op: "index", arr: "a", i }, // 7  read a[i]
    { op: "copy", name: "b", at: addrOf(1), from: "a" }, // 8  b ← a
    { op: "storeIndex", arr: "b", i: 0, value: 99 }, // 9  b[0] ← 99
    { op: "load", ptr: "p" }, // 10 read *p  (p is null → error)
  ];
}

export class MemoryError extends Error {}

const clone = (s: MemState): MemState => ({
  cells: s.cells.map((c) => ({ ...c })),
  vars: { ...s.vars },
  focus: {},
  result: undefined,
});

/** Human-readable content of a cell. */
export function showCell(c: Cell): string {
  if (c.kind === "int") return String(c.value);
  if (c.kind === "ref") return `→ ${c.value}`;
  if (c.kind === "null") return "null";
  return "—";
}

export interface ProgramTrace {
  trace: Trace<MemState>;
  /** index of the first micro-step of each instruction (+ final length) */
  starts: number[];
  /** state after each instruction (after[k] = after instruction k) */
  after: MemState[];
}

/**
 * Execute `program` from `initial` and record micro-steps.
 * Errors (null dereference, index out of bounds) are recorded as a final
 * micro-step with `focus.error` and stop the program, as in Java.
 */
export function traceProgram(program: Instr[], initial: MemState = emptyMemory()): ProgramTrace {
  const r = new TraceRecorder<MemState>(["reads", "writes", "hops"]);
  let s = clone(initial);
  const starts: number[] = [];
  const after: MemState[] = [];
  const cellAt = (st: MemState, addr: number) => {
    const c = st.cells[indexOf(addr)];
    if (!c) throw new MemoryError(`no cell at ${addr}`);
    return c;
  };
  const push = (k: number, focus: Focus, message: string, why?: string, result?: string) => {
    r.push({
      state: { ...s, cells: s.cells.map((c) => ({ ...c })), vars: { ...s.vars }, focus, result },
      line: `L${k}`,
      message,
      why,
      vars: Object.fromEntries(Object.entries(s.vars).map(([n, a]) => [n, showCell(cellAt(s, a))])),
    });
  };
  const varCell = (name: string) => {
    const a = s.vars[name];
    if (a === undefined) throw new MemoryError(`unknown variable ${name}`);
    return cellAt(s, a);
  };

  let stopped = false;
  program.forEach((ins, k) => {
    if (stopped) return;
    starts.push(r.steps.length);
    s = { ...s, focus: {} };
    switch (ins.op) {
      case "set": {
        s.vars[ins.name] = ins.at;
        Object.assign(cellAt(s, ins.at), { kind: "int", value: ins.value, owner: ins.name });
        r.count("writes");
        push(
          k,
          { write: [ins.at] },
          `Το \`${ins.name}\` παίρνει το κελί **${ins.at}** και γράφουμε εκεί **${ins.value}**.`,
          "Το όνομα είναι για εμάς· ο υπολογιστής κρατά μόνο τη διεύθυνση.",
        );
        break;
      }
      case "addressOf": {
        const target = s.vars[ins.of];
        s.vars[ins.name] = ins.at;
        Object.assign(cellAt(s, ins.at), { kind: "ref", value: target, owner: ins.name });
        r.count("writes");
        push(
          k,
          { write: [ins.at] },
          `Το \`${ins.name}\` (κελί ${ins.at}) αποθηκεύει τη **διεύθυνση** του \`${ins.of}\`: **${target}**.`,
          "Μια διεύθυνση είναι κι αυτή ένας αριθμός, άρα χωράει σε ένα κελί.",
        );
        break;
      }
      case "load":
      case "store": {
        const pc = varCell(ins.ptr);
        r.count("reads");
        if (pc.kind !== "ref") {
          push(
            k,
            { read: [pc.addr] },
            `Διαβάζουμε το \`${ins.ptr}\` (κελί ${pc.addr}): κρατά **null**.`,
          );
          push(
            k,
            { error: { at: pc.addr, text: "NullPointerException" } },
            `Δεν υπάρχει κελί να ακολουθήσουμε: **NullPointerException**. Το πρόγραμμα σταματά.`,
            "Το null σημαίνει «πουθενά». Η αποαναφορά του είναι σφάλμα.",
          );
          stopped = true;
          break;
        }
        const target = pc.value!;
        push(
          k,
          { read: [pc.addr] },
          `Διαβάζουμε το \`${ins.ptr}\` (κελί ${pc.addr}): κρατά τη διεύθυνση **${target}**.`,
        );
        r.count("hops");
        push(
          k,
          { hop: { from: pc.addr, to: target } },
          `Ακολουθούμε τον δείκτη: πάμε στο κελί **${target}**.`,
          "Ένα επιπλέον «άλμα» στη μνήμη: αυτό κάνει μια linked list για κάθε κόμβο.",
        );
        const tc = cellAt(s, target);
        if (ins.op === "load") {
          r.count("reads");
          push(
            k,
            { read: [target] },
            `Στο κελί ${target} βρίσκεται το **${showCell(tc)}**.`,
            undefined,
            showCell(tc),
          );
        } else {
          tc.kind = "int";
          tc.value = ins.value;
          r.count("writes");
          push(
            k,
            { write: [target] },
            `Γράφουμε **${ins.value}** στο κελί ${target}. Κανείς δεν ανέφερε το \`${tc.owner}\`, όμως άλλαξε: είναι το ίδιο κελί.`,
            "Έτσι ένα κομμάτι του προγράμματος αλλάζει δεδομένα που ένα άλλο θεωρούσε δικά του.",
          );
        }
        break;
      }
      case "copy": {
        const from = varCell(ins.from);
        r.count("reads");
        push(k, { read: [from.addr] }, `Διαβάζουμε το \`${ins.from}\`: **${showCell(from)}**.`);
        s.vars[ins.name] = ins.at;
        Object.assign(cellAt(s, ins.at), { kind: from.kind, value: from.value, owner: ins.name });
        r.count("writes");
        push(
          k,
          { write: [ins.at] },
          `Το \`${ins.name}\` (κελί ${ins.at}) παίρνει **αντίγραφο της διεύθυνσης** ${from.value}, όχι αντίγραφο των δεδομένων.`,
          "Τώρα δύο ονόματα οδηγούν στο ίδιο κελί (aliasing).",
        );
        break;
      }
      case "null": {
        const c = varCell(ins.name);
        Object.assign(c, { kind: "null", value: null });
        r.count("writes");
        push(
          k,
          { write: [c.addr] },
          `Το \`${ins.name}\` γίνεται **null**: δεν δείχνει πουθενά. Το κελί που έδειχνε μένει ανέγγιχτο.`,
        );
        break;
      }
      case "alloc": {
        const addrs = ins.values.map((_, j) => ins.base + j * WORD);
        ins.values.forEach((v, j) =>
          Object.assign(cellAt(s, addrs[j]), { kind: "int", value: v, owner: `${ins.name}[${j}]` }),
        );
        r.count("writes", ins.values.length);
        push(
          k,
          { write: addrs },
          `Δεσμεύονται **${ins.values.length} συνεχόμενα κελιά** (${addrs[0]}…${addrs[addrs.length - 1]}) για τον πίνακα.`,
          "Τα στοιχεία ενός πίνακα κάθονται το ένα δίπλα στο άλλο.",
        );
        s.vars[ins.name] = ins.at;
        Object.assign(cellAt(s, ins.at), { kind: "ref", value: ins.base, owner: ins.name });
        r.count("writes");
        push(
          k,
          { write: [ins.at] },
          `Το \`${ins.name}\` (κελί ${ins.at}) κρατά μόνο τη **διεύθυνση αρχής** ${ins.base}.`,
        );
        break;
      }
      case "index":
      case "storeIndex": {
        const ac = varCell(ins.arr);
        r.count("reads");
        if (ac.kind !== "ref") {
          push(
            k,
            { error: { at: ac.addr, text: "NullPointerException" } },
            `Το \`${ins.arr}\` είναι null: **NullPointerException**.`,
          );
          stopped = true;
          break;
        }
        const base = ac.value!;
        push(k, { read: [ac.addr] }, `Διαβάζουμε το \`${ins.arr}\`: διεύθυνση αρχής **${base}**.`);
        const target = base + ins.i * WORD;
        const length = s.cells.filter((c) => c.owner?.startsWith(`${ownerArray(s, base)}[`)).length;
        push(
          k,
          { compute: { at: ac.addr, text: `${base} + ${ins.i} × ${WORD} = ${target}` } },
          `Υπολογίζουμε τη διεύθυνση: ${base} + ${ins.i} × ${WORD} = **${target}**. Ένας πολλαπλασιασμός και μία πρόσθεση, όσο μεγάλος κι αν είναι ο πίνακας.`,
          "Γι' αυτό η πρόσβαση a[i] είναι O(1).",
        );
        if (ins.i < 0 || ins.i >= length) {
          push(
            k,
            { error: { at: ac.addr, text: `ArrayIndexOutOfBoundsException: ${ins.i}` } },
            `Ο δείκτης ${ins.i} είναι εκτός ορίων (μήκος ${length}): η Java σταματά με **ArrayIndexOutOfBoundsException** αντί να διαβάσει ξένη μνήμη.`,
            "Σε C η ίδια πράξη θα διάβαζε σιωπηλά ό,τι υπάρχει στο διπλανό κελί.",
          );
          stopped = true;
          break;
        }
        r.count("hops");
        push(k, { hop: { from: ac.addr, to: target } }, `Πάμε κατευθείαν στο κελί **${target}**.`);
        const tc = cellAt(s, target);
        if (ins.op === "index") {
          r.count("reads");
          push(
            k,
            { read: [target] },
            `\`${ins.arr}[${ins.i}]\` = **${tc.value}**.`,
            undefined,
            String(tc.value),
          );
        } else {
          tc.value = ins.value;
          r.count("writes");
          push(
            k,
            { write: [target] },
            `Γράφουμε **${ins.value}** στο κελί ${target}. Μέσω του \`${ins.arr}\` αλλάξαμε και το \`${tc.owner}\`: ίδιος πίνακας.`,
            "Η ανάθεση αναφοράς δεν αντιγράφει τον πίνακα.",
          );
        }
        break;
      }
    }
    after.push({ ...s, cells: s.cells.map((c) => ({ ...c })), vars: { ...s.vars }, focus: {} });
  });
  starts.push(r.steps.length);
  return { trace: r.steps, starts, after };
}

function ownerArray(s: MemState, base: number): string {
  const o = s.cells[indexOf(base)]?.owner ?? "";
  return o.replace(/\[\d+\]$/, "");
}

/** State after running the first `count` instructions of the program. */
export function stateAfter(program: Instr[], count: number): MemState {
  if (count <= 0) return emptyMemory();
  const { after } = traceProgram(program.slice(0, count));
  return after[after.length - 1] ?? emptyMemory();
}

/** Variables pointing (directly) at the given address. */
export function aliasesOf(s: MemState, addr: number): string[] {
  return Object.entries(s.vars)
    .filter(([, a]) => {
      const c = s.cells[indexOf(a)];
      return c?.kind === "ref" && c.value === addr;
    })
    .map(([n]) => n);
}
