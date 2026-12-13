"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { RichText } from "@/components/ui/RichText";
import { RunControls } from "@/components/workspace/RunControls";
import { NAMES, num, pct } from "@/content/visual/bloom-filters";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import {
  bestK,
  filterWith,
  measuredRate,
  theoryRate,
  traceFilter,
  type BFOp,
  type BFRun,
  type FilterSize,
} from "@/lib/algorithms/bloom-filters/bloom";
import { BFScene } from "./BFScene";
import { BFPanel } from "./BFWorkspace";
import { RateScene } from "./RateScene";

const chip =
  "border-border hover:bg-surface-2 aria-pressed:border-accent rounded-md border px-2 py-0.5";
const KEY = /^[\p{L}\p{N}]{1,6}$/u;
const MAX = 8;
const START_SIZE: FilterSize = { m: 12, k: 2 };
const OPS: [BFOp["kind"], string][] = [
  ["add", "πρόσθεσε"],
  ["ask", "ρώτησε"],
  ["remove", "σβήσε (λάθος)"],
];

/** Own names through a small filter: add, ask and the wrong removal. */
export function BFLab() {
  const speed = useStudyState().prefs.speed;
  const [key, setKey] = useState("irene");
  const [error, setError] = useState<string | null>(null);
  const [job, setJob] = useState<{ id: number; run: BFRun }>(() => ({
    id: 0,
    run: traceFilter([{ kind: "ask", key: "irene" }], filterWith(NAMES, START_SIZE)),
  }));
  const { trace, after } = job.run;
  const r = useMicroRun(trace.length, speed, `${job.id}`, 900);
  const frame = trace[r.started ? r.index : trace.length - 1];
  const state = frame?.state ?? after;
  const { size } = after;

  const show = (run: BFRun) => {
    setError(null);
    setJob((j) => ({ id: j.id + 1, run }));
  };
  /** the stored names again in a filter of another size */
  const restart = (keys: string[], next: FilterSize) =>
    show({ trace: [], after: filterWith(keys, next) });
  const submit = (kind: BFOp["kind"]) => {
    const name = key.trim();
    if (!KEY.test(name)) return setError("Το όνομα θέλει 1 έως 6 γράμματα ή ψηφία, χωρίς κενά.");
    if (kind === "add" && after.db.length >= MAX && !after.db.includes(name))
      return setError(`Το εργαστήριο κρατά έως ${MAX} ονόματα. Ξεκίνα από την αρχή.`);
    if (kind === "remove" && !after.db.includes(name))
      return setError("Αυτό το όνομα δεν υπάρχει στη βάση.");
    show(traceFilter([{ kind, key: name }], after));
  };

  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="bf-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο φίλτρου
        </span>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px]">
          <span className="flex items-center gap-1.5">
            <span className="text-muted">bit:</span>
            {[8, 12, 16].map((m) => (
              <button
                key={m}
                type="button"
                className={chip}
                aria-pressed={size.m === m}
                aria-label={`${m} bit`}
                onClick={() => restart(after.db, { ...size, m })}
              >
                {m}
              </button>
            ))}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="text-muted">hash functions:</span>
            {[1, 2, 3, 4].map((k) => (
              <button
                key={k}
                type="button"
                className={chip}
                aria-pressed={size.k === k}
                aria-label={`${k} hash functions`}
                onClick={() => restart(after.db, { ...size, k })}
              >
                {k}
              </button>
            ))}
          </span>
        </div>
        <form
          className="flex flex-wrap items-center gap-3 text-[13px]"
          onSubmit={(e) => {
            e.preventDefault();
            submit("ask");
          }}
        >
          <label className="text-muted flex items-center gap-2">
            όνομα
            <input
              value={key}
              onChange={(e) => setKey(e.target.value)}
              className="border-border bg-bg text-text h-8 w-28 min-w-0 rounded-md border px-2 font-mono text-[13px]"
              aria-label="Όνομα"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
            />
          </label>
          {OPS.map(([kind, name]) => (
            <Button
              key={kind}
              size="sm"
              variant="secondary"
              type={kind === "ask" ? "submit" : "button"}
              onClick={kind === "ask" ? undefined : () => submit(kind)}
              data-testid={`bf-${kind}`}
            >
              {name}
            </Button>
          ))}
          <span className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
            <button type="button" className={chip} onClick={() => restart(NAMES, size)}>
              τρία ονόματα
            </button>
            <button type="button" className={chip} onClick={() => restart([], size)}>
              άδειο
            </button>
          </span>
        </form>
        {error && (
          <p role="alert" className="text-[12.5px] text-[var(--c-mistake)]">
            {error}
          </p>
        )}
      </figcaption>
      <div className="stage-grid relative h-[540px] max-sm:h-[420px]">
        <BFScene state={state} fit={after} testId="lab-bf" />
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
          <RichText text={frame?.message ?? "Γράψε όνομα και διάλεξε πράξη."} />
        </p>
        <BFPanel s={state} />
      </div>
    </figure>
  );
}

const KEYS = 100;
const MOST = 16;

/** Counted error rate for any budget, next to the estimate and the memory it needs. */
export function RateLab() {
  const [perKey, setPerKey] = useState(10);
  const [k, setK] = useState(3);
  const rates = useMemo(
    () =>
      Array.from({ length: MOST }, (_, i) => measuredRate(KEYS, { m: perKey * KEYS, k: i + 1 })),
    [perKey],
  );
  const size = { m: perKey * KEYS, k };
  const sliders = [
    {
      name: "bit ανά κλειδί",
      label: "Bit ανά κλειδί",
      min: 2,
      max: 16,
      value: perKey,
      set: setPerKey,
    },
    {
      name: "hash functions",
      label: "Πλήθος hash functions",
      min: 1,
      max: MOST,
      value: k,
      set: setK,
    },
  ];
  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="rate-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο ακρίβειας
        </span>
        {sliders.map((x) => (
          <label key={x.name} className="text-muted flex items-center gap-3 text-[13px]">
            <span className="w-28">{x.name}</span>
            <input
              type="range"
              min={x.min}
              max={x.max}
              value={x.value}
              onChange={(e) => x.set(Number(e.target.value))}
              className="flex-1 accent-[var(--accent)]"
              aria-label={x.label}
            />
            <b className="text-text w-8 font-mono">{x.value}</b>
          </label>
        ))}
      </figcaption>
      <div className="stage-grid relative h-[400px] max-sm:h-[340px]">
        <RateScene
          testId="lab-rate"
          label={`Ψευδώς θετικά με ${perKey} bit ανά κλειδί και 1 ως ${MOST} hash functions.`}
          rows={[
            {
              caption: "ΛΑΘΟΣ ΑΝΑ k",
              rates,
              mark: k - 1,
              tip: `έως ${pct(Math.max(...rates))}`,
            },
          ]}
        />
      </div>
      <p className="border-border text-text-2 border-t p-4 text-[13.5px]" data-testid="rate-stats">
        Με k = {k}: μετρήθηκαν {pct(rates[k - 1], 2)} ψευδώς θετικά, η θεωρία δίνει{" "}
        {pct(theoryRate(KEYS, size), 2)}. Το καλύτερο k είναι περίπου {bestK(perKey)}. Για ένα
        εκατομμύριο κλειδιά, το φίλτρο θέλει {num((perKey * 1e6) / 8e6, 2)} MB.
      </p>
    </figure>
  );
}
