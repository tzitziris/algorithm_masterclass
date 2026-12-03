export interface SearchDoc {
  /** Unique: lessonId or lessonId#anchor. */
  id: string;
  lessonId: string;
  lessonTitle: string;
  sectionTitle: string;
  /** Heading of the part of the lesson this doc covers ("" = lesson itself). */
  heading: string;
  anchor: string;
  /** Plain text (markup stripped). */
  text: string;
  keywords: string[];
}

export interface SearchHit {
  doc: SearchDoc;
  score: number;
  snippet: string;
}
