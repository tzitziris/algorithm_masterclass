import { normalize } from "@/lib/utils";
import type { SearchDoc, SearchHit } from "./types";

/**
 * Local, offline search. Greek accents/final sigma are normalised so
 * "πολυπλοκοτητα" finds "Πολυπλοκότητα". Every query term must match
 * (prefix match on words); fields are weighted title > keywords > heading > body.
 */
interface Prepared {
  doc: SearchDoc;
  title: string;
  keywords: string;
  heading: string;
  text: string;
}

export function prepare(docs: SearchDoc[]): Prepared[] {
  return docs.map((doc) => ({
    doc,
    title: normalize(doc.lessonTitle),
    keywords: normalize(doc.keywords.join(" ")),
    heading: normalize(doc.heading),
    text: normalize(doc.text),
  }));
}

function wordPrefix(hay: string, term: string): boolean {
  const i = hay.indexOf(term);
  if (i < 0) return false;
  // Longer terms may match anywhere (e.g. "sort" in "quicksort"); very short ones must start a word.
  return term.length >= 3 || i === 0 || hay.includes(" " + term);
}

function snippetOf(text: string, normText: string, term: string): string {
  const i = normText.indexOf(term);
  if (i < 0) return text.slice(0, 140) + (text.length > 140 ? "…" : "");
  const start = Math.max(0, i - 50);
  const end = Math.min(text.length, i + 110);
  return (start > 0 ? "…" : "") + text.slice(start, end).trim() + (end < text.length ? "…" : "");
}

export function search(prepared: Prepared[], query: string, limit = 20): SearchHit[] {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [];
  const hits: SearchHit[] = [];
  for (const p of prepared) {
    let score = 0;
    let all = true;
    for (const t of terms) {
      let s = 0;
      if (wordPrefix(p.title, t)) s += p.doc.heading === "" ? 12 : 4;
      if (wordPrefix(p.keywords, t)) s += p.doc.heading === "" ? 8 : 2;
      if (wordPrefix(p.heading, t)) s += 6;
      if (p.text.includes(t)) s += 1 + Math.min(3, p.text.split(t).length - 1) * 0.5;
      if (s === 0) {
        all = false;
        break;
      }
      score += s;
    }
    if (all) hits.push({ doc: p.doc, score, snippet: snippetOf(p.doc.text, p.text, terms[0]) });
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, limit);
}
