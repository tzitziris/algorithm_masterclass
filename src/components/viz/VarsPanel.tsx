import type { VarValue } from "@/lib/trace/types";

export const COUNTER_LABEL: Record<string, string> = {
  comparisons: "Συγκρίσεις",
  swaps: "Ανταλλαγές",
  ops: "Πράξεις",
  reads: "Αναγνώσεις",
  writes: "Εγγραφές",
  hops: "Άλματα",
  calls: "Κλήσεις",
  steps: "Βήματα",
};

function fmt(v: VarValue): string {
  if (v === null) return "null";
  if (Array.isArray(v)) return `[${v.join(", ")}]`;
  if (typeof v === "boolean") return v ? "true" : "false";
  return String(v);
}

export function VarsPanel({
  vars,
  counters,
}: {
  vars?: Record<string, VarValue>;
  counters?: Record<string, number>;
}) {
  const varEntries = Object.entries(vars ?? {});
  const counterEntries = Object.entries(counters ?? {});
  if (varEntries.length === 0 && counterEntries.length === 0) return null;
  return (
    <div className="grid gap-3 text-[13px]">
      {varEntries.length > 0 && (
        <div>
          <div className="text-muted mb-1.5 text-[11px] font-semibold tracking-wide uppercase">
            Μεταβλητές
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 font-mono" data-testid="vars">
            {varEntries.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-muted">{k}</dt>
                <dd className="tabular text-text truncate">{fmt(v)}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
      {counterEntries.length > 0 && (
        <div>
          <div className="text-muted mb-1.5 text-[11px] font-semibold tracking-wide uppercase">
            Μετρητές
          </div>
          <dl className="flex flex-wrap gap-2" data-testid="counters">
            {counterEntries.map(([k, v]) => (
              <div key={k} className="border-border bg-surface-2 rounded-md border px-2 py-1">
                <dt className="text-muted text-[11px]">{COUNTER_LABEL[k] ?? k}</dt>
                <dd className="tabular text-text font-mono text-[15px] font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}
