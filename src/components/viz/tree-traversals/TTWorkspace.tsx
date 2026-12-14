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
  CELLS,
  layoutOf,
  num,
  ORDERS,
  PEAKS,
  prefixOf,
  TT_STEPS,
  ttCtx,
  type TTKind,
} from "@/content/visual/tree-traversals";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import type { RowId, TTState } from "@/lib/algorithms/tree-traversals/walks";
import type { HighlightedSample } from "@/lib/code/types";
import { TTScene } from "./TTScene";

const LESSON = "tree-traversals";

/** steps that run on recursion: the panel lists the open calls */
const CALLS: TTKind[] = ["around", "pre", "in", "post", "all", "eval"];
const BOXES: TTKind[] = ["level", "stack"];
const LEGEND: { role: CubeRole; text: string; kinds: TTKind[] }[] = [
  { role: "write", text: "τώρα", kinds: [...CALLS, ...BOXES, "rebuild"] },
  { role: "moved", text: "περιμένει", kinds: ["around", "in", "post", "all", ...BOXES, "eval"] },
  { role: "moved", text: "το κομμάτι που ψάχνουμε", kinds: ["rebuild"] },
  { role: "read", text: "τελείωσε", kinds: ["around", "all"] },
  { role: "read", text: "γράφτηκε", kinds: ["pre", "in", "post", ...BOXES, "eval", "recap"] },
  { role: "read", text: "χτίστηκε", kinds: ["rebuild"] },
  { role: "over", text: "ουρά", kinds: ["memory"] },
  { role: "read", text: "στοίβα", kinds: ["memory"] },
];

const TOOLBAR: Record<TTKind, string> = {
  around: "τρία περάσματα από κάθε κόμβο",
  pre: "κόμβος, αριστερά, δεξιά",
  in: "αριστερά, κόμβος, δεξιά",
  post: "αριστερά, δεξιά, κόμβος",
  all: "ένας περίπατος, τρεις σειρές",
  level: "επίπεδο προς επίπεδο",
  stack: "pre-order χωρίς αναδρομή",
  memory: "γεμάτα δέντρα, ύψος 0 ως 7",
  eval: "υπολογισμός έκφρασης",
  rebuild: "από pre-order και in-order",
  recap: "ένας περίπατος, τρεις σειρές",
};

const NAMES: Record<RowId, string> = {
  pre: "Pre-order",
  in: "In-order",
  post: "Post-order",
  out: "Έξοδος",
  queue: "Ουρά",
  stack: "Στοίβα",
};

