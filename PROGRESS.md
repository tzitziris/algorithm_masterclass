# PROGRESS.md — Πραγματική κατάσταση

_Τελευταία ενημέρωση: 2026-12-03 — checkpoint μετά το κεφάλαιο 1._

## Ολοκληρωμένα κεφάλαια (υλοποιημένα + ελεγμένα)
| # | Lesson id | Τίτλος | Βήματα οδηγού | Οπτικοποιήσεις |
|---|---|---|---|---|
| 1 | `big-o` | Big-O Notation | 10 | DoublingLab, OperationCounter (4 αλγόριθμοι, code sync), BoundExplorer, GrowthChart |

## Κεφάλαιο υπό υλοποίηση
— (κανένα· το επόμενο είναι `memory` — Memory & Pointers)

## Εκκρεμή κεφάλαια
85 από 86 (βλ. PLAN.md).

## Ολοκληρωμένα features πλατφόρμας
- Static export Next.js 16 (App Router), offline, χωρίς backend/CDN· τοπικές γραμματοσειρές (Inter, Source Serif 4, JetBrains Mono με ελληνικά).
- Shell: αριστερό sidebar (ενότητες expand/collapse, πρόοδος ανά ενότητα και συνολική, τρέχον/ολοκληρωμένα/αγαπημένα), topbar, δεξί rail (TOC με scroll-spy, complexity summary, βασικές έννοιες), breadcrumbs, prev/next, mobile drawer.
- Walkthrough κατά βήματα με deep links `#step-N` και αυτόματη επαναφορά τελευταίου βήματος.
- Viz engine: pure trace generators → `VizPlayer` (play/pause/next/prev/first/last/restart/reset, ταχύτητα, progress slider, μετρητής βημάτων, πλήρης οθόνη, πληκτρολόγιο) + `InputBar` (presets/custom/random με validation) + συγχρονισμένος κώδικας σε 4 γλώσσες μέσω markers + μεταβλητές/μετρητές + legend με σύμβολα (όχι μόνο χρώμα).
- Κώδικας: Shiki στο build (μηδενικό JS highlighter στον client), Java προεπιλογή, εναλλαγή γλώσσας (καθολική προτίμηση), αντιγραφή.
- Αναζήτηση offline (build-time index `/search-index.json`), ελληνικά χωρίς τόνους/τελικό σίγμα, αγγλικά, ενότητες μαθημάτων, ⌘K / `/`.
- Αποθήκευση (localStorage, versioned, sanitize): ολοκληρωμένα, τελευταίο μάθημα/βήμα, αγαπημένα, σελιδοδείκτες (μάθημα & ενότητα), σημειώσεις ανά μάθημα, απαντήσεις quiz, θέμα, γλώσσα κώδικα, ταχύτητα. Export/Import JSON, Reset με επιβεβαίωση. Συγχρονισμός μεταξύ tabs.
- Θέμα light/dark/system χωρίς flash (inline script). Reduced motion. Skip link. Dialog συντομεύσεων (`?`), `[`/`]` για μαθήματα.
- Σελίδες: αρχική (συνέχεια μελέτης, επισκόπηση ύλης), «Η μελέτη μου» (/me), 404.

## Tests που εκτελέστηκαν (2026-12-03)
- `npm run typecheck` ✅ · `npm run lint` ✅
- `npm test` (Vitest): **40/40** ✅ — αλγόριθμοι Big-O (edge cases, randomized έναντι reference, worst-case όρια), traces ↔ καθαρές υλοποιήσεις, growth/format, bounds (n₀, όρια 1 s), curriculum (μοναδικά ids, όχι placeholder), markers, playback reducer, storage schema + store persistence, αναζήτηση, MDX text/TOC/slug.
- `npm run build` ✅ (static export σε `out/`, 2,6 MB).
- `npx playwright test` (πάνω στο `out/` με `serve`): **11/11** ✅ — αρχική, walkthrough + deep link + restore, viz controls (next/prev/play/speed/custom/invalid/reset/πληκτρολόγιο), binary search, αναζήτηση, θέμα, πρόοδος/σημειώσεις/export/import/reset, skip link & συντομεύσεις, μηδέν εξωτερικά requests & broken assets, offline, mobile drawer χωρίς overflow.
- Χειροκίνητο QA σε browser: desktop 1440×900 & mobile 390×844, light & dark, console χωρίς σφάλματα εφαρμογής.

## Γνωστά προβλήματα / περιορισμοί
- Ο Playwright-MCP browser εισάγει `caret-color` στο DOM και προκαλεί προειδοποίηση hydration μόνο εκεί· στον κανονικό browser και στα e2e δεν υπάρχει σφάλμα.
- Σύμβολα όπως ₀ ⇔ ≤ ⌊⌋ δεν υπάρχουν στα subsets των γραμματοσειρών· αποδίδονται από τοπική system γραμματοσειρά (όχι CDN).
- Τα μαθήματα με `status: "planned"` εμφανίζονται στο sidebar ως «σύντομα» (μη συνδέσιμα) μέχρι να υλοποιηθούν.
