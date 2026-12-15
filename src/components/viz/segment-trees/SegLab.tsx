"use client";

import { useState } from "react";
import { RichText } from "@/components/ui/RichText";
import { RunControls } from "@/components/workspace/RunControls";
import { CELLS } from "@/content/visual/segment-trees";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import {
  direct,
  fmt,
  queryVisits,
  still,
  shapeOf,
  traceBuild,
  traceQuery,
  traceRangeAdd,
  traceUpdate,
  visitsPerLevel,
  type Op,
  type SegRun,
} from "@/lib/algorithms/segment-trees/segtree";
import { SegScene } from "./SegScene";
import { SegPanel } from "./SegWorkspace";

const chip =
  "border-border hover:bg-surface-2 aria-pressed:border-accent rounded-md border px-2 py-0.5 disabled:opacity-50";
const field = "border-border bg-surface-2 w-14 rounded-md border px-2 py-0.5 font-mono";

type Act = "build" | "query" | "update" | "add";
const ACTS: [Act, string][] = [
  ["build", "κατασκευή"],
  ["query", "ερώτηση l…r"],
  ["update", "a[l] = τιμή"],
  ["add", "+τιμή στα l…r"],
];
interface Work {
  cells: number[];
  op: Op;
  act?: { kind: Act; l: number; r: number; v: number };
}
const MAX_CELLS = 10;
const LIMIT = 99;
const ARRAYS: [string, number[]][] = [
  ["του μαθήματος", CELLS],
  ["6 κελιά", [4, -2, 9, 1, 7, 3]],
  ["10 κελιά", [8, 1, 6, 3, 5, 9, 2, 7, 4, 10]],
];

/** cells written as «5, 3, 7»: undefined when they are not whole numbers in range */
function parse(text: string): number[] | undefined {
  const parts = text.split(/[\s,;]+/).filter(Boolean);
  const nums = parts.map(Number);
  return parts.length >= 2 &&
    parts.length <= MAX_CELLS &&
    nums.every((x) => Number.isInteger(x) && Math.abs(x) <= LIMIT)
    ? nums
    : undefined;
}
function runOf({ cells, op, act }: Work): SegRun | undefined {
  if (!act) return undefined;
  if (act.kind === "build") return traceBuild(cells, op);
  if (act.kind === "query") return traceQuery(cells, op, act.l, act.r);
  if (act.kind === "update") return traceUpdate(cells, op, act.l, act.v);
  return traceRangeAdd(cells, act.l, act.r, act.v);
}
/** the cells once the operation on screen has finished */
const settled = ({ cells, act }: Work) =>
  act?.kind === "update"
    ? cells.map((x, k) => (k === act.l ? act.v : x))
    : act?.kind === "add"
      ? cells.map((x, k) => (k >= act.l && k <= act.r ? x + act.v : x))
      : cells;

