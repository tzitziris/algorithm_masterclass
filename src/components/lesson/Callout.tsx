import {
  AlertTriangle,
  BookOpen,
  Briefcase,
  Lightbulb,
  Link2,
  NotebookPen,
  Sparkles,
  XCircle,
} from "lucide-react";
import type { ReactNode } from "react";

const KINDS = {
  define: { label: "Ορισμός", color: "var(--c-define)", Icon: BookOpen },
  note: { label: "Σημείωση", color: "var(--c-note)", Icon: NotebookPen },
  tip: { label: "Συμβουλή", color: "var(--c-tip)", Icon: Lightbulb },
  warn: { label: "Προσοχή", color: "var(--c-warn)", Icon: AlertTriangle },
  mistake: { label: "Συνηθισμένο λάθος", color: "var(--c-mistake)", Icon: XCircle },
  example: { label: "Στην πράξη", color: "var(--c-example)", Icon: Sparkles },
  analogy: { label: "Αναλογία", color: "var(--c-analogy)", Icon: Link2 },
  interview: { label: "Interview", color: "var(--c-note)", Icon: Briefcase },
} as const;

export type CalloutKind = keyof typeof KINDS;

export function Callout({
  kind = "note",
  title,
  children,
}: {
  kind?: CalloutKind;
  title?: string;
  children: ReactNode;
}) {
  const k = KINDS[kind];
  return (
    <aside
      className="callout border-border bg-surface my-6 rounded-xl border px-4 py-3.5"
      style={{ borderLeft: `3px solid ${k.color}` }}
    >
      <div
        className="mb-1 flex items-center gap-1.5 font-sans text-[13px] font-semibold"
        style={{ color: k.color }}
      >
        <k.Icon size={15} aria-hidden />
        <span>{k.label}</span>
        {title && <span className="text-text">· {title}</span>}
      </div>
      <div className="callout-body text-[0.97em] [&>*+*]:mt-2.5">{children}</div>
    </aside>
  );
}

/** Shorthand for the first, explained appearance of a technical term. */
export function Define({ term, children }: { term: string; children: ReactNode }) {
  return (
    <Callout kind="define" title={term}>
      {children}
    </Callout>
  );
}
