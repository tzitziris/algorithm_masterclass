/** Stable identifiers: never rename an id once published — progress is keyed by it. */
export type LessonId = string;
export type SectionId = string;

export type LessonStatus = "ready" | "planned";

export interface LessonMeta {
  id: LessonId;
  /** Established English title (technical terminology kept in English). */
  title: string;
  /** One-line Greek description shown in navigation and search results. */
  summary: string;
  /** Extra search terms (Greek and English synonyms). */
  keywords?: string[];
  status: LessonStatus;
}

export interface SectionMeta {
  id: SectionId;
  title: string;
  /** Greek subtitle. */
  subtitle: string;
  lessons: LessonMeta[];
}

export interface LessonRef extends LessonMeta {
  section: SectionMeta;
  /** 0-based position in the whole curriculum. */
  index: number;
}