/** Your own array: build, ask, change one cell, add to a range. */
export function SegLab() {
  const [w, setW] = useState<Work>({ cells: CELLS, op: "sum" });
  const [text, setText] = useState(CELLS.join(", "));
  const [l, setL] = useState(1);
  const [r, setR] = useState(6);
  const [v, setV] = useState(4);
  const speed = useStudyState().prefs.speed;
  const now = settled(w);
  const typed = parse(text);
  const n = now.length;
  const okRange = Number.isInteger(l) && Number.isInteger(r) && 0 <= l && l <= r && r < n;
  const okValue = Number.isInteger(v) && Math.abs(v) <= LIMIT;
  const run = runOf(w);
  const trace = run?.trace ?? [];
  const key = `${w.cells.join()}|${w.op}|${w.act?.kind}|${w.act?.l}|${w.act?.r}|${w.act?.v}`;
  const m = useMicroRun(trace.length, speed, key, 900);
  const frame = trace[m.started ? m.index : trace.length - 1];
  const state = frame?.state ?? still(shapeOf(n), now, w.op);
  const blocked = (kind: Act) =>
    kind === "build"
      ? false
      : kind === "update"
        ? !(Number.isInteger(l) && l >= 0 && l < n) || !okValue
        : !okRange || (kind === "add" && (!okValue || w.op !== "sum"));
  const act = (kind: Act) => setW({ cells: now, op: w.op, act: { kind, l, r, v } });
  const check =
    w.act?.kind === "query" && run?.after.answer !== undefined
      ? `Με απλό βρόχο: ${fmt(direct(w.cells, w.op, w.act.l, w.act.r))}. ${run.after.answer === direct(w.cells, w.op, w.act.l, w.act.r) ? "Ίδια απάντηση." : "Διαφορά!"}`
      : `${n} κελιά, ${2 * n - 1} κόμβοι.`;
  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="seg-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο segment tree
        </span>
        <p className="text-text-2 text-[13px]">
          Γράψε τον δικό σου πίνακα, διάλεξε άθροισμα ή ελάχιστο, και δοκίμασε κάθε πράξη του
          μαθήματος.
        </p>
        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <label className="flex items-center gap-1.5">
            <span className="text-muted">Πίνακας:</span>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              aria-invalid={!typed}
              className="border-border bg-surface-2 w-56 rounded-md border px-2 py-0.5 font-mono"
              data-testid="lab-cells"
            />
          </label>
          <button
            type="button"
            className={chip}
            disabled={!typed}
            onClick={() =>
              typed && setW({ cells: typed, op: w.op, act: { kind: "build", l, r, v } })
            }
          >
            χρήση
          </button>
          {ARRAYS.map(([name, cells]) => (
            <button
              key={name}
              type="button"
              className={chip}
              onClick={() => {
                setText(cells.join(", "));
                setL(Math.min(l, cells.length - 1));
                setR(Math.min(r, cells.length - 1));
                setW({ cells, op: w.op });
              }}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <span className="text-muted">Πράξη:</span>
          {(["sum", "min"] as const).map((op) => (
            <button
              key={op}
              type="button"
              className={chip}
              aria-pressed={w.op === op}
              onClick={() => setW({ cells: now, op })}
            >
              {op === "sum" ? "άθροισμα" : "ελάχιστο"}
            </button>
          ))}
          <label className="ml-2 flex items-center gap-1">
            <span className="text-muted">l</span>
            <input
              type="number"
              value={l}
              onChange={(e) => setL(e.target.valueAsNumber)}
              className={field}
              data-testid="lab-l"
            />
          </label>
          <label className="flex items-center gap-1">
            <span className="text-muted">r</span>
            <input
              type="number"
              value={r}
              onChange={(e) => setR(e.target.valueAsNumber)}
              className={field}
              data-testid="lab-r"
            />
          </label>
          <label className="flex items-center gap-1">
            <span className="text-muted">τιμή</span>
            <input
              type="number"
              value={v}
              onChange={(e) => setV(e.target.valueAsNumber)}
              className={field}
              data-testid="lab-v"
            />
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
          {ACTS.map(([kind, name]) => (
            <button
              key={kind}
              type="button"
              className={chip}
              disabled={blocked(kind)}
              onClick={() => act(kind)}
            >
              {name}
            </button>
          ))}
        </div>
        <p className="text-muted text-[12.5px]" data-testid="lab-hint">
          {!typed
            ? `Από 2 ως ${MAX_CELLS} ακέραιοι, από −${LIMIT} ως ${LIMIT}, χωρισμένοι με κόμμα.`
            : !okRange
              ? `Τα l και r πρέπει να είναι θέσεις 0 ως ${n - 1}, με l ≤ r.`
              : w.op === "min"
                ? "Η πρόσθεση σε εύρος υπάρχει εδώ μόνο για το άθροισμα."
                : "Το r είναι μέσα στο εύρος. Η «τιμή» χρησιμοποιείται στην αλλαγή κελιού και στην πρόσθεση."}
        </p>
      </figcaption>
      <div className="stage-grid relative h-[520px] max-sm:h-[400px]">
        <SegScene testId="lab-seg" state={state} />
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
        <div className="grid content-start gap-2">
          <SegPanel
            s={state}
            line={frame?.line ?? (w.act?.kind === "build" ? "bd-leaf" : "qr-done")}
            count={frame?.counters?.touched ?? 0}
          />
          <p className="text-[12.5px]" data-testid="lab-check">
            {check}
          </p>
        </div>
      </div>
    </figure>
  );
}

const SIZES = [8, 100, 1000, 65536, 1_000_000];
const group = (x: number) => x.toLocaleString("el-GR");

/** Any size up to a million: nodes visited per level, never more than four. */
export function ScaleLab() {
  const [n, setN] = useState(1000);
  const [a, setA] = useState(0.13);
  const [b, setB] = useState(0.71);
  const l = Math.min(n - 1, Math.floor(Math.min(a, b) * n));
  const r = Math.min(n - 1, Math.floor(Math.max(a, b) * n));
  const per = visitsPerLevel(n, l, r);
  const total = queryVisits(n, l, r);
  const most = Math.max(...per);
  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="scale-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο: το πολύ τέσσερις ανά επίπεδο
        </span>
        <p className="text-text-2 text-[13px]">
          Διάλεξε μέγεθος και μετακίνησε τις δύο άκρες της ερώτησης. Μετριούνται οι κόμβοι που
          επισκέπτεται η πραγματική αναδρομή σε κάθε επίπεδο.
        </p>
        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <span className="text-muted">n:</span>
          {SIZES.map((x) => (
            <button
              key={x}
              type="button"
              className={chip}
              aria-pressed={n === x}
              onClick={() => setN(x)}
            >
              {group(x)}
            </button>
          ))}
        </div>
        <div className="grid gap-1 text-[12.5px] sm:grid-cols-2 sm:gap-4">
          <label className="flex items-center gap-2">
            <span className="text-muted w-4">l</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.001}
              value={a}
              onChange={(e) => setA(e.target.valueAsNumber)}
              className="w-full"
              data-testid="scale-l"
            />
          </label>
          <label className="flex items-center gap-2">
            <span className="text-muted w-4">r</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.001}
              value={b}
              onChange={(e) => setB(e.target.valueAsNumber)}
              className="w-full"
              data-testid="scale-r"
            />
          </label>
        </div>
      </figcaption>
      <div className="grid gap-5 p-4 text-[13.5px] sm:grid-cols-2">
        <div className="grid content-start gap-1" data-testid="scale-levels">
          <div className="text-muted mb-1 text-[12px]">Κόμβοι ανά επίπεδο</div>
          {per.map((count, depth) => (
            <div key={depth} className="grid grid-cols-[4.5rem_1fr_1.5rem] items-center gap-2">
              <span className="text-muted font-mono text-[12px]">{`βάθος ${depth}`}</span>
              <span className="flex gap-1">
                {Array.from({ length: 4 }, (_, k) => (
                  <span
                    key={k}
                    className={`h-2.5 w-6 rounded-sm ${k < count ? "bg-accent" : "bg-surface-2"}`}
                  />
                ))}
              </span>
              <span className="text-right font-mono text-[12px]">{count}</span>
            </div>
          ))}
        </div>
        <div className="grid content-start gap-2">
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[12.5px]">
            <dt className="text-text-2">Ερώτηση</dt>
            <dd className="font-mono font-semibold" data-testid="scale-query">
              {`${group(l)} … ${group(r)}`}
            </dd>
            <dt className="text-text-2">Κελιά μέσα</dt>
            <dd className="font-mono font-semibold">{group(r - l + 1)}</dd>
            <dt className="text-text-2">Επίπεδα</dt>
            <dd className="font-mono font-semibold">{per.length}</dd>
            <dt className="text-text-2">Κόμβοι συνολικά</dt>
            <dd className="font-mono font-semibold" data-testid="scale-total">
              {total}
            </dd>
            <dt className="text-text-2">Το πολύ σε ένα επίπεδο</dt>
            <dd className="font-mono font-semibold" data-testid="scale-most">
              {most}
            </dd>
          </dl>
          <p className="text-text-2 text-[12.5px]">
            {`Ένας βρόχος θα διάβαζε ${group(r - l + 1)} κελιά. Το δέντρο διάβασε ${total} κόμβους, ποτέ πάνω από 4 στο ίδιο επίπεδο.`}
          </p>
        </div>
      </div>
    </figure>
  );
}
