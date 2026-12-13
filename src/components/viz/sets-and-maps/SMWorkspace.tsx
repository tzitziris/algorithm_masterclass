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
  COSTS,
  N,
  num,
  prefixOf,
  QUANTITY,
  SM_STEPS,
  smCtx,
  TARGET,
  TIERS,
  type SMKind,
} from "@/content/visual/sets-and-maps";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import {
  entries,
  type FloorState,
  type OrderState,
  type SMState,
} from "@/lib/algorithms/sets-and-maps/keyed";
import type { HighlightedSample } from "@/lib/code/types";
import { OrderScene } from "./OrderScene";
import { SMScene } from "./SMScene";
import { TierScene } from "./TierScene";

const LESSON = "sets-and-maps";

const LOOPS: SMKind[] = ["unique", "count", "pair", "group"];
const LEGEND: { role: CubeRole; text: string; kinds: SMKind[] }[] = [
  {
    role: "plain",
    text: "κλειδί",
    kinds: ["ask", "common", "get", "update", "order", "recap", ...LOOPS],
  },
  { role: "moved", text: "τιμή", kinds: ["get", "update", "count", "pair", "group"] },
  { role: "write", text: "τώρα", kinds: ["ask", "common", "get", "update", "order", ...LOOPS] },
  { role: "read", text: "πρώτη φορά", kinds: ["unique", "count", "pair", "group"] },
  { role: "found", text: "βρέθηκε", kinds: ["ask", "common", "get", "pair", "floor"] },
  { role: "compare", text: "σύγκριση", kinds: ["floor"] },
  { role: "read", text: "το καλύτερο ως τώρα", kinds: ["floor"] },
];

const TOOLBAR: Record<SMKind, string> = {
  ask: "υπάρχει;",
  unique: "επισκέψεις → μοναδικές χώρες",
  common: "και τις δύο μέρες",
  get: "χώρα → επισκέψεις",
  update: "άλλη μία επίσκεψη",
  count: "χώρα → επισκέψεις",
  pair: `δύο αριθμοί με άθροισμα ${TARGET}`,
  group: "γράμματα → λέξεις",
  order: "ίδια κλειδιά, τρεις σειρές",
  floor: `έκπτωση για ${QUANTITY} τεμάχια`,
  recap: "ίδια κλειδιά, τρεις σειρές",
};

/** What the table holds and what came out of it. */
export function SMPanel({ s }: { s: SMState }) {
  const all = entries(s.table);
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[12.5px]" data-testid="contents">
      <dt className="text-text-2">{s.mode === "set" ? "Set" : "Map"}</dt>
      <dd className="font-mono font-semibold">
        {all.length
          ? all
              .map((e) =>
                e.value === null
                  ? e.key
                  : `${e.key} → ${Array.isArray(e.value) ? `[${e.value.join(", ")}]` : e.value}`,
              )
              .join(" · ")
          : "άδειο"}
      </dd>
      {(s.out.length > 0 || s.mode === "set" || s.mode === "pair") && (
        <>
          <dt className="text-text-2">Αποτέλεσμα</dt>
          <dd className="font-mono font-semibold" data-testid="out">
            {s.out.length ? s.out.join(", ") : "–"}
          </dd>
        </>
      )}
    </dl>
  );
}

/** The order in which each kind gives its keys back. */
export function OrderPanel({ s }: { s: OrderState }) {
  const rows = [
    ["HashSet", entries(s.table).map((e) => e.key)],
    ["LinkedHashSet", s.linked],
    ["TreeSet", s.sorted],
  ] as const;
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[12.5px]" data-testid="orders">
      {rows.map(([name, keys]) => (
        <div key={name} className="contents">
          <dt className="text-text-2">{name}</dt>
          <dd className="font-mono font-semibold">{keys.join(", ") || "–"}</dd>
        </div>
      ))}
    </dl>
  );
}

export function FloorPanel({ s, cmp }: { s: FloorState; cmp: number }) {
  const left = TIERS.slice(s.lo, s.hi + 1).map((t) => t.from);
  const best = s.best < 0 ? undefined : TIERS[s.best];
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[12.5px]" data-testid="floor">
      <dt className="text-text-2">Ποσότητα</dt>
      <dd className="font-mono font-semibold">{s.q}</dd>
      <dt className="text-text-2">Υποψήφια</dt>
      <dd className="font-mono font-semibold">{left.join(", ") || "κανένα"}</dd>
      <dt className="text-text-2">{s.done ? "Απάντηση" : "Ως τώρα"}</dt>
      <dd className="font-mono font-semibold">{best ? `${best.from} → ${best.off}%` : "null"}</dd>
      <dt className="text-text-2">Συγκρίσεις</dt>
      <dd className="font-mono font-semibold" data-counter="cmp">
        {cmp}
      </dd>
    </dl>
  );
}

