"use client";

import { useState } from "react";
import { RichText } from "@/components/ui/RichText";
import { RunControls } from "@/components/workspace/RunControls";
import { WORDS } from "@/content/visual/tries";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import {
  ALPHABET,
  childrenOf,
  fold,
  ROOT,
  still,
  traceComplete,
  traceContains,
  traceDelete,
  traceInsert,
  traceLongest,
  trieOf,
  writtenOut,
  type TrieRun,
} from "@/lib/algorithms/tries/trie";
import { TrieScene } from "./TrieScene";
import { TriePanel } from "./TrieWorkspace";

const chip =
  "border-border hover:bg-surface-2 aria-pressed:border-accent rounded-md border px-2 py-0.5 disabled:opacity-50";

type Op = "insert" | "contains" | "complete" | "longest" | "delete";
const OPS: [Op, string][] = [
  ["insert", "εισαγωγή"],
  ["contains", "υπάρχει;"],
  ["complete", "όσες αρχίζουν έτσι"],
  ["longest", "μακρύτερη στην αρχή του"],
  ["delete", "διαγραφή"],
];
const TRACES: Record<Op, (t: ReturnType<typeof trieOf>, word: string) => TrieRun> = {
  insert: traceInsert,
  contains: traceContains,
  complete: traceComplete,
  longest: traceLongest,
  delete: traceDelete,
};
interface Work {
  words: string[];
  op?: { kind: Op; word: string };
}
const MAX_WORDS = 9;
const MAX_LENGTH = 6;
const SETS: [string, string[]][] = [
  ["του μαθήματος", WORDS],
  ["πολλές κοινές αρχές", ["ΚΑΛΟ", "ΚΑΛΟΣ", "ΚΑΛΗ", "ΚΑΛΑ", "ΚΑΝΩ", "ΚΑΤΩ"]],
  ["καμία κοινή αρχή", ["ΑΥΓΟ", "ΒΟΔΙ", "ΓΑΛΑ", "ΔΕΚΑ", "ΕΛΙΑ"]],
];
/** the words once the operation on screen has finished */
const settled = ({ words, op }: Work) =>
  op?.kind === "insert"
    ? [...new Set([...words, op.word])]
    : op?.kind === "delete"
      ? words.filter((w) => w !== op.word)
      : words;

/** Your own words: every operation of the lesson on them. */
export function TrieLab() {
  const [o, setO] = useState<Work>({ words: WORDS });
  const [typed, setTyped] = useState("ποτό");
  const speed = useStudyState().prefs.speed;
  const now = settled(o);
  const word = fold(typed.trim());
  const greek = word.length > 0 && Array.from(word).every((c) => ALPHABET.includes(c));
  const fits = greek && word.length <= MAX_LENGTH;
  const run = o.op && TRACES[o.op.kind](trieOf(o.words), o.op.word);
  const trace = run?.trace ?? [];
  const r = useMicroRun(trace.length, speed, `${o.words.join()}|${o.op?.kind}|${o.op?.word}`, 900);
  const frame = trace[r.started ? r.index : trace.length - 1];
  const state = frame?.state ?? still(trieOf(o.words));
  const blocked = (op: Op) =>
    op === "insert" ? !fits || (!now.includes(word) && now.length >= MAX_WORDS) : !greek;
  const after = trieOf(now);
  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="trie-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο trie
        </span>
        <p className="text-text-2 text-[13px]">
          Γράψε μια λέξη και διάλεξε πράξη, ή πάτα έναν κόμβο για να δεις όσες λέξεις περνούν από
          εκεί.
        </p>
        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <label className="flex items-center gap-1.5">
            <span className="text-muted">Λέξη:</span>
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              aria-invalid={!greek}
              className="border-border bg-surface-2 w-28 rounded-md border px-2 py-0.5 font-mono"
              data-testid="lab-word"
            />
          </label>
          {OPS.map(([kind, name]) => (
            <button
              key={kind}
              type="button"
              className={chip}
              disabled={blocked(kind)}
              onClick={() => setO({ words: now, op: { kind, word } })}
            >
              {name}
            </button>
          ))}
        </div>
        <p className="text-muted text-[12.5px]" data-testid="lab-hint">
          {!greek
            ? "Μόνο ελληνικά γράμματα, χωρίς κενά."
            : word.length > MAX_LENGTH
              ? `Για εισαγωγή, ως ${MAX_LENGTH} γράμματα.`
              : now.length >= MAX_WORDS && !now.includes(word)
                ? "Γέμισε: διάγραψε μια λέξη για να χωρέσει άλλη."
                : `Αποθηκεύεται ως ${word}, χωρίς τόνους.`}
        </p>
        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <span className="text-muted">Λέξεις:</span>
          {SETS.map(([name, words]) => (
            <button key={name} type="button" className={chip} onClick={() => setO({ words })}>
              {name}
            </button>
          ))}
        </div>
      </figcaption>
      <div className="stage-grid relative h-[520px] max-sm:h-[400px]">
        <TrieScene
          testId="lab-trie"
          state={state}
          words={o.op?.kind === "complete" ? Math.max(run!.after.out.length, 3) : undefined}
          onNode={(id) =>
            id === ROOT
              ? undefined
              : {
                  name: `Λέξεις που αρχίζουν από ${id}`,
                  run: () => {
                    setTyped(id);
                    setO({ words: now, op: { kind: "complete", word: id } });
                  },
                }
          }
        />
        {trace.length > 0 && (
          <div className="absolute right-3 bottom-3">
            <RunControls
              started={r.started}
              playing={r.playing}
              index={r.index}
              length={r.length}
              speed={speed}
              onToggle={r.toggle}
              onPrev={r.prev}
              onNext={r.next}
            />
          </div>
        )}
      </div>
      <div className="border-border text-text-2 grid gap-3 border-t p-4 text-[13.5px] sm:grid-cols-2">
        <p aria-live="polite" data-testid="lab-message">
          <RichText text={frame?.message ?? "Διάλεξε πράξη για να ξεκινήσεις."} />
        </p>
        <div className="grid content-start gap-2">
          <TriePanel
            s={state}
            line={frame?.line ?? "in-begin"}
            count={frame?.counters?.looked ?? 0}
          />
          <p className="text-[12.5px]" data-testid="lab-size">
            {`${now.length} λέξεις με ${writtenOut(after)} γράμματα σε ${after.nodes.length} κόμβους.`}
          </p>
        </div>
      </div>
    </figure>
  );
}

