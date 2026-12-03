<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# AGENTS.md — Algorithm Masterclass (instructions for Codex and other agents)

The full, authoritative project rules are in **`CLAUDE.md`** — read it completely; they apply to every agent.
Then read **`HANDOFF.md`** (current state + next action), **`PLAN.md`** (checklist) and **`COVERAGE.md`**.

Key points, repeated so they are never missed:

- **Visual-first**: every lesson opens on the visual workspace (large stage + step panel + synced code + live state +
  bottom timeline, fitting a 1440×900 screen). Diagram quality is a completion criterion: match or exceed the
  reference chapter's diagrams with original isometric/2.5D SVG work (`src/components/viz/iso`). Theory, labs and
  practice live in the other tabs.
- **One chapter at a time** (12-step cycle in CLAUDE.md): read only the current chapter → explore every step and
  diagram → goals → original diagrams → timeline story → synced code/text → deep MDX tabs → unit/e2e + screenshot
  QA (desktop/mobile, light/dark, console) → update PROGRESS/PLAN/HANDOFF/COVERAGE/QUALITY-AUDIT → next chapter.
- **Commits**: the user makes them. Do not run `git commit`; report readiness and suggest a message.
- **Independence**: never show the reference site's name/URL/branding or "inspired by" text; no links back; original content.
- **Static export**: keep `output: "export"`; keep `cacheComponents` and `partialPrefetching` disabled.
- **Offline**: no CDNs, no external fonts/APIs; fonts come from `@fontsource-variable/*`.
- **Language**: Greek prose, established English technical terms; Java is the default code language.
- **Read-only**: never modify `/Users/sophianostzitzires/system_designs/_build`.
- **Validation**: `npm run validate` (typecheck, lint, unit, build) and `npm run e2e` at every checkpoint.
