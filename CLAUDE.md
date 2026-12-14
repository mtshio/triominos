# Triominos score keeper

A PWA that keeps score for the Triominos tile game (2–4 players), used at
home, on phone, tablet and desktop alike.

## Language

Everything in the repo is in English: code, comments, docs, commit messages.
The app's UI copy is currently Polish.

## Game rules

`docs/game-rules.md` is the single source of truth for the rules and scoring.

- Read it before touching any scoring or game-flow logic.
- Do not use rules from memory or other editions (e.g. Pressman's
  first-move bonus): the app follows Goliath's official rules plus the
  decisions recorded in that file.
- Cite rule IDs (`R3.10`, `E5`, …) in code comments and tests that implement
  them. Use the glossary's terms for names.
- If a change needs a new or different rule, update `docs/game-rules.md`
  first, in the same commit, and ask the user before changing a rule.

## Current state

Single-file app: `index.html` (markup, styles and script), `sw.js` (offline
cache), `manifest.webmanifest`, icons. No build step. State is kept in
`localStorage` (`triominos-licznik-v1`, `triominos-wake`). Hosted on GitHub
Pages.

The rewrite to React + Vite + TypeScript (still a PWA) has started in `app/`:
scaffold, the pure scoring module in `app/src/rules/`, the app state in
`app/src/state/` (reducer, undo), persistence in `app/src/storage/` (key
`triominos/state`, version 2; migration from `triominos-licznik-v1`; backup
key `triominos/state-backup`) and the React `GameProvider` in `app/src/app/`.
The arcade UI is being built on top (phase 4a): derived stats in
`app/src/stats/`, views and sheets in `app/src/ui/`, design tokens, the
self-hosted Baloo 2 font and base CSS in `app/src/styles/`, Polish copy in
`app/src/i18n/`, and sound/motion settings under the `triominos/settings`
key. It is not deployed;
the live app is still the root single file. Keep saved games working across
the rewrite.

## Commands

Run from `app/`:

- `npm run dev`: Vite dev server
- `npm run build`: typecheck, then production build into `dist/`
- `npm run preview`: serve the production build
- `typescript` is pinned to 6.0.x because typescript-eslint 8.x supports `<6.1.0`; bump together.
- `npm run typecheck`: `tsc -b`
- `npm run lint`: ESLint
- `npm run format`: Prettier check
- `npm test`: Vitest unit tests
- `npm run e2e`: Playwright specs (smoke, parity, layout, screenshots) on the ipad, phone and desktop projects; builds and previews the app; screenshots go to `app/test-results/screens`. Locally run `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run e2e`; CI installs Chromium itself
