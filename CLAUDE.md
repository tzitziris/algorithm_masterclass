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

## VISUAL-FIRST (non-negotiable, since 2026-12-03)
The app is an interactive algorithm simulator, not an e-book. **Diagram first, explanation second.**
- Every lesson opens on the **visual workspace** (`/learn/<id>/`): big stage + step panel + synced code +
  live state + horizontal timeline, all visible on a 1440×900 laptop without page scroll.
- Diagram quality is a completion criterion. Study every diagram/animation of the reference chapter and build an
  original one of at least equal clarity (isometric/2.5D blocks, memory cells, nodes, animated pointers, labels with
  leaders, smooth transitions). Never downgrade to plain coloured boxes or tiny bar charts to save time/tokens.
- Numbers in text, cubes/nodes on the stage, counters and code must come from the same pure functions/traces.
  If a theoretical function (log₂n, n²) is shown, label it separately from real operation counts.
- Long theory, interview, Java/Spring material, labs and quizzes live in the other tabs (Θεωρία, Εργαστήριο,
  Εξάσκηση, Σημειώσεις). Nothing is deleted when moving content between tabs.

## Strict chapter workflow (most important rule)
For each lesson, in curriculum order, one at a time:
1. Read ONLY that lesson of the reference site in a real browser (Playwright MCP). Never read ahead.
2. Explore every step (`#/<id>/1…N`): read the right panel, screenshot each step.
3. Study each diagram: geometry, labels, connections, what changes between steps, focus/dim behaviour.
4. Understand each animation/state change.
5. Write down the learning goals (COVERAGE.md entry).
6. Build original diagrams of equal or better quality (`src/components/viz/<topic>/`, reuse `viz/iso/*`).
7. Build the timeline story (`src/content/visual/<id>.ts`: steps with default input, focus, Greek texts computed from ctx).
8. Add synced explanations and code (`src/content/code/<id>.ts`, prefixed markers per function).
9. Add the deep theory/playground/practice MDX (`src/content/lessons/<id>/{theory,playground,practice}.mdx`).
10. Functional + visual tests: unit (trace ↔ diagram counts, every trace line exists in all languages, text has no
    NaN/undefined for every allowed input), e2e (timeline, sync, input change), browser screenshots 1440×900 +
    mobile, light + dark, console clean. Automated tests passing is NOT enough: compare screenshots with the reference.
11. Checkpoint: update PROGRESS.md, PLAN.md, HANDOFF.md, COVERAGE.md, QUALITY-AUDIT.md. **The user makes the git
    commits** — do not commit; tell them it is ready and suggest a message.
12. Only then start the next lesson.

## Independence rules
- Never show the reference site's name, URL, branding, or "inspired by" text in the app. No links back, no iframes, no assets from it.
- Write original explanations, examples, diagrams and implementations.

## Architecture (where things go)
- `src/curriculum/curriculum.ts` — typed sections/lessons; stable ids; flip `status: "ready"` when a lesson ships.
  `LESSON_TABS` + `lessonHref(id, anchor)` (anchors: `step-N`, `notes`, `<tab>`, `<tab>/<slug>`).
- Routes: `app/learn/[lesson]/layout.tsx` (header + study-mode tabs), `page.tsx` (visual workspace),
  `[tab]/page.tsx` (theory | playground | practice | notes).
- `src/content/visual/<id>.ts` — the visual story (steps, default n/input, focus, texts as functions of ctx);
  `src/content/visual/<Name>Visual.tsx` server entry (highlights code) → `registry.tsx` (VISUALS) and `search.ts`.
- `src/components/workspace/` — reusable layout: `LessonWorkspace`, `VisualizationStage`, `LessonTimeline`,
  `StepExplanationPanel`, `LiveStatePanel`, `useLessonStep` (single source of truth: store + `#step-N`).
- `src/components/viz/iso/` + `src/lib/iso/iso.ts` — isometric primitives: projection, `IsoBlock`, `IsoSocket`,
  `IsoDefs` (hatch/glow), `StageLabel` (HTML chip with leader), `fitCamera`/`toScreen`.
- `src/content/lessons/<id>/{theory,playground,practice}.mdx` — deep content (Greek). `theory.mdx` exports `meta`.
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

## Workspace keys
←/→ lesson step · Space run/pause the focused algorithm · +/− double/halve n · F fullscreen · \\ toggle sidebar.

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
- Don't run `git commit` — the user commits.
- Don't put long text before the diagram, and don't create per-lesson layouts: use `LessonWorkspace`.
