import { isValidElement, type ReactNode } from "react";
import { highlightCode } from "@/lib/code/highlight";
import type { CodeLang } from "@/lib/storage/schema";
import { CodeView } from "./CodeView";

const ALIASES: Record<string, CodeLang> = {
  java: "java",
  python: "python",
  py: "python",
  ts: "typescript",
  typescript: "typescript",
  js: "typescript",
  javascript: "typescript",
  pseudo: "pseudocode",
  pseudocode: "pseudocode",
};

/**
 * Fenced code blocks in MDX (```java … ```) are highlighted at build time.
 * Unknown languages render as plain preformatted text.
 */
export async function Pre({ children }: { children?: ReactNode }) {
  const child = isValidElement<{ className?: string; children?: ReactNode }>(children)
    ? children
    : null;
  const cls = child?.props.className ?? "";
  const raw = typeof child?.props.children === "string" ? child.props.children : "";
  const lang = ALIASES[cls.replace("language-", "")];
  if (!lang || !raw) {
    return (
      <pre className="not-prose border-border bg-code-bg text-text my-6 overflow-x-auto rounded-xl border p-4 font-mono text-[13px] leading-relaxed">
        {raw || children}
      </pre>
    );
  }
  const hl = await highlightCode(raw, lang);
  return <CodeView sample={{ [lang]: hl }} className="my-6" />;
}
