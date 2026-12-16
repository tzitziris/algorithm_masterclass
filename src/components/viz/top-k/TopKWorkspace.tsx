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
  COST_K,
  COSTS,
  COUNTS,
  decimal,
  K,
  LONG_K,
  prefixOf,
  thousands,
  TOPK_STEPS,
  topkCtx,
  WORDS_K,
  type TopKKind,
} from "@/content/visual/top-k";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { HOLE, type HeapState } from "@/lib/algorithms/binary-heaps/heap";
import type { HighlightedSample } from "@/lib/code/types";
import { TopKScene } from "./TopKScene";

const LESSON = "top-k";

const STREAMS: TopKKind[] = ["fill", "newcomer", "drop", "last", "long", "smallest"];
const LEGEND: { role: CubeRole | "off"; text: string; kinds: TopKKind[] }[] = [
  { role: "write", text: "τώρα", kinds: [...STREAMS, "answer", "wrong", "frequent", "all"] },
  { role: "compare", text: "συγκρίνεται", kinds: ["wrong", "frequent", "all", "answer"] },
  { role: "found", text: "κρατιέται", kinds: [...STREAMS, "frequent"] },
  { role: "off", text: "πετάχτηκε", kinds: [...STREAMS, "frequent"] },
  { role: "moved", text: "βγήκε αργότερα", kinds: STREAMS },
  { role: "moved", text: "δρόμος", kinds: ["wrong", "answer", "all"] },
  { role: "found", text: "απάντηση", kinds: ["answer", "all"] },
  { role: "over", text: "ταξινόμηση", kinds: ["cost"] },
  { role: "compare", text: "heap όλων", kinds: ["cost"] },
  { role: "read", text: "heap μεγέθους k", kinds: ["cost"] },
];
const OFF = { top: "var(--surface-2)", left: "var(--iso-ghost)", right: "var(--iso-ghost)" };

const TOOLBAR: Record<TopKKind, string> = {
  fill: `k = ${K}: γεμίζει ο min-heap`,
  newcomer: "έρχεται το 7",
  drop: "έρχεται το 1",
  last: "έρχεται το 8",
  answer: "pop × 3: η απάντηση με σειρά",
  long: `16 τιμές, k = ${LONG_K}`,
  wrong: "max-heap με τα k: έρχεται το 7",
  smallest: `τα ${K} μικρότερα: max-heap`,
  frequent: `οι ${WORDS_K} συχνότερες λέξεις`,
  all: `max-heap από όλα, ${K} × pop`,
  cost: `k = ${COST_K}, ως ${thousands(BIG.n)} τιμές`,
};

