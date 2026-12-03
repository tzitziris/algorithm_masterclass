import type { MDXComponents } from "mdx/types";
import type { ReactNode } from "react";
import { Callout, Define } from "@/components/lesson/Callout";
import { CodeTabs } from "@/components/lesson/CodeTabs";
import { Complexity } from "@/components/lesson/Complexity";
import { Exercise } from "@/components/lesson/Exercise";
import { Quiz, Solution } from "@/components/lesson/Practice";
import { Pre } from "@/components/lesson/Pre";
import { Step, Walkthrough } from "@/components/lesson/Walkthrough";
import { slugify, textOf } from "@/lib/utils";

function heading(Tag: "h2" | "h3") {
  return function Heading({ children }: { children?: ReactNode }) {
    const id = slugify(textOf(children));
    return (
      <Tag id={id} className="group scroll-mt-20">
        {children}
        <a
          href={`#${id}`}
          className="ml-2 opacity-0 transition-opacity group-hover:opacity-50 hover:!opacity-100"
          aria-label="Σύνδεσμος σε αυτή την ενότητα"
        >
          #
        </a>
      </Tag>
    );
  };
}

function Table({ children }: { children?: ReactNode }) {
  return (
    <div className="table-wrap">
      <table>{children}</table>
    </div>
  );
}

/** Components available in every lesson MDX without importing. */
const components: MDXComponents = {
  h2: heading("h2"),
  h3: heading("h3"),
  pre: Pre,
  table: Table,
  Callout,
  Define,
  CodeTabs,
  Complexity,
  Exercise,
  Quiz,
  Solution,
  Step,
  Walkthrough,
};

export function useMDXComponents(): MDXComponents {
  return components;
}
