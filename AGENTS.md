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

- **One chapter at a time**: explore only the current chapter of the reference site in a real browser → analyse →
  implement (MDX + pure trace algorithms + visualizations + 4-language code + exercises + tests) → QA in a browser
  (desktop/mobile, light/dark, console) → update PROGRESS/PLAN/HANDOFF/COVERAGE/QUALITY-AUDIT → commit → next chapter.
- **Independence**: never show the reference site's name/URL/branding or "inspired by" text; no links back; original content.
- **Static export**: keep `output: "export"`; keep `cacheComponents` and `partialPrefetching` disabled.
- **Offline**: no CDNs, no external fonts/APIs; fonts come from `@fontsource-variable/*`.
- **Language**: Greek prose, established English technical terms; Java is the default code language.
- **Read-only**: never modify `/Users/sophianostzitzires/system_designs/_build`.
- **Validation**: `npm run validate` (typecheck, lint, unit, build) and `npm run e2e` at every checkpoint.
