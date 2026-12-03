import type { ReactNode } from "react";

interface ComplexityProps {
  best?: string;
  average?: string;
  worst?: string;
  space?: string;
  /** Auxiliary (extra) space, when it differs from total space. */
  aux?: string;
  amortized?: string;
  children?: ReactNode;
}

const ROWS: { key: keyof Omit<ComplexityProps, "children">; label: string }[] = [
  { key: "best", label: "Best case" },
  { key: "average", label: "Average case" },
  { key: "worst", label: "Worst case" },
  { key: "amortized", label: "Amortized" },
  { key: "space", label: "Space" },
  { key: "aux", label: "Auxiliary space" },
];

/** Compact complexity summary. The *why* always follows in prose. */
export function Complexity(props: ComplexityProps) {
  const rows = ROWS.filter((r) => props[r.key]);
  return (
    <div
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-xl border"
      data-testid="complexity"
    >
      <dl className="grid grid-cols-2 sm:grid-cols-3">
        {rows.map((r) => (
          <div key={r.key} className="border-border border-r border-b px-4 py-3 last:border-r-0">
            <dt className="text-muted text-[11.5px] font-semibold tracking-wide uppercase">
              {r.label}
            </dt>
            <dd className="text-text mt-0.5 font-mono text-[16px] font-semibold">{props[r.key]}</dd>
          </div>
        ))}
      </dl>
      {props.children && (
        <div className="text-text-2 px-4 py-3 text-[13.5px] leading-relaxed">{props.children}</div>
      )}
    </div>
  );
}
