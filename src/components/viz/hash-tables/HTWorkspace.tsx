"use client";

import { useCallback, useMemo } from "react";
import { CodeView } from "@/components/lesson/CodeView";
import { ARR_TONES, type CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { CubeIcon } from "@/components/viz/iso/CubeIcon";
import { LessonTimeline } from "@/components/workspace/LessonTimeline";
import { LessonWorkspace } from "@/components/workspace/LessonWorkspace";
import { LiveStatePanel } from "@/components/workspace/LiveStatePanel";
import { RunControls } from "@/components/workspace/RunControls";
import { StepExplanationPanel } from "@/components/workspace/StepExplanationPanel";
import { useLessonStep } from "@/components/workspace/useLessonStep";
import { VisualizationStage } from "@/components/workspace/VisualizationStage";
import {
  BIG,
  BIG_STATS,
  FNS,
  HT_STEPS,
  htCtx,
  num,
  prefixOf,
  WORDS,
  type HTKind,
} from "@/content/visual/hash-tables";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { BUCKETS, HASHES, opText, type HTState } from "@/lib/algorithms/hash-tables/table";
import type { HighlightedSample } from "@/lib/code/types";
import { HTScene } from "./HTScene";
import { PilesScene } from "./PilesScene";

const LESSON = "hash-tables";

const PUTS: HTKind[] = ["store", "more", "change"];
const GETS: HTKind[] = ["hit", "miss"];
const LEGEND: { role: CubeRole; text: string; kinds: HTKind[] }[] = [
  {
    role: "plain",
    text: "ζεύγος κλειδί, τιμή",
    kinds: ["list", "more", ...GETS, "change", "clash", "recap"],
  },
  { role: "write", text: "τρέχον γράμμα", kinds: ["hash"] },
  { role: "write", text: "ζητάμε", kinds: ["list"] },
  { role: "read", text: "έγινε hash", kinds: ["hash", "clash", "store", "more", ...GETS] },
  { role: "found", text: "κάδος", kinds: ["clash", ...PUTS, ...GETS] },
  { role: "write", text: "γράφτηκε", kinds: PUTS },
  { role: "compare", text: "σύγκριση", kinds: ["list", ...GETS, "change"] },
  { role: "over", text: "σύγκρουση", kinds: ["clash"] },
  { role: "read", text: "λέξη στον κάδο της", kinds: ["quality"] },
  { role: "over", text: "πάνω από το μιάμισι του ιδανικού", kinds: ["quality"] },
];

/** The request, its hash and bucket, and what the table holds. */
export function HTPanel({ s }: { s: HTState }) {
  const stored = s.slots.flatMap((e, k) => (e ? [{ ...e, k }] : []));
  return (
    <div className="grid gap-1.5 text-[12.5px]">
      {s.op && (
        <div>
          <span className="text-text-2">πράξη: </span>
          <b className="font-mono" data-testid="op">
            {s.list ? `find("${s.op.key}")` : opText(s.op)}
          </b>
        </div>
      )}
      {s.op && !s.list && (
        <div>
          <span className="text-text-2">hash → κάδος: </span>
          <b className="font-mono" data-testid="hash-line">
            {s.h ?? "?"}
            {s.bucket !== undefined ? ` mod ${s.slots.length} = ${s.bucket}` : " → ?"}
          </b>
        </div>
      )}
      <div>
        <span className="text-text-2">
          {s.list ? "στη λίστα" : "στον πίνακα"} ({stored.length}):{" "}
        </span>
        <b className="font-mono" data-testid="contents">
          {stored.map((e) => `${e.key}=${e.value}`).join(", ") || "κανένα κλειδί"}
        </b>
      </div>
    </div>
  );
}

/** Four hash functions on the same 1,000 keys, really distributed. */
function SpreadTable({ fn }: { fn: string }) {
  return (
    <table className="w-full text-[12.5px]" data-testid="spread-table">
      <thead>
        <tr className="text-text-2 text-left">
          <th className="font-normal">
            {num(BIG.n)} κλειδιά, {num(BIG.m)} κάδοι
          </th>
          <th className="text-right font-normal">σε χρήση</th>
          <th className="text-right font-normal">πιο γεμάτος</th>
        </tr>
      </thead>
      <tbody>
        {BIG_STATS.map((r) => (
          <tr key={r.fn} className={r.fn === fn ? "bg-surface-2" : undefined}>
            <td className="py-0.5 font-semibold">{r.name}</td>
            <td className="text-right font-mono">{num(r.used)}</td>
            <td className="text-right font-mono">{num(r.max)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const COSTS: [string, string, string, string][] = [
  ["get", "O(n)", "O(log n)", "O(1)*"],
  ["put", "O(n)", "O(n)", "O(1)*"],
  ["remove", "O(n)", "O(n)", "O(1)*"],
  ["μικρότερο κλειδί", "O(n)", "O(1)", "O(n)"],
];

function Costs() {
  return (
    <table className="w-full text-[12.5px]" data-testid="cost-table">
      <thead>
        <tr className="text-text-2 text-left">
          <th className="font-normal">* κατά μέσο όρο</th>
          <th className="font-normal">λίστα</th>
          <th className="font-normal">ταξινομημένος</th>
          <th className="font-normal">hash table</th>
        </tr>
      </thead>
      <tbody>
        {COSTS.map(([name, ...c]) => (
          <tr key={name}>
            <td className="py-0.5 pr-2 font-semibold">{name}</td>
            {c.map((x, k) => (
              <td key={k} className="pr-2 font-mono">
                {x}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function HTWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, HT_STEPS.length);
  const def = HT_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => htCtx(step.index), [step.index]);
  const view = def.view(ctx);
  const run = useMicroRun(
    ctx.micro.length,
    speed,
    `${step.index}`,
    def.kind === "quality" ? 1600 : 900,
  );
  const micro = run.started ? ctx.micro[run.index] : undefined;
  const s = micro ? micro.state : ctx.idle;
  const counters = micro?.counters ?? ctx.counters;
  const line = micro?.line ?? ctx.line;
  const prefix = prefixOf(line);
  const message = micro?.message ?? ctx.note;
  const fn = ctx.fns?.[run.started ? run.index : FNS.length - 1].fn;

  const onKey = useCallback(
    (e: KeyboardEvent, ui: { toggleFullscreen(): void }) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        step.next();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        step.prev();
      } else if (e.key === " " && ctx.micro.length) {
        if ((e.target as HTMLElement).tagName === "BUTTON") return;
        e.preventDefault();
        run.toggle();
      } else if (e.key === "f") ui.toggleFullscreen();
    },
    [step, ctx.micro.length, run],
  );

  const stage = (
    <VisualizationStage
      label={`Διάγραμμα hash table: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            {fn
              ? `${WORDS.length} λέξεις, ${BUCKETS} κάδοι`
              : s.list
                ? "Λίστα"
                : `${BUCKETS} κάδοι`}
          </div>
          <div className="text-text text-[13px] font-medium">
            {fn
              ? `hash: ${HASHES[fn].short}`
              : s.op
                ? s.list
                  ? `find("${s.op.key}")`
                  : opText(s.op)
                : "προϊόν → τεμάχια"}
          </div>
        </div>
      }
      legend={
        def.kind !== "intro" && (
          <ul
            className="border-border bg-surface/90 text-text-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-2.5 py-1.5 text-[12px] backdrop-blur max-sm:hidden"
            aria-label="Υπόμνημα"
          >
            {LEGEND.filter((l) => l.kinds.includes(def.kind)).map((l) => {
              const t = ARR_TONES[l.role];
              return (
                <li key={l.text} className="flex items-center gap-1.5">
                  <CubeIcon top={t.top} left={t.left} right={t.right} /> {l.text}
                </li>
              );
            })}
          </ul>
        )
      }
      controls={
        ctx.micro.length > 0 && (
          <RunControls
            started={run.started}
            playing={run.playing}
            index={run.index}
            length={run.length}
            speed={speed}
            onToggle={run.toggle}
            onPrev={run.prev}
            onNext={run.next}
          />
        )
      }
    >
      {fn ? <PilesScene keys={WORDS} fn={fn} m={BUCKETS} /> : <HTScene state={s} />}
    </VisualizationStage>
  );

  const panel = (
    <>
      <StepExplanationPanel
        view={view}
        index={step.index}
        total={step.total}
        onPrev={step.prev}
        onNext={step.next}
        nextTitle={HT_STEPS[step.index + 1]?.title}
        finish={{ label: "Συνέχεια: Αναλυτική θεωρία", href: "/learn/hash-tables/theory/" }}
      />

      <section
        className="flex h-[250px] min-h-0 shrink-0 flex-col"
        aria-label="Συγχρονισμένος κώδικας"
      >
        <CodeView
          sample={code}
          activeLabel={line}
          focus={{ from: `${prefix}-begin`, to: `${prefix}-end` }}
          fill
          compact
          className="h-full"
        />
      </section>

      <LiveStatePanel
        title={def.kind === "recap" ? "Τρεις δομές" : "Πού βρισκόμαστε"}
        footer={
          def.kind === "recap" ? "Θεωρητικό κόστος, όχι μέτρηση." : "Από την πραγματική εκτέλεση."
        }
      >
        <div className="grid gap-2 text-[13px]" data-testid="ht-panel">
          {def.kind === "recap" ? <Costs /> : fn ? <SpreadTable fn={fn} /> : <HTPanel s={s} />}
          <div className="flex flex-wrap gap-x-4">
            {(
              [
                ["letters", "Γράμματα"],
                ["look", "Κάδοι που ανοίχτηκαν"],
                ["cmp", "Συγκρίσεις κλειδιών"],
              ] as const
            ).map(
              ([k, label]) =>
                k in counters && (
                  <span key={k} data-counter={k}>
                    <span className="text-text-2">{label}: </span>
                    <b className="font-mono">{counters[k]}</b>
                  </span>
                ),
            )}
          </div>
        </div>
        {message && (
          <p className="text-text-2 mt-2 text-[13px] leading-snug" data-testid="run-message">
            {message.replace(/\*\*|`/g, "")}
          </p>
        )}
      </LiveStatePanel>
    </>
  );

  return (
    <LessonWorkspace
      onKey={onKey}
      stage={stage}
      panel={panel}
      timeline={
        <LessonTimeline
          items={HT_STEPS.map((x) => ({ title: x.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}
