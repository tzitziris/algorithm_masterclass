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
  ADDED,
  BIG,
  CLIMB,
  COSTS,
  GONE,
  HEAP_STEPS,
  heapCtx,
  MAX_ADDED,
  prefixOf,
  SOUGHT,
  thousands,
  type HeapKind,
} from "@/content/visual/binary-heaps";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { HOLE, levelsFor, type HeapState } from "@/lib/algorithms/binary-heaps/heap";
import type { HighlightedSample } from "@/lib/code/types";
import { HeapScene } from "./HeapScene";

const LESSON = "binary-heaps";

const MOVES: HeapKind[] = ["insert", "root", "extract", "wrong", "remove", "max", "order"];
const LEGEND: { role: CubeRole | "off"; text: string; kinds: HeapKind[] }[] = [
  { role: "write", text: "τώρα", kinds: ["rule", "loose", "array", ...MOVES] },
  { role: "compare", text: "συγκρίνεται", kinds: ["rule", ...MOVES] },
  { role: "found", text: "τηρεί τον κανόνα", kinds: ["rule"] },
  { role: "moved", text: "δρόμος", kinds: ["loose", "array", ...MOVES] },
  { role: "off", text: "δεν χρειάστηκε", kinds: ["loose"] },
  { role: "over", text: "σπάει", kinds: ["wrong"] },
  { role: "found", text: "πρώτο στη σειρά", kinds: ["extract"] },
  { role: "over", text: "αταξινόμητος", kinds: ["cost"] },
  { role: "compare", text: "ταξινομημένος", kinds: ["cost"] },
  { role: "read", text: "heap", kinds: ["cost"] },
];
const OFF = { top: "var(--surface-2)", left: "var(--iso-ghost)", right: "var(--iso-ghost)" };

const TOOLBAR: Record<HeapKind, string> = {
  rule: "isHeap(): κάθε γονιός ≤ παιδιά",
  loose: `contains(${SOUGHT})`,
  array: "παιδιά 2i + 1, 2i + 2 · γονιός (i − 1) / 2",
  insert: `push(${ADDED})`,
  root: `push(${CLIMB})`,
  extract: "pop(): βγάζει το μικρότερο",
  wrong: "pop() με λάθος παιδί",
  remove: `remove(${GONE})`,
  max: `max-heap: push(${MAX_ADDED})`,
  order: "push 7, 6, 5, 4, 3, 2, 1",
  cost: `100 πράξεις, ως ${thousands(BIG.n)} στοιχεία`,
};

/** What the run did so far, and the array. */
export function HeapPanel({ s, counters }: { s: HeapState; counters: Record<string, number> }) {
  const items = s.items.filter((x) => x.id !== HOLE.id);
  const rows: [string, string, string][] = [
    [
      "Είδος",
      s.kind === "min" ? "min-heap: το μικρότερο πάνω" : "max-heap: το μεγαλύτερο πάνω",
      "kind",
    ],
    ["Στην κορυφή", items.length && s.hole !== 0 ? String(s.items[0].value) : "–", "top"],
    ["Στοιχεία, επίπεδα", `${items.length}, ${levelsFor(s.items.length)}`, "size"],
    ["Συγκρίσεις", String(counters.compares ?? 0), "compares"],
    ["Ανταλλαγές", String(counters.swaps ?? 0), "swaps"],
  ];
  if (s.current !== undefined) rows.push(["Θέση", `i = ${s.current}`, "at"]);
  if (s.out.length) rows.push(["Βγήκε", s.out.join(" "), "out"]);
  rows.push([
    "a[ ]",
    s.items.map((x) => (x.id === HOLE.id ? "·" : x.value)).join(" ") || "–",
    "array",
  ]);
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[12.5px]">
      {rows.map(([name, value, id]) => (
        <div key={id} className="contents">
          <dt className="text-text-2">{name}</dt>
          <dd className="font-mono font-semibold" data-testid={`heap-${id}`}>
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function CostTable() {
  const rows = [
    ["Κοίτα το πρώτο", "O(n)", "O(1)", "O(1)"],
    ["Εισαγωγή", "O(1)", "O(n)", "O(log n)"],
    ["Βγάλε το πρώτο", "O(n)", "O(1)", "O(log n)"],
    ["Βρες τιμή", "O(n)", "O(log n)", "O(n)"],
  ];
  return (
    <table className="w-full text-[12.5px]" data-testid="cost-table">
      <thead>
        <tr className="text-text-2 text-left">
          <th className="font-normal">πράξη</th>
          <th className="px-1.5 font-normal">αταξινόμητος</th>
          <th className="px-1.5 font-normal">ταξινομημένος</th>
          <th className="font-normal">heap</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, unsorted, sorted, heap]) => (
          <tr key={name}>
            <th className="text-left font-semibold">{name}</th>
            <td className="text-text-2 px-1.5">{unsorted}</td>
            <td className="text-text-2 px-1.5">{sorted}</td>
            <td>{heap}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Steps per operation, for growing collections. */
function CostScene() {
  return (
    <BarRows
      testId="cost-scene"
      data={{ "data-unsorted": BIG.unsorted, "data-sorted": BIG.sorted, "data-heap": BIG.heap }}
      scale={BIG.unsorted * 1.15}
      front={3}
      first={1}
      every={5}
      label={`Μέσος όρος βημάτων ανά πράξη σε 100 ως ${thousands(BIG.n)} στοιχεία: αταξινόμητος ${BIG.unsorted}, ταξινομημένος ${BIG.sorted}, heap ${BIG.heap}.`}
      rows={[
        {
          caption: "ΧΩΡΙΣ ΣΕΙΡΑ",
          values: COSTS.map((c) => c.unsorted),
          roleOf: () => "over",
          tip: `${thousands(BIG.unsorted)} βήματα`,
          tipId: "unsorted-chip",
        },
        {
          caption: "ΣΕ ΣΕΙΡΑ",
          values: COSTS.map((c) => c.sorted),
          roleOf: () => "compare",
          tip: `${BIG.sorted} βήματα`,
          tipId: "sorted-chip",
        },
        {
          caption: "HEAP",
          values: COSTS.map((c) => c.heap),
          roleOf: () => "read",
          tip: `${BIG.heap} βήματα`,
          tipId: "heap-chip",
        },
      ]}
    />
  );
}

export function HeapWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, HEAP_STEPS.length);
  const def = HEAP_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => heapCtx(step.index), [step.index]);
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
      label={`Διάγραμμα heap: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            {cost ? "Κόστος" : def.kind === "max" ? "Max-heap" : "Min-heap"}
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
      {cost ? <CostScene /> : <HeapScene state={s} />}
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
        nextTitle={HEAP_STEPS[step.index + 1]?.title}
        finish={{
          label: "Συνέχεια: Αναλυτική θεωρία",
          href: "/learn/binary-heaps/theory/",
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
        title={cost ? "Ποια δομή για ποια δουλειά" : "Πού βρισκόμαστε"}
        footer={cost ? "n = πλήθος στοιχείων." : "Από την πραγματική εκτέλεση."}
      >
        <div className="grid gap-2 text-[13px]" data-testid="heap-panel">
          {cost ? <CostTable /> : <HeapPanel s={s} counters={counters} />}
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
          items={HEAP_STEPS.map((x) => ({ title: x.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}
