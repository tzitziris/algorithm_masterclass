# CLAUDE.md — Algorithm Masterclass

Permanent project instructions for Claude Code. (Codex: see AGENTS.md — same rules.)

## What this is
A personal, offline, Greek-language interactive study app for Algorithms & Data Structures.
Next.js 16 (App Router, **static export**) + React 19 + TypeScript strict + Tailwind v4 + MDX.
The only educational deliverable is the app itself — no PDFs, cheat-sheet files or markdown "books".

## Read first
1. `HANDOFF.md` — where we are and what to do next.
2. `PLAN.md` — chapter checklist. `COVERAGE.md` — per-lesson coverage notes.
3. Next.js 16 differs from older versions: read `node_modules/next/dist/docs/` before using an API.
   Static export requires `cacheComponents`/`partialPrefetching` to stay **off**.

## Strict chapter workflow (most important rule)
For each lesson, in curriculum order, one at a time:
1. Explore ONLY that chapter of the reference site in a real browser (Playwright MCP). Never read ahead.
2. Analyse: goals, misconceptions, needed visualizations, links to previous lessons.
3. Implement immediately: MDX content + pure algorithm/trace code + visualizations + code samples + exercises + tests.
4. QA: open in browser, click everything, edge cases, screenshots desktop/mobile, light/dark, console errors.
5. Checkpoint: update PROGRESS.md, PLAN.md, HANDOFF.md, COVERAGE.md, QUALITY-AUDIT.md; commit.
6. Only then start the next chapter.

## Independence rules
- Never show the reference site's name, URL, branding, or "inspired by" text in the app. No links back, no iframes, no assets from it.
- Write original explanations, examples, diagrams and implementations.

## Architecture (where things go)
- `src/curriculum/curriculum.ts` — typed sections/lessons; stable ids; flip `status: "ready"` when a lesson ships.
- `src/content/lessons/<id>.mdx` — lesson content (Greek). Optional `export const meta: LessonExtra`.
- `src/content/code/<id>.ts` — multi-language `CodeSample`s (Java default + Python + TypeScript + pseudocode).
  End a line with `//@label` or `#@label` to sync it with trace steps (`step.line = "label"`).
- `src/lib/algorithms/<topic>/` — pure algorithms + `trace*` generators (deterministic, no React).
- `src/lib/trace/` — `TraceStep`/`TraceRecorder`, pure playback reducer.
- `src/components/viz/` — generic `VizPlayer`, `PlaybackControls`, `InputBar`, `ArrayView`, `Legend`, `VarsPanel`;
  topic folders hold lesson visualizations. Server wrapper highlights code (Shiki, build time) → client component.
- `src/components/lesson/` — MDX building blocks: `Walkthrough/Step`, `Callout/Define`, `Quiz`, `Exercise/Solution`,
  `Complexity`, `CodeTabs`, `Notes`, `Toc`.
- `src/lib/storage/` — versioned localStorage state (progress, notes, bookmarks, prefs), export/import.
- `src/lib/search/` — build-time index (`/search-index.json` route) + Greek-normalized client search.
- Tests: `tests/unit/*.test.ts` (Vitest), `tests/e2e/*.spec.ts` (Playwright against `out/`).

## Content conventions
- Natural Greek prose; keep established English terms (Big O, Hash Table, Binary Search, …); explain each key term on first use (`<Define>`).
- Every algorithm: theory, step-by-step trace viz with code sync, complexity with the *why*, engineering perspective (Java Collections / Spring Boot where relevant), mistakes, interview angle, practice with hidden solutions.
- MDX gotchas: escape `<` in prose as `&lt;`; never use raw `{`/`}` in prose; block content inside JSX needs blank lines.
- Visual roles/colours: use `VizRole` + `Legend`; never colour-only (marks ▶ ? ⇄ ✓ • ↑ exist).

## Commands
- `npm run dev -- -p 3100` · `npm run typecheck` · `npm run lint` · `npm test` · `npm run build` · `npm run e2e`
- Offline use: `npm run build && npm run serve` → http://localhost:4173
- Run targeted tests per chapter; full validation (`npm run validate` + `npm run e2e`) at checkpoints.

## Don'ts
- Don't modify `/Users/sophianostzitzires/system_designs/_build` (read-only reference).
- Don't add placeholder lessons (a unit test fails if a ready lesson's MDX is missing/short).
- Don't hardcode animations that don't come from a real trace.
- Don't claim something is done unless implemented and tested.