/** Every row of the stage as text, and the open calls. */
export function TTPanel({ s, calls }: { s: TTState; calls?: boolean }) {
  const show = (ids: string[]) => ids.map((id) => s.tree.nodes[id]?.value ?? id).join(" ") || "–";
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[12.5px]" data-testid="rows">
      {calls && (
        <>
          <dt className="text-text-2">Ανοιχτές κλήσεις</dt>
          <dd className="font-mono font-semibold" data-testid="calls">
            {show(s.path)}
          </dd>
        </>
      )}
      {s.rows.map((r) => (
        <div key={r.id} className="contents">
          <dt className="text-text-2">{NAMES[r.id]}</dt>
          <dd className="font-mono font-semibold">
            {show(r.items)}
            {r.id === "queue" && r.items.length > 0 && (
              <span className="text-text-2 font-sans font-normal"> (βγαίνει ο πρώτος)</span>
            )}
            {r.id === "stack" && r.items.length > 0 && (
              <span className="text-text-2 font-sans font-normal"> (βγαίνει ο τελευταίος)</span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function OrderTable() {
  const rows = [
    ["Pre-order", ORDERS.pre, "αντίγραφο, αποθήκευση"],
    ["In-order", ORDERS.in, "ταξινομημένη σειρά"],
    ["Post-order", ORDERS.post, "υπολογισμοί, διαγραφή"],
    ["Level-order", ORDERS.level, "επίπεδα, κοντινότερο"],
  ] as const;
  return (
    <table className="w-full text-[12.5px]" data-testid="order-table">
      <tbody>
        {rows.map(([name, order, use]) => (
          <tr key={name}>
            <th className="text-left font-semibold">{name}</th>
            <td className="font-mono">{order.join(" ")}</td>
            <td className="text-text-2">{use}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function PeakTable() {
  const rows = [PEAKS[3], PEAKS[7], BIG];
  return (
    <table className="w-full text-[12.5px]" data-testid="peak-table">
      <thead>
        <tr className="text-text-2 text-left">
          <th className="font-normal">κόμβοι</th>
          <th className="text-right font-normal">ουρά</th>
          <th className="text-right font-normal">στοίβα</th>
        </tr>
      </thead>
      <tbody className="font-mono">
        {rows.map((r) => (
          <tr key={r.nodes}>
            <td>{num(r.nodes)}</td>
            <td className="text-right font-semibold">{r.queue}</td>
            <td className="text-right font-semibold">{r.stack}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Most nodes waiting at once, for perfect trees of growing height. */
function PeakScene() {
  const queue = PEAKS.map((p) => p.queue);
  const stack = PEAKS.map((p) => p.stack);
  const most = (xs: number[]) => Math.max(...xs);
  return (
    <BarRows
      testId="peak-scene"
      data={{ "data-queue": most(queue), "data-stack": most(stack) }}
      scale={most(queue) * 1.15}
      front={4}
      every={1}
      label={`Κόμβοι που περιμένουν, για ύψος 0 ως 7: ως ${most(queue)} στην ουρά, ως ${most(stack)} στη στοίβα.`}
      rows={[
        {
          caption: "ΟΥΡΑ",
          values: queue,
          roleOf: () => "over",
          tip: `${most(queue)} κόμβοι`,
          tipId: "queue-chip",
        },
        {
          caption: "ΣΤΟΙΒΑ",
          values: stack,
          roleOf: () => "read",
          tip: `${most(stack)} κόμβοι`,
          tipId: "stack-chip",
        },
      ]}
    />
  );
}

export function TTWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, TT_STEPS.length);
  const def = TT_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => ttCtx(step.index), [step.index]);
  const view = def.view(ctx);
  const run = useMicroRun(ctx.micro.length, speed, `${step.index}`, 900);
  const micro = run.started ? ctx.micro[run.index] : undefined;
  const s = micro?.state ?? ctx.idle;
  const line = micro?.line ?? ctx.line;
  const prefix = prefixOf(line);
  const message = micro?.message ?? ctx.note;
  const memory = def.kind === "memory";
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
      label={`Διάγραμμα διάσχισης: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            {memory ? "Μνήμη" : "Διάσχιση"}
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
      {memory ? (
        <PeakScene />
      ) : (
        <TTScene
          state={s}
          layout={layoutOf(s)}
          cells={CELLS}
          shadow={def.kind === "in"}
          rebuild={def.kind === "rebuild"}
        />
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
        nextTitle={TT_STEPS[step.index + 1]?.title}
        finish={{ label: "Συνέχεια: Αναλυτική θεωρία", href: "/learn/tree-traversals/theory/" }}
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
        title={
          memory
            ? "Πόσοι περιμένουν το πολύ"
            : def.kind === "recap"
              ? "Οι τέσσερις σειρές"
              : "Πού βρισκόμαστε"
        }
        footer={memory ? "Μετρημένο σε πραγματικές εκτελέσεις." : "Από την πραγματική εκτέλεση."}
      >
        <div className="grid gap-2 text-[13px]" data-testid="tt-panel">
          {memory ? (
            <PeakTable />
          ) : def.kind === "recap" ? (
            <OrderTable />
          ) : (
            <TTPanel s={s} calls={CALLS.includes(def.kind)} />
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
          items={TT_STEPS.map((x) => ({ title: x.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}
