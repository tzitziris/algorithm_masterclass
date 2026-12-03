"use client";

import { createContext, useContext, type ReactNode } from "react";

const LessonIdContext = createContext<string>("");

export function LessonProvider({ lessonId, children }: { lessonId: string; children: ReactNode }) {
  return <LessonIdContext.Provider value={lessonId}>{children}</LessonIdContext.Provider>;
}

export function useLessonId(): string {
  return useContext(LessonIdContext);
}
