import type { CodeLang } from "@/lib/storage/schema";

/** Source for one example in up to four languages (Java is the default and required). */
export type CodeSample = { java: string } & Partial<Record<Exclude<CodeLang, "java">, string>>;

/** Server-highlighted code, serializable so it can be passed to client components. */
export interface HighlightedCode {
  lang: CodeLang;
  /** Shiki HTML; every line is `<span class="line" data-line="n">`. */
  html: string;
  /** Plain code without markers (for the copy button). */
  raw: string;
  /** Marker label -> 1-based line. */
  labels: Record<string, number>;
}

export type HighlightedSample = Partial<Record<CodeLang, HighlightedCode>>;
