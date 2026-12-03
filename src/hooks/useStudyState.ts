"use client";

import { useSyncExternalStore } from "react";
import { getServerState, getState, subscribe } from "@/lib/storage/store";
import type { StudyState } from "@/lib/storage/schema";

/**
 * Read the persisted study state. During server rendering and the first
 * hydration pass this returns the default state; React then re-renders
 * with the real localStorage value (no hydration mismatch).
 */
export function useStudyState(): StudyState {
  return useSyncExternalStore(subscribe, getState, getServerState);
}

/** True after hydration — use to avoid rendering client-only values too early. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

function noopSubscribe() {
  return () => {};
}
