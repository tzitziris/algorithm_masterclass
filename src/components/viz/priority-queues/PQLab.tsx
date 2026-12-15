"use client";

import { useState } from "react";
import { RichText } from "@/components/ui/RichText";
import { RunControls } from "@/components/workspace/RunControls";
import { FIRST } from "@/content/visual/priority-queues";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import {
  label,
  plainQueue,
  still,
  traceChange,
  traceLazyChange,
  tracePop,
  tracePush,
  type Entry,
  type PQRun,
  type PQState,
} from "@/lib/algorithms/priority-queues/pq";
import { PQPanel } from "./PQWorkspace";
import { PQScene } from "./PQScene";

const chip =
  "border-border hover:bg-surface-2 aria-pressed:border-accent rounded-md border px-2 py-0.5 disabled:opacity-50";
const field = "border-border bg-surface-2 w-14 rounded-md border px-2 py-0.5 font-mono";

const NAMES = "ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ";
const MAX_ENTRIES = 15;
type Act = { kind: "push" } | { kind: "pop" } | { kind: "change"; name: string };
interface Work {
  base: PQState;
  act?: Act;
  pri: number;
  /** arrivals so far, for the order of arrival and fresh ids */
  seq: number;
}
const start = (fair: boolean): Work => {
  const base = tracePush(still({ entries: [], fair }), FIRST).after;
  return { base: { ...base, served: [] }, pri: 2, seq: FIRST.length };
};

function runOf(w: Work, lazy: boolean): PQRun | undefined {
  const { base, act, pri, seq } = w;
  if (!act) return undefined;
  if (act.kind === "push") {
    const taken = new Set(base.waiting.map((e) => e.name));
    const name = [...NAMES].find((n) => !taken.has(n))!;
    const e: Entry = { id: `${name}${seq + 1}`, name, pri, seq: seq + 1 };
    return tracePush(base, [e]);
  }
  if (act.kind === "pop") return tracePop(base);
  return lazy
    ? traceLazyChange(base, act.name, pri, `${act.name}~${seq}`)
    : traceChange(base, act.name, pri);
}

/** An emergency room of your own: arrivals, service and changes of priority. */
export function TriageLab() {
  const [fair, setFair] = useState(true);
  const [lazy, setLazy] = useState(false);
  const [w, setW] = useState<Work>(() => start(true));
  const [pri, setPri] = useState(2);
  const [who, setWho] = useState("Γ");
  const speed = useStudyState().prefs.speed;
  const run = runOf(w, lazy);
  const now = run?.after ?? w.base;
  const trace = run?.trace ?? [];
  const key = `${w.seq}|${JSON.stringify(w.act ?? null)}|${w.pri}|${lazy}|${now.entries.length}`;
  const m = useMicroRun(trace.length, speed, key, 800);
  const frame = trace[m.started ? m.index : trace.length - 1];
  const state = frame?.state ?? w.base;
  const okPri = Number.isInteger(pri) && pri >= 0 && pri <= 99;
  const waitingNames = now.waiting.map((e) => e.name);
  const target = waitingNames.includes(who) ? who : waitingNames[0];
  const act = (a: Act) =>
    setW({
      base: { ...now, entries: now.entries.filter((e) => e.id !== "hole") },
      act: a,
      pri,
      seq: w.seq + (a.kind === "push" || (a.kind === "change" && lazy) ? 1 : 0),
    });
  const reset = (f: boolean) => {
    setFair(f);
    setW(start(f));
  };
  const stale = now.entries.filter((e) => e.stale).length;
  const room = {
    waiting: Math.max(5, ...trace.map((t) => t.state.waiting.length)),
    served: Math.max(5, ...trace.map((t) => t.state.served.length)),
  };
  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="triage-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο: τα δικά σου επείγοντα
        </span>
        <p className="text-text-2 text-[13px]">
          Φέρε ασθενείς, εξυπηρέτησε, άλλαξε προτεραιότητες. Μικρότερο νούμερο σημαίνει πιο επείγον.
        </p>
        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <label className="flex items-center gap-1.5">
            <span className="text-muted">Προτεραιότητα:</span>
            <input
              type="number"
              value={pri}
              onChange={(e) => setPri(e.target.valueAsNumber)}
              aria-invalid={!okPri}
              className={field}
              data-testid="lab-pri"
            />
          </label>
          <button
            type="button"
            className={chip}
            disabled={
              !okPri || now.entries.length >= MAX_ENTRIES || now.waiting.length >= NAMES.length
            }
            onClick={() => act({ kind: "push" })}
          >
            άφιξη
          </button>
          <button
            type="button"
            className={chip}
            disabled={!now.waiting.length}
            onClick={() => act({ kind: "pop" })}
          >
            εξυπηρέτηση
          </button>
          <label className="ml-2 flex items-center gap-1.5">
            <span className="text-muted">Αλλαγή για:</span>
            <select
              value={target ?? ""}
              onChange={(e) => setWho(e.target.value)}
              className="border-border bg-surface-2 rounded-md border px-1.5 py-0.5 font-mono"
              data-testid="lab-who"
            >
              {waitingNames.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className={chip}
            disabled={!okPri || !target || (lazy && now.entries.length >= MAX_ENTRIES)}
            onClick={() => target && act({ kind: "change", name: target })}
          >
            αλλαγή
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <span className="text-muted">Ισοπαλία:</span>
          <button type="button" className={chip} aria-pressed={!fair} onClick={() => reset(false)}>
            μόνο προτεραιότητα
          </button>
          <button type="button" className={chip} aria-pressed={fair} onClick={() => reset(true)}>
            και σειρά άφιξης
          </button>
          <span className="text-muted ml-2">Αλλαγή με:</span>
          <button
            type="button"
            className={chip}
            aria-pressed={!lazy}
            onClick={() => setLazy(false)}
          >
            χάρτη θέσεων
          </button>
          <button type="button" className={chip} aria-pressed={lazy} onClick={() => setLazy(true)}>
            νέα εγγραφή
          </button>
        </div>
        <p className="text-muted text-[12.5px]" data-testid="lab-hint">
          {!okPri
            ? "Προτεραιότητα από 0 ως 99."
            : now.entries.length >= MAX_ENTRIES
              ? `Ως ${MAX_ENTRIES} εγγραφές: εξυπηρέτησε κάποιον.`
              : `${now.waiting.length} περιμένουν, ${stale === 1 ? "1 παλιά εγγραφή" : `${stale} παλιές εγγραφές`} στον heap.`}
        </p>
      </figcaption>
      <div className="stage-grid relative h-[540px] max-sm:h-[420px]">
        <PQScene testId="lab-pq" state={state} room={room} />
        {trace.length > 0 && (
          <div className="absolute right-3 bottom-3">
            <RunControls
              started={m.started}
              playing={m.playing}
              index={m.index}
              length={m.length}
              speed={speed}
              onToggle={m.toggle}
              onPrev={m.prev}
              onNext={m.next}
            />
          </div>
        )}
      </div>
      <div className="border-border text-text-2 grid gap-3 border-t p-4 text-[13.5px] sm:grid-cols-2">
        <p aria-live="polite" data-testid="lab-message">
          <RichText text={frame?.message ?? "Διάλεξε πράξη για να ξεκινήσεις."} />
        </p>
        <PQPanel s={state} counters={frame?.counters ?? {}} />
      </div>
    </figure>
  );
}

