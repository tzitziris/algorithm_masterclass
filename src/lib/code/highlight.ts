import "server-only";
import { createHighlighter, type Highlighter, type LanguageRegistration } from "shiki";
import { CODE_LANGS, type CodeLang } from "@/lib/storage/schema";
import { parseMarkers } from "./markers";
import type { CodeSample, HighlightedCode, HighlightedSample } from "./types";

/**
 * Build-time syntax highlighting. Runs only on the server (during `next build`
 * for the static export), so no highlighter code ships to the browser.
 */

/** Minimal TextMate grammar so pseudocode keywords stand out. */
const pseudocode: LanguageRegistration = {
  name: "pseudocode",
  scopeName: "source.pseudocode",
  repository: {},
  patterns: [
    { match: "(//|#).*$", name: "comment.line" },
    {
      match:
        "\\b(function|procedure|algorithm|if|then|else|elif|for|each|in|to|downto|step|while|do|repeat|until|return|end|and|or|not|break|continue|let|new)\\b",
      name: "keyword.control",
    },
    { match: "\\b(true|false|null|nil|∞)\\b", name: "constant.language" },
    { match: "\\b\\d+(\\.\\d+)?\\b", name: "constant.numeric" },
    { match: '"[^"]*"', name: "string.quoted.double" },
    { match: "\\b([A-Za-z_][\\w]*)(?=\\()", name: "entity.name.function" },
    { match: "←|<-|:=|≤|≥|≠", name: "keyword.operator" },
  ],
};

const SHIKI_LANG: Record<CodeLang, string> = {
  java: "java",
  python: "python",
  typescript: "typescript",
  pseudocode: "pseudocode",
};

let highlighter: Promise<Highlighter> | null = null;

function getHighlighter() {
  highlighter ??= createHighlighter({
    themes: ["github-light", "github-dark-dimmed"],
    langs: ["java", "python", "typescript", pseudocode],
  });
  return highlighter;
}

export async function highlightCode(source: string, lang: CodeLang): Promise<HighlightedCode> {
  const { code, labels } = parseMarkers(source);
  const hl = await getHighlighter();
  const html = hl.codeToHtml(code, {
    lang: SHIKI_LANG[lang],
    themes: { light: "github-light", dark: "github-dark-dimmed" },
    defaultColor: false,
    transformers: [
      {
        line(node, line) {
          node.properties["data-line"] = line;
        },
      },
    ],
  });
  return { lang, html, raw: code, labels };
}

export async function highlightSample(sample: CodeSample): Promise<HighlightedSample> {
  const out: HighlightedSample = {};
  for (const lang of CODE_LANGS) {
    const src = sample[lang];
    if (src) out[lang] = await highlightCode(src, lang);
  }
  return out;
}
