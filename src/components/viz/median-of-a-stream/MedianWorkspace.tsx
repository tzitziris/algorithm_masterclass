"use client";

import { useCallback, useMemo } from "react";
import { CodeView } from "@/components/lesson/CodeView";
import { ARR_TONES, type CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { BarRows } from "@/components/viz/iso/BarRows";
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
  COSTS,
  decimal,
  LONG,
  MEDIAN_STEPS,
  medianCtx,
  PCT,
  prefixOf,
  STREAM,
  thousands,
  type MedianKind,
} from "@/content/visual/median-of-a-stream";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { HOLE } from "@/lib/algorithms/binary-heaps/heap";
import { fmt, sizes, type MedianState } from "@/lib/algorithms/median-of-a-stream/median";
import type { HighlightedSample } from "@/lib/code/types";
import { MedianScene } from "./MedianScene";

const LESSON = "median-of-a-stream";

const MAIN: MedianKind[] = ["first", "two", "side", "even", "lopsided", "across", "long"];
const ALL: MedianKind[] = [...MAIN, "wrong", "nobalance", "percentile"];
const LEGEND: { role: CubeRole; text: string; kinds: MedianKind[] }[] = [
  { role: "write", text: "τώρα", kinds: ALL },
  { role: "compare", text: "συγκρίνεται", kinds: ALL },
  { role: "move", text: "αλλάζει μεριά", kinds: ["two", "across", "long", "percentile"] },
  { role: "found", text: "η μέση", kinds: [...MAIN, "wrong", "nobalance"] },
  { role: "found", text: "η θέση του p", kinds: ["percentile"] },
  { role: "over", text: "λάθος", kinds: ["wrong", "nobalance"] },
  { role: "over", text: "ταξινομημένος πίνακας", kinds: ["cost"] },
  { role: "found", text: "δύο heaps", kinds: ["cost"] },
];

const TOOLBAR: Record<MedianKind, string> = {
  first: `έρχεται το ${STREAM[0]}`,
  two: `έρχεται το ${STREAM[1]}`,
  side: `έρχεται το ${STREAM[2]}`,
  even: `έρχεται το ${STREAM[3]}`,
  lopsided: `έρχεται το ${STREAM[4]}`,
  across: `έρχεται το ${STREAM[5]}: εξισορρόπηση`,
  long: `${LONG.length} τιμές`,
  wrong: "κάτω μισό σε min-heap",
  nobalance: "χωρίς εξισορρόπηση",
  percentile: `p${PCT}: κάτω μέρος ${PCT}%`,
  cost: `ως ${thousands(BIG.n)} τιμές`,
};

const values = (s: MedianState, half: "low" | "high") =>
  s[half].items.filter((x) => x.id !== HOLE.id).map((x) => x.value);