const EXAMPLES: [string, string][] = [
  ["με ισοπαλίες", "3 1 3 2 3 1 2"],
  ["όλοι ίδιοι", "4 4 4 4 4 4"],
  ["χωρίς ισοπαλίες", "5 2 8 1 4 7"],
];
function parse(text: string): number[] | undefined {
  const parts = text.split(/[\s,;]+/).filter(Boolean);
  const nums = parts.map(Number);
  return parts.length >= 1 &&
    parts.length <= 12 &&
    nums.every((x) => Number.isInteger(x) && x >= 0 && x <= 99)
    ? nums
    : undefined;
}
/** service order of a queue that does or does not use the order of arrival */
function serve(pris: number[], fair: boolean): Entry[] {
  const q = plainQueue(fair);
  pris.forEach((pri, i) => q.push({ id: `${NAMES[i]}`, name: NAMES[i], pri, seq: i + 1 }));
  const out: Entry[] = [];
  for (let e = q.pop(); e; e = q.pop()) out.push(e);
  return out;
}

/** The same arrivals served twice: with priority only, and with the order of arrival too. */
export function FairLab() {
  const [text, setText] = useState(EXAMPLES[0][1]);
  const pris = parse(text);
  const rows: [string, Entry[] | undefined, string][] = [
    ["μόνο προτεραιότητα", pris && serve(pris, false), "fair-unfair"],
    ["και σειρά άφιξης", pris && serve(pris, true), "fair-fair"],
  ];
  /** pairs with the same priority served against their order of arrival */
  const overtaken = (out: Entry[]) =>
    out.reduce(
      (n, e, i) => n + out.slice(i + 1).filter((x) => x.pri === e.pri && x.seq < e.seq).length,
      0,
    );
  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="fair-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο: ποιος περνά πρώτος;
        </span>
        <p className="text-text-2 text-[13px]">
          Γράψε τις προτεραιότητες με σειρά άφιξης. Οι ασθενείς παίρνουν ονόματα Α, Β, Γ… με την
          ίδια σειρά.
        </p>
        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-label="Προτεραιότητες"
            aria-invalid={!pris}
            className="border-border bg-surface-2 w-56 rounded-md border px-2 py-0.5 font-mono"
            data-testid="fair-input"
          />
          {EXAMPLES.map(([name, value]) => (
            <button key={name} type="button" className={chip} onClick={() => setText(value)}>
              {name}
            </button>
          ))}
        </div>
      </figcaption>
      <div className="grid gap-3 p-4 text-[13.5px]">
        {!pris && <p className="text-muted">Ως 12 ακέραιοι, από 0 ως 99.</p>}
        {pris &&
          rows.map(([name, out, id]) => (
            <div key={id} className="grid gap-1.5 sm:grid-cols-[11rem_1fr] sm:items-center">
              <span className="text-text-2">{name}</span>
              <div className="flex flex-wrap items-center gap-1.5" data-testid={id}>
                {out!.map((e, i) => {
                  const late = out!.slice(i + 1).some((x) => x.pri === e.pri && x.seq < e.seq);
                  return (
                    <span
                      key={e.name}
                      className={`rounded-md border px-1.5 py-0.5 font-mono ${late ? "border-[var(--viz-swap)] text-[var(--viz-swap)]" : "border-border"}`}
                    >
                      {label(e)}
                    </span>
                  );
                })}
                <span className="text-muted ml-1 text-[12.5px]">
                  {overtaken(out!)
                    ? `${overtaken(out!)} ${overtaken(out!) === 1 ? "φορά" : "φορές"} κάποιος πέρασε μπροστά από ίσο του που ήρθε νωρίτερα`
                    : "κανείς δεν πέρασε μπροστά από ίσο του"}
                </span>
              </div>
            </div>
          ))}
      </div>
    </figure>
  );
}