/** What is kept, what was dropped, the weakest. */
export function TopKPanel({
  s,
  counters,
  kind,
}: {
  s: HeapState;
  counters: Record<string, number>;
  kind?: TopKKind;
}) {
  const items = s.items.filter((x) => x.id !== HOLE.id);
  const kept = [...items].sort((a, b) =>
    s.kind === "min" ? b.value - a.value : a.value - b.value,
  );
  const rows: [string, string, string][] = [];
  if (s.stream) {
    const read = Math.min((s.at ?? 0) + 1, s.stream.length);
    rows.push(["Ροή", `${read} από ${s.stream.length} τιμές`, "read"]);
  }
  rows.push([
    kind === "frequent" ? "Κρατάμε" : "Στον heap",
    kind === "frequent"
      ? kept.map((x) => `${x.id.slice(1)}${x.value}`).join(" ") || "–"
      : kept.map((x) => x.value).join(" ") || "–",
    "kept",
  ]);
  rows.push([
    kind === "wrong" || kind === "all" ? "Κορυφή" : "Ο πιο αδύναμος",
    items.length && s.hole !== 0 ? String(s.items[0].value) : "–",
    "top",
  ]);
  if (s.fate)
    rows.push(["Πετάχτηκαν αμέσως", String(s.fate.filter((f) => f === "out").length), "dropped"]);
  if (s.result) rows.push(["Απάντηση", s.result.join(" ") || "–", "result"]);
  rows.push([
    "Συγκρίσεις, ανταλλαγές",
    `${counters.compares ?? 0}, ${counters.swaps ?? 0}`,
    "work",
  ]);
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[12.5px]">
      {rows.map(([name, value, id]) => (
        <div key={id} className="contents">
          <dt className="text-text-2">{name}</dt>
          <dd className="font-mono font-semibold" data-testid={`topk-${id}`}>
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function CostTable() {
  const rows = [
    ["Ταξινόμηση όλων", "O(n log n)", "O(n)", "όχι"],
    ["Heap όλων, k × pop", "O(n + k log n)", "O(n)", "όχι"],
    ["Heap μεγέθους k", "O(n log k)", "O(k)", "ναι"],
    ["Quickselect", "O(n) μέσος όρος", "O(n)", "όχι"],
  ];
  return (
    <table className="w-full text-[12.5px]" data-testid="cost-table">
      <thead>
        <tr className="text-text-2 text-left">
          <th className="font-normal">τρόπος</th>
          <th className="px-1.5 font-normal">χρόνος</th>
          <th className="px-1.5 font-normal">μνήμη</th>
          <th className="font-normal">ροή;</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, time, memory, stream]) => (
          <tr key={name}>
            <th className="text-left font-semibold">{name}</th>
            <td className="text-text-2 px-1.5">{time}</td>
            <td className="text-text-2 px-1.5">{memory}</td>
            <td>{stream}</td>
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
      data={{ "data-sort": BIG.sort, "data-all": BIG.all, "data-heap": BIG.heap }}
      scale={BIG.sort * 1.15}
      front={3}
      first={1}
      every={5}
      label={`Βήματα ανά τιμή για τις ${COST_K} μεγαλύτερες, σε 100 ως ${thousands(BIG.n)} τιμές: ταξινόμηση ${decimal(BIG.sort)}, heap όλων ${decimal(BIG.all)}, heap μεγέθους k ${decimal(BIG.heap)}.`}
      rows={[
        {
          caption: "ΤΑΞΙΝΟΜΗΣΗ",
          values: COSTS.map((c) => c.sort),
          roleOf: () => "over",
          tip: `${decimal(BIG.sort)} ανά τιμή`,
          tipId: "sort-chip",
        },
        {
          caption: "HEAP ΟΛΩΝ",
          values: COSTS.map((c) => c.all),
          roleOf: () => "compare",
          tip: `${decimal(BIG.all)} ανά τιμή`,
          tipId: "all-chip",
        },
        {
          caption: "HEAP k",
          values: COSTS.map((c) => c.heap),
          roleOf: () => "read",
          tip: `${decimal(BIG.heap)} ανά τιμή`,
          tipId: "heap-chip",
        },
      ]}
    />
  );
}

export function TopKWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, TOPK_STEPS.length);
  const def = TOPK_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => topkCtx(step.index), [step.index]);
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
      label={`Διάγραμμα top-k: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            {cost
              ? "Κόστος"
              : ["wrong", "smallest", "all"].includes(def.kind)
                ? "Max-heap"
                : "Min-heap"}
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
            const t = l.role === "off" ? OFF : ARR_TONES[l.role];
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
      {cost ? (
        <CostScene />
      ) : (
        <TopKScene state={s} counts={def.kind === "frequent" ? COUNTS : undefined} room={K} />
      )}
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
        nextTitle={TOPK_STEPS[step.index + 1]?.title}
        finish={{
          label: "Συνέχεια: Αναλυτική θεωρία",
          href: "/learn/top-k/theory/",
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
        title={cost ? "Τρεις τρόποι για τα k" : "Πού βρισκόμαστε"}
        footer={cost ? "n = πλήθος τιμών, k = πόσες θέλουμε." : "Από την πραγματική εκτέλεση."}
      >
        <div className="grid gap-2 text-[13px]" data-testid="topk-panel">
          {cost ? <CostTable /> : <TopKPanel s={s} counters={counters} kind={def.kind} />}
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
          items={TOPK_STEPS.map((x) => ({ title: x.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}
