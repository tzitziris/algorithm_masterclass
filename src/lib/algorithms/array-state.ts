import type { VizRole } from "@/lib/trace/roles";

/** Snapshot used by array-based visualisations (ArrayView). Plain data: easy to test and replay. */
export interface ArrayState {
  values: number[];
  /** index -> visual role for this step. */
  roles: Record<number, VizRole>;
  /** Named pointers drawn under cells (e.g. i, j, lo, mid, hi). */
  pointers: { name: string; index: number }[];
  /** Optional active range [lo, hi]; cells outside are dimmed. */
  range?: [number, number];
  /** Optional result banner. */
  result?: string;
}

export function snap(
  values: readonly number[],
  roles: Record<number, VizRole> = {},
  pointers: { name: string; index: number }[] = [],
  extra: Partial<Pick<ArrayState, "range" | "result">> = {},
): ArrayState {
  return {
    values: [...values],
    roles: { ...roles },
    pointers: pointers.map((p) => ({ ...p })),
    ...extra,
  };
}
