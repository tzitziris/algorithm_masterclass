/** Optional `export const meta` of a lesson MDX file, shown in the lesson header and right rail. */
export interface LessonExtra {
  /** What the reader will be able to do after the lesson. */
  goals?: string[];
  /** Lesson ids to know first. */
  prerequisites?: string[];
  /** Key concepts (short, technical terms). */
  concepts?: string[];
  /** Quick complexity reference: label → value. */
  complexity?: { label: string; value: string }[];
  /** Estimated study time in minutes. */
  minutes?: number;
}
