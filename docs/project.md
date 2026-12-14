# Triominos Score Keeper — Project

What this app is, why it exists, and how it will be rebuilt. Read this with
[`game-rules.md`](game-rules.md), which defines every rule the app scores.

Lines marked **Decision** are calls made during planning; they can be
revisited, but change this document when they are.

---

## 1. Intent

A score keeper for the Triominos tile game, used **at home** while 2–4 people
play, on a phone, a tablet or a desktop screen; all three are equally
important. One device, passed around or read by everyone.

It replaces a paper score sheet. It has to be faster than paper for each
move, never lose a game in progress, and make the scoring rules (draw
penalties, bonuses, end of round) impossible to get wrong.

The app works today as a single hand-written HTML file. It does everything
we need, but it has grown into ~570 dense lines with markup, styles and
logic mixed together, no tests and no structure. Adding anything is getting
risky. This project **rebuilds it on a maintainable stack without changing
what it does**, so future features can be added safely.

## 2. Goals, non-goals, anti-goals

### Goals

1. **Feature parity** with the current app (section 4): parity of
   behaviour, with the look per the arcade design
   (`superpowers/specs/2026-12-14-arcade-ui-design.md`).
2. **Correct scoring by construction:** all rules from `game-rules.md` live
   in one pure, fully tested module.
3. **No lost data:** games in progress and settings saved by the current app
   carry over to the new one.
4. **Works offline** and installs to the home screen on any device, as now.
5. **Easy to change:** typed code, small components, tests that catch
   regressions, automatic deploy.

### Non-goals (for this rebuild)

- New features. They come after parity (section 10).
- Accounts, a server, sync between devices, online multiplayer.
- A native app or App Store release (considered and rejected, section 5).
- Tracking the physical board (which tiles are where). The app stays a score
  keeper; players enter each move by hand (`game-rules.md` §10).
- Platform-specific (native-looking) design. One responsive web look serves
  phone, tablet and desktop.

### Anti-goals (failure even if it "works")

- A player's saved game disappears after the update.
- Entering a move takes more taps than today.
- Scores differ from what `game-rules.md` says.
- The app needs a network connection to start or to save a move.
- The look drifts from the approved arcade style.

## 3. Constraints

- **Hosting:** GitHub Pages, at the same address as today
  (`https://mtshio.github.io/triominos/`), today served from the `gh-pages`
  branch. The installed home-screen app and
  its `localStorage` are tied to that origin and path; moving it would strand
  saved games.
- **Storage:** browser `localStorage` only. Existing keys:
  `triominos-licznik-v1` (game state + undo stack) and `triominos-wake`
  (screen-lock setting).
- **Service worker:** the current one is `sw.js` at the app root (cache
  `triominos-v10`). The new one must be served at the **same URL** so the
  browser replaces it instead of running both.
- **Platform:** phone, tablet and desktop equally. Browser baseline: the
  current and previous major versions of Safari, Chrome, Edge and Firefox;
  installable as a home-screen PWA. Uses the Screen Wake Lock API where
  available.
- **Cost:** free. No paid services.
- **Language:** code, docs, comments and commits in English. UI copy in
  Polish (section 6.6).

## 4. What the app does today (parity checklist)

This is the behaviour the rebuild must reproduce. Each item becomes an
end-to-end test.

### 4.1 New game sheet

- Number of players: 2, 3 or 4 (hint: 9 / 7 / 7 tiles).
- Player names in turn order; empty names become "Gracz 1…4".
- Reorder players by dragging a grip handle.
- Game limit: ∞, 200, 300, 400 (default), 500.
- Starting player picker (hint: highest drawn tile starts).
- "Zacznij" starts the game; "Anuluj" closes the sheet if a game exists.
- The sheet opens automatically when there is no game.
- Starting a new game over an existing one can be undone.

### 4.2 Game tab

- **Player tiles:** rank, name, score, gap to the leader ("+N przewagi",
  "N do lidera", "remis na czele"), progress bar (towards the limit, or
  relative to the leader with no limit), "Prowadzi" and "Teraz" badges.
- The score counter counts up with a glow, a bump and a +N / −N pop;
  reduced motion (system or the stored setting) makes it jump with a short
  highlight.
- Tapping a player tile makes it their turn and clears the current entry.
- **Turn entry:** tile sum grid 0–15 plus "Brak ruchu"; bonus segmented
  control (none, +40, +50, +60, +70; disabled for "Brak ruchu"); tiles drawn
  0–3; live breakdown of the move and the resulting score.
