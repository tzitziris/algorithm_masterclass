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
  ADD,
  BIG,
  CHANGE,
  COSTS,
  MIN,
  prefixOf,
  PUSH,
  QUERY,
  SEG_STEPS,
  segCtx,
  SHOW,
  thousands,
  WHOLE,
  type SegKind,
} from "@/content/visual/segment-trees";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { fmt, shapeOf, type SegState } from "@/lib/algorithms/segment-trees/segtree";
import type { HighlightedSample } from "@/lib/code/types";
import { SegScene } from "./SegScene";

const LESSON = "segment-trees";

const ASK: SegKind[] = ["whole", "query", "min", "push"];
const LEGEND: { role: CubeRole | "off"; text: string; kinds: SegKind[] }[] = [
  {
    role: "write",
    text: "τώρα",
    kinds: ["problem", "build", ...ASK, "update", "lazy", "storage", "uneven"],
  },
  { role: "found", text: "μέσα", kinds: [...ASK, "lazy"] },
  { role: "moved", text: "μισός", kinds: [...ASK, "lazy"] },
  { role: "moved", text: "δρόμος", kinds: ["update"] },
  { role: "off", text: "έξω", kinds: ["whole", "query", "min"] },
  { role: "off", text: "εκκρεμεί", kinds: ["lazy", "push"] },
  { role: "compare", text: "νέα τιμή", kinds: ["problem", "update", "lazy", "push"] },
  { role: "read", text: "στον πίνακα", kinds: ["storage", "uneven"] },
  { role: "over", text: "προθέματα", kinds: ["cost"] },
  { role: "compare", text: "απλός πίνακας", kinds: ["cost"] },
  { role: "read", text: "segment tree", kinds: ["cost"] },
];
const OFF = { top: "var(--surface-2)", left: "var(--iso-ghost)", right: "var(--iso-ghost)" };

const TOOLBAR: Record<SegKind, string> = {
  problem: `πίνακας προθεμάτων: a[${CHANGE.cell}] = ${CHANGE.value}`,
  build: "build(): άθροισμα",
  whole: `sum(${WHOLE[0]}, ${WHOLE[1]})`,
  query: `sum(${QUERY[0]}, ${QUERY[1]})`,
  update: `update(${CHANGE.cell}, ${CHANGE.value})`,
  min: `min(${MIN[0]}, ${MIN[1]})`,
  storage: "tree[ ]: η ρίζα στη θέση 1",
  uneven: "build() σε 6 κελιά",
  lazy: `add(${ADD.l}, ${ADD.r}, +${ADD.v})`,
  push: `sum(${PUSH[0]}, ${PUSH[1]}) μετά το add`,
  cost: `100 πράξεις, ως ${thousands(BIG.n)} κελιά`,
};

