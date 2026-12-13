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
  CH_STEPS,
  chCtx,
  COSTS,
  LOADS,
  num,
  prefixOf,
  STAGE_M,
  TABLE_M,
  type CHKind,
} from "@/content/visual/collision-handling";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { TOMB, type CHState } from "@/lib/algorithms/collision-handling/collisions";
import { opText } from "@/lib/algorithms/hash-tables/table";
import type { HighlightedSample } from "@/lib/code/types";
import { CHScene } from "./CHScene";
import { LoadScene } from "./LoadScene";

const LESSON = "collision-handling";

const CHAIN: CHKind[] = ["chain", "walk", "cut"];
const PROBE: CHKind[] = ["probe", "follow", "wrap", "trap", "tomb"];
const LEGEND: { role: CubeRole; text: string; kinds: CHKind[] }[] = [
  { role: "read", text: "ζητούμενο", kinds: ["clash", ...CHAIN] },
  { role: "plain", text: "κόμβος", kinds: [...CHAIN, "recap"] },
  { role: "plain", text: "στον κάδο του", kinds: ["clash", "probe", "follow", "wrap", "tomb"] },
  { role: "moved", text: "μετατοπισμένο", kinds: PROBE },
  { role: "compare", text: "σύγκριση", kinds: ["clash", ...CHAIN, "probe", "follow", "wrap"] },
  { role: "write", text: "γράφτηκε", kinds: ["chain", "walk", "probe", "wrap", "tomb"] },
  { role: "found", text: "βρέθηκε", kinds: ["walk", "follow"] },
  { role: "over", text: "χάθηκε", kinds: ["trap"] },
  { role: "over", text: "ταφόπλακα", kinds: ["tomb"] },
  { role: "read", text: "ξεκινά από πιασμένο κάδο", kinds: ["load"] },
  { role: "over", text: "η χειρότερη", kinds: ["load"] },
];

/** The request, how full the table is, and what it holds. */
export function CHPanel({ s }: { s: CHState }) {
  const m = s.mode === "chain" ? s.chains.length : s.slots.length;
  const n =
    s.mode === "chain"
      ? s.chains.reduce((a, c) => a + c.length, 0)
      : s.slots.filter((x) => x && x !== TOMB).length;
  const parts =
    s.mode === "chain"
      ? s.chains.flatMap((c, k) => (c.length ? [`${k}: ${c.map((e) => e.key).join(" → ")}`] : []))
      : s.slots.flatMap((x, k) => (x ? [`${k}: ${x === TOMB ? "✕" : x.key}`] : []));
  return (
    <div className="grid gap-1.5 text-[12.5px]">
      {s.op && (
        <div>
          <span className="text-text-2">πράξη: </span>
          <b className="font-mono" data-testid="op">
            {opText(s.op)}
          </b>
        </div>
      )}
      <div className="flex items-center gap-2">
        <span className="text-text-2">γεμάτος:</span>
        <span className="bg-surface-2 h-1.5 w-24 overflow-hidden rounded-full" aria-hidden>
          <span
            className="block h-full bg-[var(--accent)]"
            style={{ width: `${Math.min(100, (100 * n) / m)}%` }}
          />
        </span>
        <b className="font-mono" data-testid="load">
          {n} / {m}
        </b>
      </div>
      <div className="font-mono" data-testid="contents">
        {parts.join(" · ") || "κανένα κλειδί"}
      </div>
    </div>
  );
}

/** Mean cost of a search, measured on random keys. */
function CostTable() {
  return (
    <table className="w-full text-[12.5px]" data-testid="cost-compare">
      <thead>
        <tr className="text-text-2 text-left">
          <th className="font-normal">{TABLE_M.toLocaleString("el-GR")} κάδοι, γεμάτοι</th>
          {COSTS.map((c) => (
            <th key={c.load} className="text-right font-mono font-normal">
              {c.load * 100}%
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {(
          [
            ["αλυσίδες, βρέθηκε", "chainHit"],
            ["αλυσίδες, δεν υπάρχει", "chainMiss"],
            ["probing, βρέθηκε", "probeHit"],
            ["probing, δεν υπάρχει", "probeMiss"],
          ] as const
        ).map(([name, k]) => (
          <tr key={k}>
            <td className="text-text-2">{name}</td>
            {COSTS.map((c) => (
              <td key={c.load} className="text-right font-mono font-semibold">
                {num(c[k])}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const COMPARE: [string, string, string][] = [
  ["σε κάθε κάδο", "αλυσίδα κόμβων", "ένα ζεύγος"],
  ["διαγραφή", "ένας δείκτης", "ταφόπλακα"],
  ["αντέχει γεμάτος", "ως 100% και πάνω", "ως 65% περίπου"],
  ["μνήμη", "κόμβοι σκόρπιοι", "ένας πίνακας"],
  ["στην πράξη", "HashMap (Java)", "dict (Python)"],
];

function Compare() {
  return (
    <table className="w-full text-[12.5px]" data-testid="compare-table">
      <thead>
        <tr className="text-text-2 text-left">
          <th />
          <th className="font-normal">αλυσίδες</th>
          <th className="font-normal">probing</th>
        </tr>
      </thead>
      <tbody>
        {COMPARE.map(([name, a, b]) => (
          <tr key={name}>
            <td className="text-text-2 py-0.5 pr-2">{name}</td>
            <td className="pr-2 font-semibold">{a}</td>
            <td className="font-semibold">{b}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function CHWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, CH_STEPS.length);
  const def = CH_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => chCtx(step.index), [step.index]);
  const view = def.view(ctx);
  const run = useMicroRun(
    ctx.micro.length,
    speed,
    `${step.index}`,
    def.kind === "load" ? 1600 : 900,
  );
  const micro = run.started ? ctx.micro[run.index] : undefined;
  const s = micro ? micro.state : ctx.idle;
  const counters = micro?.counters ?? ctx.counters;
  const line = micro?.line ?? ctx.line;
  const prefix = prefixOf(line);
  const message = micro?.message ?? ctx.note;
  const load = ctx.loads?.[run.started ? run.index : LOADS.length - 1];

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
      label={`Διάγραμμα συγκρούσεων: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            {load
              ? `${load.n} κλειδιά, ${STAGE_M} κάδοι`
              : s.mode === "chain"
                ? "Αλυσίδες"
                : "Linear probing"}
          </div>
          <div className="text-text text-[13px] font-medium">
            {load ? `γεμάτος ${load.percent}%` : s.op ? opText(s.op) : "προϊόν → τεμάχια"}
          </div>
        </div>
      }
      legend={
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
      {load ? <LoadScene profile={load.profile} /> : <CHScene state={s} />}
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
        nextTitle={CH_STEPS[step.index + 1]?.title}
        finish={{ label: "Συνέχεια: Αναλυτική θεωρία", href: "/learn/collision-handling/theory/" }}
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
        title={def.kind === "recap" ? "Οι δύο τρόποι" : "Πού βρισκόμαστε"}
        footer={def.kind === "recap" ? "Σύνοψη, όχι μέτρηση." : "Από την πραγματική εκτέλεση."}
      >
        <div className="grid gap-2 text-[13px]" data-testid="ch-panel">
          {def.kind === "recap" ? <Compare /> : load ? <CostTable /> : <CHPanel s={s} />}
          <div className="flex flex-wrap gap-x-4">
            {(
              [
                ["look", s.mode === "chain" ? "Κόμβοι" : "Κάδοι που κοιτάχτηκαν"],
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
          items={CH_STEPS.map((x) => ({ title: x.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}