- **Save move:** the "Zapisz ruch" button, swiping left on the turn panel,
  or Enter on a keyboard. Disabled until a sum or "Brak ruchu" is chosen.
- After saving: the turn passes to the next player and the view scrolls to
  the top.

### 4.3 End of round sheet

- "Who placed the last tile?": one of the players, or "Blokada".
- Inputs for the sum left on each relevant rack (opponents of the player who
  went out; everyone on a block), with a live preview of the result.
- Saving applies `game-rules.md` §5, advances the round number, and gives
  the turn to the player who went out.
- If the limit is reached, a **game over** sheet shows the winner and final
  ranking; on a tie every winner is shown (R6.7); "Anuluj" returns to the game to keep playing; "Nowa gra" opens
  the new game sheet.

### 4.4 Ranking tab

- Ranking with position, name, bar and score.
- Records: best move, most bonuses, highest average per move, most tiles
  drawn (with ties shown).
- Per-player stats table: points, moves, average, best move, tile points,
  bridges, hexagons, double/triple hexagons, bonus points, tiles drawn, no
  moves, rounds won.

### 4.5 History tab

- Every saved entry, newest first: player, round, breakdown text and points.

### 4.6 Settings tab

- "Nie wygaszaj ekranu" switch (Screen Wake Lock), with status text; disabled
  where unsupported; re-acquired when the app becomes visible again.
- "Efekty i dźwięk": sound on/off, volume ("Głośność") and a reduce-motion
  setting, stored in their own key (`triominos/settings`).
- Shortcuts: new game, end round, undo.
- Scoring rules summary.

### 4.7 Across the app

- Top bar: title, round number, undo, new game, end round.
- Floating tab bar: Gra, Ranking, Historia, Ustawienia.
- Undo of the last entry, repeatedly (up to 60 steps).
- Light and dark mode following the system; the arcade style (solid 3D
  shadows, Baloo 2, bold colours).
- Accessible: 44 px touch targets, focus rings, `aria-live` turn panel,
  radio groups for segmented controls.
- State saved after every change; restored on reload.

### 4.8 Known gaps (fix after parity, not during)

Found while writing `game-rules.md`; listed so the rebuild does not copy them
by accident into new code, and so they are not "fixed" silently.

| Gap                          | Rule | Today                                                                                                                      |
| ---------------------------- | ---- | -------------------------------------------------------------------------------------------------------------------------- |
| Tie for the win              | R6.7 | Game over names only one winner. Fixed in the rebuild (phase 4a): the game-over sheet names every winner.                  |
| Players identified by name   | —    | Stats match history by name; two players with the same name merge. Fixed by the rebuild's player ids for new games (§6.5). |
| Stats parse old text entries | —    | Older history entries store the breakdown as text and are parsed with regexes.                                             |

The rebuild keeps today's behaviour for the other two and fixes them in phase 6;
the tie is already fixed (R6.7).

