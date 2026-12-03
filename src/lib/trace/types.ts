/**
 * Execution traces: algorithms are implemented as pure, deterministic functions
 * that *record* what they do, step by step. The UI only replays the recording.
 * The same input always produces the same trace, so traces are unit-testable.
 */
export type VarValue = string | number | boolean | null | readonly (string | number)[];

export interface TraceStep<S> {
  /** Snapshot of the data structure after this step (must be immutable/copied). */
  state: S;
  /** Code marker label active at this step (see lib/code/markers.ts). */
  line?: string;
  /** What happens in this step (Greek, may contain **bold** and `code`). */
  message: string;
  /** Why the algorithm does this (optional, Greek). */
  why?: string;
  /** Current variable values, shown in the variables panel. */
  vars?: Record<string, VarValue>;
  /** Running operation counters (comparisons, swaps, …). Cumulative. */
  counters?: Record<string, number>;
}

export type Trace<S> = TraceStep<S>[];

/** Helper to build traces without repeating counters and vars on every push. */
export class TraceRecorder<S> {
  readonly steps: TraceStep<S>[] = [];
  readonly counters: Record<string, number>;

  constructor(counterNames: string[] = []) {
    this.counters = Object.fromEntries(counterNames.map((n) => [n, 0]));
  }

  count(name: string, by = 1) {
    this.counters[name] = (this.counters[name] ?? 0) + by;
  }

  push(step: Omit<TraceStep<S>, "counters">) {
    this.steps.push({ ...step, counters: { ...this.counters } });
  }
}
