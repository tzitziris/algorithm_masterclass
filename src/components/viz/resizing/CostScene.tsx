"use client";

import { BarRows } from "@/components/viz/iso/BarRows";
import { movesPerPut, total } from "@/lib/algorithms/resizing/resize";

/** CostScene: keys moved by each insertion, growing by 4 buckets (behind) and by doubling (in front). */
export function CostScene({ puts, testId = "cost-scene" }: { puts: number; testId?: string }) {
  const plus4 = movesPerPut(puts, "plus4");
  const double = movesPerPut(puts, "double");
  const max = (xs: number[]) => Math.max(...xs);
  return (
    <BarRows
      testId={testId}
      data={{ "data-double": total(double), "data-plus4": total(plus4) }}
      scale={Math.max(1, max(plus4), max(double)) * 1.5}
      front={5.2}
      first={1}
      label={`${puts} εισαγωγές. Με διπλασιασμό ${total(double)} μεταφορές, με +4 κάδους ${total(plus4)}.`}
      rows={[
        {
          caption: "+4 ΚΑΔΟΙ",
          values: plus4,
          roleOf: () => "over",
          tip: max(plus4) ? `${total(plus4)} μεταφορές συνολικά` : undefined,
          tipId: "plus4-chip",
        },
        {
          caption: "ΕΠΙ 2",
          values: double,
          roleOf: () => "read",
          tip: max(double) ? `${total(double)} μεταφορές συνολικά` : undefined,
          tipId: "double-chip",
        },
      ]}
    />
  );
}