/** Everyday words, as a person would write them. */
export const DICTIONARY =
  "καλός καλά καλώς κάλτσα κάλυμμα καλάθι καλημέρα καληνύχτα καλοκαίρι καλώδιο κανένας κανόνας κάπου καράβι καρδιά καρέκλα καρότο κάτω κατάστημα καφές κήπος κιθάρα κλειδί κόκκινο κουζίνα κύμα μαγαζί μάθημα μακρύς μαλλιά μαμά μαχαίρι μέλι μέρα μήλο μουσική μπάλα νερό νέος νησί νύχτα παιδί πάγος παράθυρο πόρτα ποτήρι πρωί πρωινό σπίτι σχολείο".split(
    " ",
  );
const BOOK = trieOf(DICTIONARY.map(fold));
const PLAIN = new Map(DICTIONARY.map((w) => [fold(w), w]));
const SHOWN = 6;

/** Type a few letters: what is left after each one, and how little is read. */
export function TypeLab() {
  const [typed, setTyped] = useState("καλ");
  const text = fold(typed.trim());
  const found = text ? traceComplete(BOOK, text).after.out : [];
  const looked = text ? (traceComplete(BOOK, text).trace.at(-1)?.counters?.looked ?? 0) : 0;
  const steps = Array.from(text, (_, i) => {
    const prefix = text.slice(0, i + 1);
    return { prefix, left: BOOK.ends.filter((w) => w.startsWith(prefix)).length };
  });
  const next = text
    ? childrenOf(BOOK, text).map((id) => id[id.length - 1])
    : childrenOf(BOOK, ROOT);
  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="type-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο: συμπλήρωση λέξης
        </span>
        <p className="text-text-2 text-[13px]">
          {`Ένα λεξικό με ${DICTIONARY.length} λέξεις. Γράψε την αρχή μιας λέξης, με ή χωρίς τόνους.`}
        </p>
        <input
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          aria-label="Αρχή λέξης"
          className="border-border bg-surface-2 w-52 rounded-md border px-3 py-1.5 font-mono text-[15px]"
          data-testid="type-input"
        />
      </figcaption>
      <div className="grid gap-5 p-4 text-[13.5px] sm:grid-cols-2">
        <div className="grid content-start gap-2">
          <div className="text-muted text-[12px]">Λέξεις που μένουν μετά από κάθε γράμμα</div>
          <div className="grid gap-1.5" data-testid="type-steps">
            {[{ prefix: "", left: BOOK.ends.length }, ...steps].map((s) => (
              <div key={s.prefix} className="grid grid-cols-[5.5rem_1fr_2rem] items-center gap-2">
                <span className="truncate font-mono">{s.prefix || "αρχή"}</span>
                <span className="bg-surface-2 h-3 overflow-hidden rounded-full">
                  <span
                    className="bg-accent block h-full rounded-full transition-[width] duration-300"
                    style={{ width: `${(100 * s.left) / BOOK.ends.length}%` }}
                  />
                </span>
                <span className="text-right font-mono">{s.left}</span>
              </div>
            ))}
          </div>
          <p className="text-text-2 text-[12.5px]">
            {next.length
              ? `Επόμενα γράμματα που οδηγούν κάπου: ${next.join(" ")}.`
              : found.length
                ? "Καμία λέξη δεν συνεχίζει πιο πέρα."
                : "Ο δρόμος κόπηκε: καμία λέξη δεν αρχίζει έτσι."}
          </p>
        </div>
        <div className="grid content-start gap-2">
          <div className="text-muted text-[12px]">Προτάσεις</div>
          <div className="flex flex-wrap gap-1.5" data-testid="type-words">
            {found.slice(0, SHOWN).map((w) => {
              const plain = PLAIN.get(w)!;
              return (
                <div key={w}>
                  <button type="button" className={chip} onClick={() => setTyped(plain)}>
                    <strong>{plain.slice(0, text.length)}</strong>
                    {plain.slice(text.length)}
                  </button>
                </div>
              );
            })}
            {found.length > SHOWN && (
              <div className="text-muted py-0.5">{`και ${found.length - SHOWN} ακόμη`}</div>
            )}
            {!found.length && <div className="text-muted py-0.5">–</div>}
          </div>
          <p className="text-text-2 text-[12.5px]" data-testid="type-cost">
            {`Το trie διάβασε ${looked} από ${BOOK.nodes.length} κόμβους. Ένα HashSet θα έλεγχε και τις ${DICTIONARY.length} λέξεις.`}
          </p>
        </div>
      </div>
    </figure>
  );
}