/** The question, what the run knows so far, and the array. */
export function SegPanel({ s, line, count }: { s: SegState; line: string; count: number }) {
  const prefix = prefixOf(line);
  const shape = shapeOf(s.n);
  const rows: [string, string, string][] = [];
  const op = s.op === "sum" ? "sum" : "min";
  if (s.range) {
    rows.push([
      s.add !== undefined ? "Πρόσθεση" : "Ερώτηση",
      s.add !== undefined
        ? `+${s.add} στα ${s.range[0]}…${s.range[1]}`
        : `${op}(${s.range[0]}, ${s.range[1]})`,
      "question",
    ]);
  }
  if (prefix === "pf") {
    rows.push(["Προθέματα που ξαναγράφτηκαν", `${s.fixed.length} από ${s.n}`, "fixed"]);
    rows.push(["P[ ]", s.prefix?.join(" ") ?? "–", "prefix"]);
  } else if (prefix === "bd" || prefix === "ar") {
    rows.push([
      prefix === "ar" ? "Θέσεις που γράφτηκαν" : "Κόμβοι που χτίστηκαν",
      `${s.stored.length} από ${Object.keys(shape.nodes).length}`,
      "built",
    ]);
  } else rows.push(["Κόμβοι που αγγίξαμε", String(count), "count"]);
  if (s.current && prefix !== "pf") {
    const nd = shape.nodes[s.current];
    rows.push(["Κόμβος", `[${nd.lo}…${nd.hi}], tree[${nd.index}]`, "node"]);
  }
  if (prefix === "qr" || prefix === "lq") {
    rows.push(["Ολόκληροι", s.pieces.map(fmt).join(" ") || "–", "pieces"]);
    rows.push(["Απάντηση", s.answer === undefined ? "–" : fmt(s.answer), "answer"]);
  }
  if (prefix === "lz" || prefix === "lq") {
    const marks = Object.entries(s.lazy).map(([id, v]) => `[${id.replace("-", "…")}] +${v}`);
    rows.push(["Σημάδια", marks.join(", ") || "–", "marks"]);
  }
  rows.push(["a[ ]", s.cells.join(" "), "cells"]);
  if (prefix !== "pf")
    rows.push([
      s.op === "sum" ? "Ρίζα (όλο το άθροισμα)" : "Ρίζα (το ελάχιστο)",
      s.values[shape.root] === undefined ? "–" : fmt(s.values[shape.root]),
      "root",
    ]);
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[12.5px]">
      {rows.map(([name, value, id]) => (
        <div key={id} className="contents">
          <dt className="text-text-2">{name}</dt>
          <dd className="font-mono font-semibold" data-testid={`seg-${id}`}>
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function CostTable() {
  const rows = [
    ["Άθροισμα l…r", "O(n)", "O(1)", "O(log n)"],
    ["Αλλαγή κελιού", "O(1)", "O(n)", "O(log n)"],
    ["+v σε εύρος", "O(n)", "O(n)", "O(log n)"],
    ["Ελάχιστο l…r", "O(n)", "–", "O(log n)"],
  ];
  return (
    <table className="w-full text-[12.5px]" data-testid="cost-table">
      <thead>
        <tr className="text-text-2 text-left">
          <th className="font-normal">πράξη</th>
          <th className="px-1.5 font-normal">πίνακας</th>
          <th className="px-1.5 font-normal">προθέματα</th>
          <th className="font-normal">segment tree</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, array, prefix, tree]) => (
          <tr key={name}>
            <th className="text-left font-semibold">{name}</th>
            <td className="text-text-2 px-1.5">{array}</td>
            <td className="text-text-2 px-1.5">{prefix}</td>
            <td>{tree}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Cells or nodes touched per operation, for growing arrays. */
function CostScene() {
  return (
    <BarRows
      testId="cost-scene"
      data={{ "data-prefix": BIG.prefix, "data-array": BIG.array, "data-tree": BIG.tree }}
      scale={BIG.prefix * 1.15}
      front={3}
      first={1}
      every={5}
      label={`Μέσος όρος ανά πράξη σε 100 ως ${thousands(BIG.n)} κελιά: προθέματα ${BIG.prefix}, απλός πίνακας ${BIG.array}, segment tree ${BIG.tree}.`}
      rows={[
        {
          caption: "ΠΡΟΘΕΜΑΤΑ",
          values: COSTS.map((c) => c.prefix),
          roleOf: () => "over",
          tip: `${BIG.prefix} κελιά`,
          tipId: "prefix-chip",
        },
        {
          caption: "ΠΙΝΑΚΑΣ",
          values: COSTS.map((c) => c.array),
          roleOf: () => "compare",
          tip: `${BIG.array} κελιά`,
          tipId: "array-chip",
        },
        {
          caption: "ΔΕΝΤΡΟ",
          values: COSTS.map((c) => c.tree),
          roleOf: () => "read",
          tip: `${BIG.tree} κόμβοι`,
          tipId: "tree-chip",
        },
      ]}
    />
  );
}

export function SegWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, SEG_STEPS.length);
  const def = SEG_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => segCtx(step.index), [step.index]);
  const view = def.view(ctx);
  const run = useMicroRun(ctx.micro.length, speed, `${step.index}`, 900);
  const micro = run.started ? ctx.micro[run.index] : undefined;
  const s = micro?.state ?? ctx.idle;
  const line = micro?.line ?? ctx.line;
  const prefix = prefixOf(line);
  const message = micro?.message ?? ctx.note;
  const cost = def.kind === "cost";
  const count = (micro ?? ctx).counters?.touched ?? 0;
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
      label={`Διάγραμμα segment tree: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            {cost ? "Κόστος" : def.kind === "problem" ? "Το πρόβλημα" : "Segment tree"}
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
      {cost ? <CostScene /> : <SegScene state={s} show={SHOW[def.kind]} />}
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
        nextTitle={SEG_STEPS[step.index + 1]?.title}
        finish={{
          label: "Συνέχεια: Αναλυτική θεωρία",
          href: "/learn/segment-trees/theory/",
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
        footer={cost ? "n = πλήθος κελιών." : "Από την πραγματική εκτέλεση."}
      >
        <div className="grid gap-2 text-[13px]" data-testid="seg-panel">
          {cost ? <CostTable /> : <SegPanel s={s} line={line} count={count} />}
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
          items={SEG_STEPS.map((x) => ({ title: x.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}
