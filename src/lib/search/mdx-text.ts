import { slugify } from "@/lib/utils";

/**
 * Turn lesson MDX into plain searchable text, split by ## / ### headings.
 * Approximate by design: it only feeds the local search index.
 */
export interface MdxSection {
  heading: string;
  anchor: string;
  text: string;
}

/** Strip markdown inline formatting from a heading or line. */
export function stripInline(s: string): string {
  return s
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*_`~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function mdxToText(src: string): string {
  let s = src.replace(/```[\s\S]*?```/g, " ");
  s = s.replace(/^(import|export)\s.*$/gm, " ");
  // JSX tags: keep human-readable string attributes (title, question, term, options…).
  s = s.replace(/<\/?[A-Za-z][^<>]*?\/?>/g, (tag) => {
    const strings = [...tag.matchAll(/"([^"]{2,})"/g)].map((m) => m[1]);
    return ` ${strings.join(" ")} `;
  });
  s = s.replace(/^\s*\|?[-: |]+\|?\s*$/gm, " "); // table separator rows
  s = s.replace(/[|#>]/g, " ");
  s = s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  s = s.replace(/\{[^{}]*\}/g, " ");
  return stripInline(s);
}

export function splitSections(src: string): MdxSection[] {
  const out: MdxSection[] = [];
  let current: MdxSection = { heading: "", anchor: "", text: "" };
  let buf: string[] = [];
  const flush = () => {
    current.text = mdxToText(buf.join("\n"));
    if (current.text || current.heading) out.push(current);
  };
  let inFence = false;
  for (const line of src.split("\n")) {
    if (line.trimStart().startsWith("```")) inFence = !inFence;
    const m = !inFence && line.match(/^(##|###)\s+(.+)$/);
    if (m) {
      flush();
      const heading = stripInline(m[2]);
      current = { heading, anchor: slugify(heading), text: "" };
      buf = [];
    } else buf.push(line);
  }
  flush();
  return out;
}

/** Table of contents (## and ###) for the right rail. */
export function extractToc(src: string): { level: 2 | 3; text: string; id: string }[] {
  const toc: { level: 2 | 3; text: string; id: string }[] = [];
  let inFence = false;
  for (const line of src.split("\n")) {
    if (line.trimStart().startsWith("```")) inFence = !inFence;
    if (inFence) continue;
    const m = line.match(/^(##|###)\s+(.+)$/);
    if (m) {
      const text = stripInline(m[2]);
      toc.push({ level: m[1].length as 2 | 3, text, id: slugify(text) });
    }
  }
  return toc;
}