/** The two halves, the answer, the answers so far, the work. */
export function MedianPanel({ s, counters }: { s: MedianState; counters: Record<string, number> }) {
  const [a, b] = sizes(s);
  const part = s.pct ? "μέρος" : "μισό";
  const rows: [string, string, string][] = [
    ["Ροή", `${Math.min((s.at ?? -1) + 1, s.stream.length)} από ${s.stream.length} τιμές`, "read"],
    [`Κάτω ${part}, ${s.low.kind}`, a ? `${a}: ${values(s, "low").join(" ")}` : "–", "low"],
    [`Πάνω ${part}, ${s.high.kind}`, b ? `${b}: ${values(s, "high").join(" ")}` : "–", "high"],
    [s.pct ? `${s.pct}ό εκατοστημόριο` : "Διάμεσος", fmt(s.median), "median"],
  ];
  if (s.truth !== undefined) rows.push(["Σωστή απάντηση", fmt(s.truth), "truth"]);
  else rows.push(["Ως τώρα", s.medians.map(fmt).join(" · ") || "–", "medians"]);
  rows.push([
    "Συγκρίσεις, ανταλλαγές, μεταφορές",
    `${counters.compares ?? 0}, ${counters.swaps ?? 0}, ${counters.moves ?? 0}`,
    "work",
  ]);
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[12.5px]">
      {rows.map(([name, value, id]) => (
        <div key={id} className="contents">
          <dt className="text-text-2">{name}</dt>
          <dd className="font-mono font-semibold" data-testid={`med-${id}`}>
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function CostTable() {
  const rows = [
    ["Ταξινόμηση σε κάθε ερώτηση", "O(1)", "O(n log n)"],
    ["Ταξινομημένος πίνακας", "O(n)", "O(1)"],
    ["Quickselect σε κάθε ερώτηση", "O(1)", "O(n) μ.ό."],
    ["Δύο heaps", "O(log n)", "O(1)"],
  ];
  return (
    <table className="w-full text-[12.5px]" data-testid="cost-table">
      <thead>
        <tr className="text-text-2 text-left">
          <th className="font-normal">τρόπος</th>
          <th className="px-1.5 font-normal">προσθήκη</th>
          <th className="font-normal">διάμεσος</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, add, read]) => (
          <tr key={name}>
            <th className="text-left font-semibold">{name}</th>
            <td className="text-text-2 px-1.5">{add}</td>
            <td className="text-text-2">{read}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Work per value, for growing inputs. */
function CostScene() {
  return (
    <BarRows
      testId="cost-scene"
      data={{ "data-sorted": BIG.sorted, "data-heaps": BIG.heaps }}
      scale={BIG.sorted * 1.15}
      front={3}
      first={1}
      every={5}
      label={`Βήματα ανά τιμή, για 100 ως ${thousands(BIG.n)} τιμές: ταξινομημένος πίνακας ${decimal(BIG.sorted)}, δύο heaps ${decimal(BIG.heaps)}.`}
      rows={[
        {
          caption: "ΤΑΞ. ΠΙΝΑΚΑΣ",
          values: COSTS.map((c) => c.sorted),
          roleOf: () => "over",
          tip: `${decimal(BIG.sorted)} ανά τιμή`,
          tipId: "sorted-chip",
        },
        {
          caption: "ΔΥΟ HEAPS",
          values: COSTS.map((c) => c.heaps),
          roleOf: () => "found",
          tip: `${decimal(BIG.heaps)} ανά τιμή`,
          tipId: "heaps-chip",
        },
      ]}
    />
  );
}

export function MedianWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, MEDIAN_STEPS.length);
  const def = MEDIAN_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => medianCtx(step.index), [step.index]);
  const view = def.view(ctx);
  const run = useMicroRun(ctx.micro.length, speed, `${step.index}`, 900);
  const micro = run.started ? ctx.micro[run.index] : undefined;
  const s = micro?.state ?? ctx.idle;
  const line = micro?.line ?? ctx.line;
  const prefix = prefixOf(line);
  const message = micro?.message ?? ctx.note;
  const cost = def.kind === "cost";
  const counters = (micro ?? ctx).counters ?? {};
  const size = ctx.micro.length;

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

  const stage = (
    <VisualizationStage
      label={`Διάγραμμα διαμέσου: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            {cost ? "Κόστος" : def.kind === "percentile" ? "Εκατοστημόριο" : "Δύο heaps"}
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
      {cost ? <CostScene /> : <MedianScene state={s} />}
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
        nextTitle={MEDIAN_STEPS[step.index + 1]?.title}
        finish={{
          label: "Συνέχεια: Αναλυτική θεωρία",
          href: "/learn/median-of-a-stream/theory/",
        }}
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
        title={cost ? "Τέσσερις τρόποι" : "Πού βρισκόμαστε"}
        footer={cost ? "n = πλήθος τιμών ως τώρα." : "Από την πραγματική εκτέλεση."}
      >
        <div className="grid gap-2 text-[13px]" data-testid="median-panel">
          {cost ? <CostTable /> : <MedianPanel s={s} counters={counters} />}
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
          items={MEDIAN_STEPS.map((x) => ({ title: x.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}
