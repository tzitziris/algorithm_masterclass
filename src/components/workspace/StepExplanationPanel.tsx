"use client";

import { ArrowLeft, ArrowRight, Eye, HelpCircle, Lightbulb, ScanSearch } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { RichText } from "@/components/ui/RichText";
import { cn } from "@/lib/utils";

export interface StepView {
  title: string;
  /** Short category tag, e.g. "ΕΝΝΟΙΑ", "ΑΝΑΠΤΥΞΗ" */
  badge: string;
  /** One or two short paragraphs (inline **bold**, `code`, *italic*). */
  body: string[];
  /** What changes in the diagram. */
  what?: string;
  /** Why it happens. */
  why?: string;
  /** What to look for. */
  observe?: string;
  callout?: { title: string; text: string };
}

interface Props {
  view: StepView;
  index: number;
  total: number;
  onPrev(): void;
  onNext(): void;
  /** Title of the next step, for the button label. */
  nextTitle?: string;
  /** Where "next" goes after the last step. */
  finish?: { label: string; href: string };
  /** Extra content under the text (e.g. an interactive control). */
  children?: ReactNode;
}

type Aspect = "what" | "why" | "observe";
const ASPECTS: { id: Aspect; label: string; icon: ReactNode }[] = [
  { id: "what", label: "Τι βλέπεις", icon: <Eye size={13} /> },
  { id: "why", label: "Γιατί", icon: <HelpCircle size={13} /> },
  { id: "observe", label: "Παρατήρησε", icon: <ScanSearch size={13} /> },
];

/** "What / why / what to notice" as a compact segmented switch (one visible at a time). */
function Aspects({ view }: { view: StepView }) {
  const [sel, setSel] = useState<Aspect>("what");
  const avail = ASPECTS.filter((a) => view[a.id]);
  if (avail.length === 0) return null;
  const cur = avail.find((a) => a.id === sel) ?? avail[0];
  return (
    <div
      className="border-border bg-surface-2/60 mt-3 rounded-xl border p-2.5"
      data-testid="aspects"
    >
      <div
        role="tablist"
        aria-label="Επεξήγηση του βήματος"
        className="bg-surface-3/60 flex gap-0.5 rounded-lg p-0.5"
      >
        {avail.map((a) => (
          <button
            key={a.id}
            role="tab"
            aria-selected={a.id === cur.id}
            onClick={() => setSel(a.id)}
            className={cn(
              "flex flex-1 items-center justify-center gap-1 rounded-md px-1.5 py-1 text-[12px] font-medium transition-colors",
              a.id === cur.id ? "bg-surface text-text shadow-sm" : "text-muted hover:text-text",
            )}
          >
            {a.icon}
            {a.label}
          </button>
        ))}
      </div>
      <p
        role="tabpanel"
        className="text-text-2 mt-2 px-0.5 text-[13.5px] leading-relaxed"
        data-testid={`aspect-${cur.id}`}
      >
        <RichText text={view[cur.id]!} />
      </p>
    </div>
  );
}

/** StepExplanationPanel: what the current step shows, why, and what to notice. */
export function StepExplanationPanel({
  view,
  index,
  total,
  onPrev,
  onNext,
  nextTitle,
  finish,
  children,
}: Props) {
  const last = index >= total - 1;
  return (
    <section
      className="border-border bg-surface rounded-2xl border p-4"
      aria-live="polite"
      data-testid="step-panel"
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className="tabular text-muted text-[11.5px] font-semibold tracking-[0.08em] uppercase"
          data-testid="step-of"
        >
          Βήμα {index + 1} / {total}
        </span>
        <span className="bg-accent-soft text-accent-text rounded-md px-2 py-0.5 text-[10.5px] font-bold tracking-[0.08em] uppercase">
          {view.badge}
        </span>
      </div>
      {/* key: re-mount so the text fades in on every step change */}
      <div key={index} className="fade-up">
        <h2
          className="text-text mt-1.5 text-[1.3rem] leading-tight font-bold tracking-tight"
          data-testid="step-title"
        >
          {view.title}
        </h2>
        <div className="text-text-2 mt-2 grid gap-2 text-[14px] leading-relaxed">
          {view.body.map((p, i) => (
            <p key={i}>
              <RichText text={p} />
            </p>
          ))}
        </div>
        <Aspects view={view} />
        {view.callout && (
          <div className="bg-accent-soft/60 mt-3 flex gap-2.5 rounded-xl border border-[color-mix(in_srgb,var(--accent)_25%,transparent)] p-3">
            <Lightbulb size={16} className="text-accent-text mt-0.5 shrink-0" aria-hidden />
            <div>
              <div className="text-accent-text text-[11px] font-bold tracking-[0.08em] uppercase">
                {view.callout.title}
              </div>
              <p className="text-text-2 text-[13.5px] leading-relaxed">
                <RichText text={view.callout.text} />
              </p>
            </div>
          </div>
        )}
        {children}
      </div>
      <div className="mt-4 flex items-center gap-2">
        <Button variant="secondary" onClick={onPrev} disabled={index === 0} data-testid="step-prev">
          <ArrowLeft size={15} /> Πίσω
        </Button>
        {!last ? (
          <Button
            variant="primary"
            className="min-w-0 flex-1 justify-between"
            onClick={onNext}
            data-testid="step-next"
          >
            <span className="truncate">Επόμενο{nextTitle ? `: ${nextTitle}` : ""}</span>
            <ArrowRight size={15} className="shrink-0" />
          </Button>
        ) : finish ? (
          <Link
            href={finish.href}
            className={cn(
              "bg-accent inline-flex h-9 min-w-0 flex-1 items-center justify-between gap-2 rounded-lg px-3.5 text-[14px] font-medium text-white hover:brightness-110 dark:text-[#0f1114]",
            )}
            data-testid="step-finish"
          >
            <span className="truncate">{finish.label}</span>
            <ArrowRight size={15} className="shrink-0" />
          </Link>
        ) : null}
      </div>
    </section>
  );
}
