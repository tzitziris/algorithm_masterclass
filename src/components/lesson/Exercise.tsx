import type { ReactNode } from "react";

const LEVEL = { easy: "Εύκολη", medium: "Μέτρια", hard: "Δύσκολη" } as const;

/**
 * Open-ended exercise. Put the prompt as children and finish with a
 * <Solution> block (client toggle) so the answer stays hidden until requested.
 */
export function Exercise({
  title,
  level = "medium",
  children,
}: {
  title: string;
  level?: keyof typeof LEVEL;
  children: ReactNode;
}) {
  return (
    <div className="exercise my-6 overflow-hidden rounded-xl border border-border bg-surface px-4 pt-3.5 pb-3">
      <div className="mb-1 flex items-center gap-2 font-sans text-[12px] font-semibold tracking-wide text-muted uppercase">
        Άσκηση <span className="rounded bg-surface-2 px-1.5 py-px text-[11px] normal-case">{LEVEL[level]}</span>
      </div>
      <div className="mb-2 font-sans text-[15px] font-semibold text-text">{title}</div>
      <div className="[&>*+*]:mt-2.5">{children}</div>
    </div>
  );
}