One more difference is **fixed in the rebuild itself** (user's decision):

| Difference                               | Rule     | Today                                               | Rebuild                                                     |
| ---------------------------------------- | -------- | --------------------------------------------------- | ----------------------------------------------------------- |
| Limit reached mid-round, then lost again | R6.5, E9 | Checks scores only after the round, so play goes on | The round in which anyone reached the limit is the last one |

## 5. Approaches considered

| Approach                             | For                                                                                                                       | Against                                                                                                                       | Verdict    |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ---------- |
| **PWA on React + Vite + TypeScript** | Same install and hosting as today; free; one codebase for every device; the logic module could later move to React Native | Still a web app: no App Store, no widgets, native feel imitated in CSS                                                        | **Chosen** |
| React Native + Expo                  | Real native controls, iOS + Android + web                                                                                 | Apple developer account for a permanent install; heavier stack; iPadOS look still rebuilt by hand; no clear gain for home use | Rejected   |
| Native SwiftUI                       | Best iPadOS look and feel for free                                                                                        | Apple only; needs a Mac and Xcode; cannot be built or tested in this cloud setup                                              | Rejected   |
| Keep the single file, just tidy it   | Least work                                                                                                                | Does not solve testing, structure or safe change                                                                              | Rejected   |

The user chose the PWA: the app is for home use and nothing it needs
requires native code.

## 6. Architecture

### 6.1 Stack

| Concern            | Choice                                                         |
| ------------------ | -------------------------------------------------------------- |
| Language           | TypeScript (strict)                                            |
| UI                 | React                                                          |
| Build / dev server | Vite                                                           |
| PWA                | `vite-plugin-pwa` (Workbox)                                    |
| Unit tests         | Vitest                                                         |
| End-to-end tests   | Playwright (iPad, phone and desktop viewports, light and dark) |
| Lint / format      | ESLint + Prettier                                              |
| Package manager    | npm                                                            |
| Node               | 22 LTS                                                         |
| Deploy             | GitHub Actions → GitHub Pages                                  |

**Decision:** current stable versions at scaffold time; no other runtime
dependencies unless a later phase justifies one.

### 6.2 Modules

```
src/
  rules/        Pure scoring and game flow. No React, no DOM, no storage.
  state/        Game state shape, reducer (actions), undo, selectors.
  storage/      Load/save to localStorage, versioned schema, migrations.
  stats/        Ranking, records and per-player stats from history.
  moments/      Pure detection of notable moments (see the arcade design).
  fx/           Effects engine, sound and captions (see the arcade design).
  ui/           React components: one folder per view and per sheet.
  i18n/         UI strings (Polish).
  app/          App shell, tab bar, top bar, service worker registration.
  styles/       Design tokens (colours, shadows, spacing), font and base CSS.
```

Dependencies point one way: `ui → state → rules`, `state → storage`,
`ui → stats → rules`. Nothing imports from `ui`.

### 6.3 Rules module

- Implements `game-rules.md` §10.3: `points(turn)`, round end for "went
  out" and "blocked", the limit check.
- Every function cites the rule IDs it implements.
- Tests are written from `game-rules.md` §7 (edge cases) and §8 (worked
  examples) first, then the code.
- Bonus values, draw penalty, round-end bonus and default limit are named
  constants taken from the rules.

### 6.4 State

**Decision:** React `useReducer` with a context provider; no state library.
The game is small and every change is an explicit action, which also makes
undo trivial.

- One `GameState` object: players (with stable `id`s), scores, current
  player, round, limit, history, the turn being entered, open sheet,
  current tab.
- Actions mirror what the user does: `selectSum`, `selectBonus`,
  `selectDrawn`, `saveMove`, `setCurrentPlayer`, `openEndRound`,
  `saveEndRound`, `startGame`, `undo`, `switchTab`, …
- `limitReachedThisRound`: set when any score reaches the limit during the
  round (R6.5); cleared when a new round starts. Checked when the round
  ends to decide game over.
- Undo: a stack of previous states, capped at 60, saved with the game.
- History entries are structured (tile sum, bonus, drawn, points, kind,
  round, player id); display text is built at render time.

### 6.5 Storage and migration

- New key: `triominos/state` with the document `{ version: 2, app, past }`
  (`app` is the game plus UI state, `past` the undo snapshots).
- Load order: (1) the new key, when present and valid; (2) the v1 key
  **only when the new key is absent**; (3) a fresh game. A present but
  unreadable new key is never replaced by v1 data: its text is first copied
  to `triominos/state-backup` (overwriting an older backup) and a fresh game
  starts. A document with an integer `version` above 2 is from a newer app:
  start fresh in memory but **never save**, so the newer document survives.
- When the document is too big for the quota, saving drops the oldest undo
  snapshots (halving) until it fits; the app reports `trimmed` or `failed`.
- When the new key is missing and `triominos-licznik-v1` exists,
  **migrate it**:
  - players get ids; history entries are matched to players by name (the
    old format has no ids). **Decision:** if two players share a name, their
    old entries go to the first of them, which is what today's stats do;
    entries saved after the migration use ids and stay separate;
  - entries without structured fields are parsed from their text, as the
    current app's stats code does;
  - `limitReachedThisRound` is worked out by replaying the current round's
    history entries from the scores at its start;
  - the undo stack is migrated entry by entry; entries that fail to migrate
    are dropped (undo is not critical; the game is).
- The old key is **kept, not deleted**, so the previous version still works
  if we roll back.
- `triominos-wake` is read and kept as is.
- Saving happens after every action, wrapped so a storage error never
  breaks the app.
- Migration is covered by tests using states saved by the current app as
  fixtures, plus hand-made states in the older shapes the current code still
  reads (history entries without structured fields, old bonus labels, a
  turn without `sum`).
- **Decision (user):** there is no game on the iPad worth keeping, so no real
  dump is collected. Migration must still never crash: anything it cannot
  read starts a fresh game and leaves the old key untouched.

### 6.6 UI language

**Decision:** UI copy stays **Polish**, exactly as today, but every string
lives in `src/i18n/pl.ts` instead of inside components. Adding English
later means adding `en.ts` and a language setting. (The user decided the
repo is English; whether the UI should be translated was not decided, so
the rebuild keeps Polish and makes translation cheap.)

### 6.7 Look and feel

**Decision:** the arcade style, fully specified in
[`superpowers/specs/2026-12-14-arcade-ui-design.md`](superpowers/specs/2026-12-14-arcade-ui-design.md)
(visual language, motion, sound, accessibility). CSS variables in
`src/styles/`, plain CSS files next to each component. No UI kit, no CSS
framework. The reference for look is `design/arcade-fx-mockup.html`.

### 6.8 PWA

- `vite-plugin-pwa` generates the service worker as `sw.js` at the app root
  (same URL as the old one) and the manifest from today's values (name,
  icons, colours, `standalone`).