/** Find cost and iteration order of every choice. */
function ChoiceTable() {
  const rows = [
    ["λίστα", COSTS.list, "άφιξης"],
    ["Hash…", COSTS.hash, "καμία"],
    ["LinkedHash…", COSTS.hash, "άφιξης"],
    ["ταξινομημένα", COSTS.sorted, "ταξινομημένη"],
  ] as const;
  return (
    <table className="w-full text-[12.5px]" data-testid="choice-table">
      <thead>
        <tr className="text-text-2 text-left">
          <th className="font-normal">δομή</th>
          <th className="pr-4 text-right font-normal">συγκρίσεις</th>
          <th className="font-normal">σειρά</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, cost, order]) => (
          <tr key={name}>
            <td className="font-semibold">{name}</td>
            <td className="pr-4 text-right font-mono">{num(cost)}</td>
            <td>{order}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const COUNTERS = [
  ["look", "Αναζητήσεις"],
  ["list", "Συγκρίσεις αν ήταν λίστα"],
] as const;

export function SMWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, SM_STEPS.length);
  const def = SM_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => smCtx(step.index), [step.index]);
  const view = def.view(ctx);
  const { play } = ctx;
  const size = ctx.replay ? play.micro.length : 0;
  const run = useMicroRun(size, speed, `${step.index}`, 900);
  const at = size > 0 && run.started ? run.index : play.micro.length - 1;
  const frame = play.micro[at];
  const line = frame.line!;
  const counters = frame.counters ?? {};
  const prefix = prefixOf(line);
  const message = size > 0 && run.started ? frame.message : ctx.note;

  const onKey = useCallback(
    (e: KeyboardEvent, ui: { toggleFullscreen(): void }) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        step.next();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        step.prev();
      } else if (e.key === " " && size) {
        if ((e.target as HTMLElement).tagName === "BUTTON") return;
        e.preventDefault();
        run.toggle();
      } else if (e.key === "f") ui.toggleFullscreen();
    },
    [step, size, run],
  );

  const heading =
    play.scene === "table"
      ? play.micro[at].state.mode === "set"
        ? "Set"
        : "Map"
      : play.scene === "order"
        ? "Σειρά διάσχισης"
        : "Ταξινομημένα κλειδιά";

  const stage = (
    <VisualizationStage
      label={`Διάγραμμα set και map: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            {heading}
          </div>
          <div className="text-text text-[13px] font-medium">{TOOLBAR[def.kind]}</div>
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
        size > 0 && (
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
      {play.scene === "table" && <SMScene state={play.micro[at].state} fit={play.fit} />}
      {play.scene === "order" && (
        <OrderScene state={play.micro[at].state} line={ctx.replay ? line : undefined} />
      )}
      {play.scene === "tier" && <TierScene tiers={TIERS} state={play.micro[at].state} />}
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
        nextTitle={SM_STEPS[step.index + 1]?.title}
        finish={{ label: "Συνέχεια: Αναλυτική θεωρία", href: "/learn/sets-and-maps/theory/" }}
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
        title={def.kind === "recap" ? `Ένα κλειδί ανάμεσα σε ${num(N)}` : "Τι κρατάμε"}
        footer={def.kind === "recap" ? "Μέσος όρος, μετρημένος." : "Από την πραγματική εκτέλεση."}
      >
        <div className="grid gap-2 text-[13px]" data-testid="sm-panel">
          {def.kind === "recap" ? (
            <ChoiceTable />
          ) : (
            <>
              {play.scene === "table" && <SMPanel s={play.micro[at].state} />}
              {play.scene === "order" && <OrderPanel s={play.micro[at].state} />}
              {play.scene === "tier" && (
                <FloorPanel s={play.micro[at].state} cmp={counters.cmp ?? 0} />
              )}
            </>
          )}
          {LOOPS.includes(def.kind) && (
            <div className="flex flex-wrap gap-x-4">
              {COUNTERS.map(([k, label]) => (
                <span key={k} data-counter={k}>
                  <span className="text-text-2">{label}: </span>
                  <b className="font-mono">{counters[k] ?? 0}</b>
                </span>
              ))}
            </div>
          )}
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
          items={SM_STEPS.map((x) => ({ title: x.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}
