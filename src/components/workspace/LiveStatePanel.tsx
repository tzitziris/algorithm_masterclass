import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** LiveStatePanel: a titled card for counters, variables and intermediate results. */
export function LiveStatePanel({
  title,
  children,
  footer,
  className,
}: {
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn("border-border bg-surface rounded-2xl border p-4", className)}
      aria-label={title}
      data-testid="live-state"
    >
      <h3 className="text-text mb-2.5 text-[15px] font-semibold">{title}</h3>
      {children}
      {footer && <div className="text-muted mt-2.5 text-[12px] leading-snug">{footer}</div>}
    </section>
  );
}

/** One labelled metric chip (e.g. "Συγκρίσεις 12"). */
export function Metric({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: ReactNode;
  tone?: "default" | "accent";
}) {
  return (
    <div
      className={cn(
        "rounded-lg border px-2.5 py-1.5",
        tone === "accent" ? "border-accent/40 bg-accent-soft" : "border-border bg-surface-2",
      )}
    >
      <div className="text-muted text-[11px]">{label}</div>
      <div
        className={cn(
          "tabular font-mono text-[16px] font-semibold",
          tone === "accent" ? "text-accent-text" : "text-text",
        )}
      >
        {value}
      </div>
    </div>
  );
}
