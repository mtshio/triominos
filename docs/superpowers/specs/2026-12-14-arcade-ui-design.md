# Arcade UI, effects and sound: design

Status: draft for approval. Phase 4 of `docs/project.md` builds the UI of the
new app (`app/`). This document changes what phase 4 builds: the whole app
gets a playful arcade look, big celebration effects, sound, streaks and
badges. It replaces the "look the same as today" requirement.

Reference mockup: [`docs/design/arcade-fx-mockup.html`](../../design/arcade-fx-mockup.html)
(the same page the user approved as a claude.ai artifact, v4). It is a single
throwaway file. Its look, timings, particle engine and sound synth are the
reference; its code structure is not.

---

## 1. Intent

The app is used at home by adults around a table, today mostly on an iPad,
but it must be just as easy, fast and comfortable on a phone and on a
desktop computer (user's decision). The user wants
it to feel like a game: when someone scores a bonus, everyone should see and
hear it. Fireworks and confetti for good moves, a funny show for bad luck, a
crown that jumps to the new leader, and small badges handed out during the
game. Humour is adult and Polish-internet flavoured; vulgarity and dark humour
are fine (user's decision).

It must stay a fast score keeper. A show is a reward on top of saving a move,
never a step in the way of the next one.

## 2. Goals, non-goals, anti-goals

### Goals

1. **Whole app in the arcade style** of the mockup: chunky rounded type,
   solid colours, 3D "pressable" shadows, playful but tidy (the user asked for
   "arcade-Nintendo, a bit less kitschy" than the first draft). Light and
   dark mode.
2. **Celebration moments** after saving a move or a round end (section 5),
   each with its own visuals, caption and sound.
3. **Sparking score counter**: points count up (or down) on the player's tile
   with stars and a soft tick, ending in a bump.
4. **Sound**: synthesized 8-bit effects, varied per moment, with on/off and
   volume.
5. **Streaks and badges** awarded during the game, and **titles** on the
   final podium (section 6).
6. **Meme captions**, picked at random per moment (section 7).
7. Everything from the parity checklist (`project.md` §4) still works.
8. **Easy, fast and comfortable on every device**: phone, tablet and
   desktop, touch, mouse and keyboard. No layout or effect is designed for
   the iPad only.

### Non-goals

- Changing any score. Streaks, badges and titles are decoration derived from
  history; they never add or remove points. `game-rules.md` is unchanged.
- Real meme images, GIFs or audio clips (copyright, likeness of real people,
  public repo, size). Captions are text only.
- Badges kept between games (that needs player profiles, backlog §10).
- Haptics (iPads have no vibration motor).

### Anti-goals (failure even if it works)

- **An extra tap to enter a move.** No effect needs dismissing; the next
  player can start entering their move while a show is still running.
- A show that hides the score it celebrates, or a counter that ends on a
  value different from the saved score.
- Effects that stutter on any of the target devices (a mid-range phone
  included), or that keep running and draining battery when nothing is
  happening.
- Sound that plays when the user turned it off, or that ignores the iPad's
  silent switch.
- Flashing that could trigger photosensitivity (no full-screen flashes, no
  more than 3 flashes per second, WCAG 2.3.1).
- A look that drifts back into generic web or iOS glass. The arcade style is
  the reference now.

## 3. Constraints

- **No new runtime dependencies** (user picked the hand-written engine,
  section 4). React and React DOM stay the only ones.
- **Offline first.** The font is self-hosted (no Google Fonts request at
  run time), sounds are synthesized (no audio files), so the app still starts
  and plays its effects with no network.
- **Font:** Baloo 2 (SIL Open Font License). It covers all Polish letters
  (ą ć ę ł ń ó ś ź ż and capitals). Fredoka, used in the first mockups, does
  **not** and must not be used. Any replacement font must pass the same
  check.
- **Platform:** phone, tablet and desktop are equally important. Browser
  baseline (**builder's call, recorded here**): the current and previous
  major versions of Safari (iOS, iPadOS, macOS), Chrome, Edge and Firefox.
  Features outside that baseline are feature-detected (e.g.
  `navigator.audioSession`, Safari only). Web Audio starts only from a user
  gesture: the first sound is always triggered by a tap, click or key press
  (Save move).
- **Layouts:** phone portrait (one column of tiles, turn entry within thumb
  reach), tablet portrait and landscape, desktop with a mouse and keyboard
  (Enter saves a move, as today). Effects scale to the screen: banner size,
  particle counts and firework spread follow the viewport.
- **Reduced motion:** the system setting `prefers-reduced-motion` and an
  in-app switch both reduce effects (section 8.4).
- **Copy** lives in `src/i18n/pl.ts`, captions included.
- Purity rules from phase 3 hold: `rules/`, `state/`, `storage/` and the new
  `moments/` have no DOM, React or audio.

## 4. Approaches

| Approach | For | Against | Verdict |
|----------|-----|---------|---------|
| **Hand-written engine:** one canvas particle system, Web Audio synth, CSS and Web Animations for UI motion | Looks and sounds exactly like the approved mockup; zero download weight; fully offline; every effect tunable; random variants, stereo panning and transposition are trivial | More own code to maintain (most of it already exists in the mockup) | **Chosen by the user** |
| Libraries: canvas-confetti / tsParticles, a small synth library, Framer Motion | Less particle code | Each library has its own look, harder to match the mockup; tsParticles and Framer Motion are heavy; sounds still need designing; first runtime deps beyond React | Rejected |
| Pre-made assets: Lottie animations and audio files | Studio-quality polish possible | Someone must make or license the assets; heavy files cached offline; random variation becomes hard | Rejected |

## 5. Moments

A **moment** is something worth celebrating that a saved action produced.
Moments are computed by a pure function from the game before and after an
action. Only forward actions produce moments: undo, loading a saved game,
starting a game, opening sheets and changing tabs produce none.

### 5.1 Catalogue

| Moment | When | Show (full motion) | Sound | Length |
|--------|------|--------------------|-------|--------|
| Plain move | A move with a tile and no bonus | Counter only, a few stars; no dim, no banner | Soft ticks, ding | ~0.7–1.5 s |
| Draw penalty | A move with draws, total below zero, but not the −25 fail | Counter counts down, red tint; no dim | Low soft tones | ~0.7 s |
| Bridge (+40) | Bonus 40 (R4.2) | Dim, spotlight on the tile, confetti from the tile, banner | Coin + sparkle, or "boing" (random) | ~2.1 s |
| Hexagon (+50) | Bonus 50 | Confetti cannons from both bottom corners, banner | Power-up sweep | ~2.1 s |
| Double hexagon (+60) | Bonus 60 | Fireworks + confetti, banner | Whistle, bang, brass stab, bells | ~2.6 s |
| Triple hexagon (+70) | Bonus 70 | Everything else shakes, 10 big fireworks, cannons, biggest banner | Drums, full fanfare, cymbal | ~3.5 s |
| Streak ×N | Bonus on this move **and** on the same player's previous move (N = moves in a row with a bonus) | Bonus show with doubled particles, "SERIA ×N" stamp on the tile; caption from the streak list | Bonus sound + whoosh and climbing blips | bonus + ~0.5 s |
| Fail (−25) | No tile after three draws (R3.10) | Tile droops, smoke puffs, counter shakes down, wobbling banner | Sad trombone, or slide whistle into a "bonk" (random) | ~2.6 s |
| Going out | Round end, a player went out (R5.1–R5.2) | Confetti rain in the player's colour | Airhorn (random riff and pitch) + crowd | ~2.6 s |
| Blocked round | Round end, blocked (R5.5–R5.6) | Every tile counts down at once, small wobbling banner | Low "wah-wah" | ~2 s |
| New leader | The crown moves: see the leader rule below | Crown jumps in an arc to the new leader, gold stars, banner | Harp glissando + bell | ~2.9 s |
| Badge | A badge is earned (section 6.2) | Achievement toast slides down from the top | Chime bells | toast ~3.2 s |
| Game over | The round end makes the game over (R6.2, R6.5) | Podium sheet with titles and the last-place roast, fireworks, confetti rain | Drumroll, cymbal, fanfare, crowd | until closed |

Lengths are the mockup's; tune them in code, not here.

**Leader rule (builder's call, recorded here).** The *crown holder* is the
last player who was the sole leader in this game (computed from history; no
one before the first move that leaves a sole leader). The crown is shown on
the crown holder, and also on anyone tied with them for the top. The
"new leader" moment fires only when the crown holder changes from one player
to another. So the first sole leader of a game gets the crown quietly (no
show), a tie produces no show, and breaking a tie in favour of the old
holder produces no show. "Powrót króla" (6.2) uses the same rule.

### 5.2 Order

One action can produce several moments. They play in this order, as one
show: placement or round-end effect → counter → new leader → badges (one
toast after another) → game-over podium. The dim stays on until the last
step that needs it ends.

### 5.3 Interaction rules

- The dim layer and every effect let taps through (`pointer-events: none`),
  except the podium, which is the game-over sheet.
- **Any tap, click or key press anywhere ends the running show**: particles
  fade out quickly, banners go, counters jump to their final values, the dim
  lifts. The tap still does what it was for (selecting a tile sum, etc.).
- **Sound fades out slowly** when a show is ended early (user's decision):
  every show's sounds go through their own gain node, which ramps down over
  about 1 s; sounds the show had not started yet (later fireworks, the
  fanfare after a drumroll) are cancelled.
- A new action while a show runs ends that show first, then starts its own.
- Toasts for badges may outlive a skipped show by up to their own length;
  they are never in the way (top of the screen, no taps needed).
- After saving a move the turn passes to the next player at once (state is
  updated immediately; only the visuals are delayed).
- The podium replaces today's game-over sheet and keeps its buttons
  ("Anuluj" to keep playing, "Nowa gra").

## 6. Streaks, badges and titles

All of these are **derived from the game's history** by pure functions. They
are not stored, so undo removes them naturally and saved or migrated games
need no schema change. Each badge is earned once per player per game.

### 6.1 Streak

A player's streak is the number of their own consecutive `move` entries (in
the current game, across rounds; round-end entries are skipped) ending with
the latest one, that have a bonus. A streak of 2 or more is shown.

### 6.2 Badges during the game

Proposed set (names and thresholds can change in review; copy lives in
`pl.ts`):

| Badge | Earned when |
|-------|-------------|
| Mistrz mostów | The player's 3rd bridge in this game |
| Architekt | The first hexagon of any size in this game (only the first player to do it) |
| Trzy piątki | Placing a tile with tile sum 15 |
| Nie do zatrzymania | Streak ×3 |
| Pechowiec | The player's 2nd −25 fail in this game |
| Zbieracz | The player has drawn 9 tiles in total in this game |
| Zamiatacz | The player went out for the 2nd time in this game |
| Powrót króla | The player becomes the sole leader after having been 100+ points behind the leader earlier in this game |

The earned badges also show as small icons on the player's tile, and in the
Ranking tab.

### 6.3 Titles on the podium

At game over each player gets one title, given in final ranking order. A
player gets the first title in this list for which they hold the best value
(alone or tied) and which nobody above them already got:

1. Strzał dnia: best single move
2. Architekt: most hexagon bonus points
3. Mistrz mostów: most bridges
4. Zamiatacz: most rounds won by going out
5. Król dobierania: most tiles drawn
6. Pechowiec: most −25 fails

A player who gets none is "Turysta". The last place also gets a random roast
line under the podium (section 7). With a tie for the win (R6.7) the tied
players share the top step.

## 7. Captions

Every moment with a banner shows a big caption picked at random from its
list, and a small pill underneath saying what happened in plain words
(e.g. "MOST · +40", "SERIA ×2 · MOST · +40", "Nowy lider: Ania"). The same
caption is never picked twice in a row for the same list. The random source
is injectable so tests are deterministic.

Starting lists (from the approved mockup; extend freely in `pl.ts`):

- Bridge: "Ale urwał!", "Sztos!", "Szanuję.", "No elegancko."
- Hexagon: "Ale urwał!", "Sztos!", "Szanuję.", "Kurde, ładne."
- Double hexagon: "Ale urwał!!", "Sztos nad sztosy", "Essa!", "O ja pierdolę"
- Triple hexagon: "O kurwa, potrójny!", "+1000 aury", "Ale urwał!!!", "Essa!"
- Streak: "Kto go zatrzyma?!", "On fire!", "Nie do zatrzymania"
- Going out: "Mamy to!", "Pozamiatane.", "Pusta ręka, pełna kieszeń"
- Fail: "Sorry, taki mamy klimat", "Jak żyć?", "Taka sytuacja.",
  "Ło panie, kto panu tak spieprzył?", "Trzy kamienie i zero nadziei"
- Blocked round: "Taka sytuacja.", "Nikt nic nie może", "Pat jak w Sejmie"
- New leader: "Nowy szeryf w mieście", "Polska gurom!", "Korona zmienia
  właściciela"
- Game over: "GG EZ", "Pozamiatane.", "Polska gurom!"
- Last place roast: "{name}, ostatni gasi światło.", plus more in the same
  tone

Caption font size shrinks with length so a caption always fits on one or two
lines inside the banner.

## 8. Look, motion and sound

### 8.1 Visual language

Taken from the mockup:

- Font Baloo 2, weights 500–800, self-hosted (`woff2`, latin and latin-ext
  subsets), with the OFL licence file next to it.
- Light background `#e9f1ff`, dark `#0b1022`; app frame white / `#161d36`
  with a dotted pattern; cards white / `#1c2442`.
- Player colours by turn order: `#2f8cff`, `#ff8a1f`, `#25b85a`, and a 4th
  to pick in the same family (purple, e.g. `#9b5cff`). White text on a player
  colour must reach 3:1 (large text); darken the tone where it does not.
- Solid "3D" shadows (`0 7px 0` a darker shade of the element's colour);
  buttons press down 5 px when tapped.
- Current player: white ring + "Teraz" pill. Leader: SVG crown.
- Accent colours: red `#ff4d5e`, gold `#ffc531`, sky `#2f8cff`.

Every screen gets this style: top bar, floating tab bar, player tiles, turn
entry (tile sum grid, bonus control, draws), new-game sheet, end-of-round
sheet, podium, Ranking, History and Settings. Only the game tab and the
effects have a mockup; the builder styles the rest with the same tokens and
components.

### 8.2 Effects engine

- One full-screen canvas above the app for all particles (confetti in three
  shapes, stars, sparks, rockets, smoke puffs), drawn with
  `requestAnimationFrame` only while particles exist. Device pixel ratio
  capped at 2. A particle cap (start at ~600) protects the frame rate.
  Paused when the page is hidden.
- Banner, crown jump, tile shake/droop, stamp, toast and podium are DOM
  elements animated with CSS keyframes or the Web Animations API.
- Dim: a full-screen layer at ~55 % opacity; the acting player's tile is
  lifted above it (spotlight).

### 8.3 Sound

- Web Audio only: oscillators, filtered noise, stereo panner; one master
  gain for volume and one gain per show (for the fade-out in 5.3). Instruments and per-moment sounds as in the mockup v4
  (`bell`, `kick`, `snare`, `crash`, `whoosh`, `cheer`, `slide`, `bonk`;
  random variants and transposition).
- The counter tick is deliberately quiet (soft sine blips, at most one per
  ~85 ms) so it does not stand out (user feedback).
- Firework bangs are panned to where they burst.
- Where Safari supports it, set `navigator.audioSession.type = 'ambient'` so
  sounds respect the silent switch and mix with music.
- Settings: "Dźwięk" (on by default) and "Głośność" (default 70 %).

### 8.4 Reduced motion

When the system asks for reduced motion or the in-app switch "Ogranicz
ruch" is on:

- no particles, no shake, no crown flight, no dim;
- banners and toasts fade in and out without scaling;
- counters jump to the new value with a short highlight;
- the podium appears without rising steps or fireworks;
- sound is unaffected (it has its own switch).

### 8.5 Accessibility

- Banner and toast text go to an `aria-live="polite"` region, once.
- Canvas and decorative elements are `aria-hidden`.
- Touch targets stay at least 44 px; focus rings visible on the new style.
- Contrast: body text 4.5:1, large text on colour 3:1.

## 9. Settings

New in the Settings tab, saved in a new key `triominos/settings`
(`{ version: 1, sound: boolean, volume: number, reduceMotion: boolean }`),
separate from the game document and from undo:

- Dźwięk (switch), Głośność (slider), Ogranicz ruch (switch, default off;
  the system setting applies on top).

`triominos-wake` stays as it is.

## 10. Architecture

New modules in `app/src/`:

```
moments/   Pure. detectMoments(prev, next), streaks, badges, titles.
fx/        Browser. Particle engine, sound synth, show director, captions.
ui/        React views and sheets in the arcade style (as planned).
styles/    Design tokens (colours, shadows, radii, font) as CSS variables.
```

- `moments/` depends on `rules/` and `state/` types only, follows the purity
  lint block, and is fully unit-tested (each moment, each badge, titles, tie
  cases, undo producing no moments).
- The ranking statistics (planned `stats/` module) and the titles use the
  same per-player numbers; compute them once in `stats/` and let `moments/`
  use them.
- The app shell keeps the previous game in a ref; after each state change it
  calls `detectMoments` and hands the result to the director. The reducer
  stays unaware of effects.
- The director turns moments into a timeline (start times, durations, which
  effects, which caption) and drives the engine and sound. Its timeline
  logic is unit-testable with a fake clock and a seeded random source.
- Score tiles render the counter; the director tells a tile to animate from
  its old to its new value, and any skip or new action settles it at the
  stored score.

## 11. Testing

| Layer | What |
|-------|------|
| `moments/` unit | Every row of 5.1 and 6.2; streak across rounds and round ends; ties for the lead; title assignment and ties; undo and load produce nothing |
| `fx/` unit | Director timelines per moment combination; caption never repeats twice in a row; reduced motion timeline; sound calls with a stubbed `AudioContext` |
| E2E (Playwright) | Run at phone, tablet and desktop viewports. Saving a +70 move shows the banner and the tile ends on the right score; a tap during a show ends it and still selects; reduced motion shows no canvas particles; game over shows the podium with titles; settings persist after reload |
| Visual | Screenshots of every screen, light and dark, phone, tablet and desktop, with effects in reduced mode and a seeded random source so they are stable |
| Manual | On the real iPad and a phone: frame rate during the triple-hexagon show, sound with the silent switch on/off; on a desktop browser: keyboard-only play |

## 12. Delivery

Phase 4 becomes three pull requests, each planned and reviewed on its own:

- **4a. Arcade UI parity.** Tokens, font, every screen from `project.md` §4
  in the new style, the counter with count-up, glow, bump and the +N/−N pop
  (its stars and tick sound arrive with the engine in 4b), settings for
  sound and motion stored but not yet used by effects.
- **4b. Moments, effects and sound.** `moments/` (section 5), engine,
  director, captions, sound, podium.
- **4c. Streaks, badges and titles.** Section 6, badge icons on tiles and in
  Ranking.

## 13. Changes to `project.md` (made with the first plan)

- §1 and §3: phone, tablet and desktop are equally important, not "iPad
  first"; browser baseline from section 3 here.
- §2 anti-goal "the look drifts … iPadOS" → "the look drifts from the
  approved arcade style"; goal 1 "including look and feel" → parity of
  behaviour, look per this design.
- §4.2 / §4.3 / §4.6 / §4.7: counter, podium, new settings, arcade instead of
  Liquid Glass.
- §6.2: add `moments/` and `fx/`; §6.7 rewritten to point here.
- §8 phase 4 split into 4a–4c.
- §10: the gamification request is designed here; remove it from the backlog.
- §4.8: the tie for the win (R6.7) is shown correctly on the new podium.

## 14. Left to the builder

- Exact component split, CSS file layout, timing curves and particle counts
  (keep the mockup's feel).
- The 4th player colour and any darkening needed for contrast.
- Icons for badges (simple inline SVG in the arcade style).
- More captions and roast lines in the same tone.
- Styling of screens without a mockup, within section 8.1.