- Strategy: precache the built app; the app starts fully offline.
- Updates apply on the next launch; no "update available" prompt in the
  rebuild.

### 6.9 Deploy

- GitHub Actions on push to `main`: install, lint, unit tests, build, e2e
  tests, deploy to Pages.
- Vite `base` is `/triominos/`.
- **Needs the user once:** in the repo settings, change _Pages → Source_ to
  "GitHub Actions" when the new app goes live (phase 5). Until then Pages
  keeps serving the current file from the `gh-pages` branch.

## 7. Testing

| Layer      | What                                                   | Where the cases come from                               |
| ---------- | ------------------------------------------------------ | ------------------------------------------------------- |
| Rules      | every rule ID, edge case and worked example            | `game-rules.md` §1–§8                                   |
| State      | each action, undo, turn order, round end, game over    | parity checklist §4                                     |
| Storage    | load, save, migration from v1, broken data             | states saved by the current app, hand-made older shapes |
| Stats      | ranking, records, table                                | current app's output on the same history                |
| End-to-end | the parity checklist, on iPad, phone and desktop sizes | §4                                                      |
| Visual     | screenshots, light and dark                            | current app as reference                                |

A phase is done only when its tests pass in CI.

## 8. Plan

Each phase ends with a working, tested state on a branch and a pull request
into `main`.

| Phase                          | Outcome                                                                                                                                                                                                                                                                                     |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0. Docs                        | `game-rules.md`, `project.md`, `CLAUDE.md`. _(this)_                                                                                                                                                                                                                                        |
| 1. Scaffold                    | Vite + React + TS app beside the old one; lint, Vitest, Playwright and CI running; nothing deployed.                                                                                                                                                                                        |
| 2. Rules                       | `src/rules` complete and tested against `game-rules.md`.                                                                                                                                                                                                                                    |
| 3. State & storage             | Reducer, undo, persistence and v1 migration, all tested.                                                                                                                                                                                                                                    |
| 4a. Arcade UI parity           | Tokens, font, every view and sheet from §4 in the arcade style, the animated counter, stored sound and motion settings; e2e green.                                                                                                                                                          |
| 4b. Moments, effects and sound | `moments/`, effects engine, director, captions, sound, podium.                                                                                                                                                                                                                              |
| 4c. Streaks, badges and titles | Streaks, badges and podium titles.                                                                                                                                                                                                                                                          |
| 5. Switch over                 | PWA and deploy; Pages source switched; old files removed from `main`; tested on the real iPad with a saved game. Before cutover: store undo snapshots compactly (history is append-only; keep history length instead of copies) so long games stay under Safari's ~5 MB localStorage quota. |
| 6. Fixes                       | The known gaps in §4.8.                                                                                                                                                                                                                                                                     |

**Decision:** during phases 1–4 the new app lives in the repo next to the
current files, so the live app keeps working until phase 5. The new app
lives in `app/`.

## 9. Rollback

If the new version misbehaves after phase 5: switch Pages back to serving
the `gh-pages` branch (the old files, also kept in git history), which still read
`triominos-licznik-v1`. Games saved only by the new version would not carry
back; acceptable for home use.

## 10. After the rebuild (backlog, not planned)

The gamified, "explosive" UI is designed in
[`superpowers/specs/2026-12-14-arcade-ui-design.md`](superpowers/specs/2026-12-14-arcade-ui-design.md)
and delivered in phases 4a–4c.

Ideas only; each needs its own discussion before work starts.

- English UI and a language switch.
- Player profiles kept between games; all-time statistics.
- Export / share a finished game.
- Optional "casual" single-round mode (R6.1) as a setting.
