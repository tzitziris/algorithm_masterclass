"use client";

import type { CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { BarRows } from "@/components/viz/iso/BarRows";

export interface RateRow {
  caption: string;
  /** shares between 0 and 1, one per position */
  rates: number[];
  tip?: string;
  /** position to stand out */
  mark?: number;
  role?: CubeRole;
}

/** RateScene: false positive rates as columns, counted on absent keys. */
export function RateScene({
  rows,
  label,
  front = 4.6,
  testId = "rate-scene",
}: {
  rows: RateRow[];
  label: string;
  front?: number;
  testId?: string;
}) {
  const max = Math.max(...rows.flatMap((r) => r.rates));
  return (
    <BarRows
      testId={testId}
      data={{ "data-max": max.toFixed(3) }}
      scale={max * 1.25}
      front={front}
      first={1}
      label={label}
      rows={rows.map((r) => ({
        caption: r.caption,
        values: r.rates,
        roleOf: (k) => (k === r.mark ? "found" : (r.role ?? "read")),
        tip: r.tip,
        tipId: `tip-${r.caption}`,
      }))}
    />
  );
}
