# ZINN-ORAKEL 2000 — Spec

A German Zinngießen (tin-pouring) party game as a local-only Android APK.
Melt a tin blob with your thumb, pour it into water, watch it cool into a
random amorphous shape, and let a small, gloriously unreliable neural
network read your fortune for the year — German-first, hopeful, a little
funny, woodcut/alchemy aesthetic, all sounds procedurally synthesized.

## Distilled laws (from research)

1. **Tradition is the game loop.** Real Zinngießen: melt tin (Schmelzpunkt
   232 °C) over a candle in a spoon, drop it into cold water, read the
   shape. The app's phases mirror this exactly — the ritual IS the fun.
2. **The oracle's realness matters more than its accuracy.** Classic
   meanings are an association game ("Deutung ist ein Assoziationsspiel,
   keine Vorhersage"). A confidently wrong model is a feature: the model
   must RUN for real and produce varied, plausible-looking confidence
   numbers; accuracy on amorphous blobs is explicitly a non-goal.
3. **Amorphous input, named output.** Every pour yields a blob nobody
   drew. The pipeline must therefore always emit a full ranked top-k with
   jittered-looking confidences, never "unknown" — the Wahrsagerin never
   shrugs.
4. **Zero network, zero licensed assets.** APK runs fully offline: model
   weights, fonts (Fraktur display), and audio are bundled or synthesized.
   Runtime fetch = failure.
5. **Party physics beat render physics.** The melt/pour/cool simulation
   needs to *feel* goopy, splashy and sparkly (particles + metaball-ish
   glow) — not be numerically correct fluid dynamics. 60 fps on a phone
   WebView is the constraint, not Navier–Stokes.
6. **Sound sells the ritual.** Candle crackle → sizzle on pour → metallic
   pings while cooling → reveal chord. All WebAudio-synthesized, gated on
   first user gesture (WebView autoplay policy).
7. **One game = one round of the whole loop.** Melt → pour → cool → read
   → fortune card, 60–90 s per guest, then "Nächster Gast" pass-the-phone.
8. **The glitch is an aesthetic, not a bug report.** Scan lines, flickering
   bounding boxes, "ANALYSE…" terminal text and low-confidences are
   styled; the game itself must be crash-free.

## Requirements

### SCAFFOLD-REPO
Vite + vanilla JS app, Capacitor Android platform, git history, private
GitHub repo `christopherwoodall/zinn-orakel`, beads ledger in-repo.
- Tasks: scaffold web app; `npm i @capacitor/core @capacitor/cli
  @capacitor/android`; `cap init`; `cap add android`; gh repo create
  --private; bd create beads; initial commit+push.
- ACCEPTANCE: `npm run build` produces dist/ ; `npx cap sync android`
  succeeds; `bd list` shows the campaign beads; `git push` succeeds.

### MELT-PHYSICS
Canvas 2D particle simulation of the tin, 4 phases: SOLID (hold to heat,
temperature gauge to 232 °C), MOLTEN (particle blob, goopy wobble), POUR
(drag/tilt to pour into the Wasserbecken, splash), COOL (particles freeze
into a random amorphous solid, color animates molten-orange → tin-silver,
crackle).
- Tasks: particle system with temperature state; heat-on-hold; pour on
  drag; water splash + settle; solidify with per-particle freeze order;
  extract the frozen shape as a 28×28 silhouette for the oracle.
- ACCEPTANCE: in a real browser, one full round (hold→melt→pour→cool)
  completes without console errors; the frozen blob yields a non-empty
  28×28 raster with >5% ink pixels; repeated rounds produce visibly
  different shapes.

### ORACLE-MODEL
Tiny real model trained offline on Quick, Draw! bitmaps (12 classes:
cat, clock, crown, fish, key, moon, mushroom, pig, sailboat, star,
swan, tree (classic Zinngießen figures — note: the Quick, Draw! dataset
has no "anchor" or "heart" category, so the oracle predicts Das Schiff
and Der Schwan instead; Herz/Anker remain as tray figures),
inference runtime in the app. No tfjs, no network.
- Tasks: download 12 `numpy_bitmap/*.npy`; train small CNN (CPU is fine);
  export weights to `src/assets/oracle-weights.json`; write
  `src/js/oracle.js` (forward pass, softmax, top-k); wire blob silhouette
  → top-k predictions.
- ACCEPTANCE: training script reports validation accuracy vs. the
  constant baseline (majority class 8.3%) and the artifact is inspected
  (not a stub); `oracle.js` unit-checks against Python forward-pass
  outputs on 3 fixed inputs within 1e-4; in-browser prediction returns a
  ranked 12-class top-k on a poured blob.

### FORTUNE-DECK
Fortune deck for the 12 classes, German-first with English subtitles,
grounded in traditional Bleigießen meanings, hopeful + funny variants, plus
the reveal flow: scanning-line glitch analysis screen (top-k flicker,
bounding box) → fortune card (figure name, DE fortune, EN translation,
oracle mutter-line) → "Nächster Gast" pass-the-phone reset.
- ACCEPTANCE: all 12 classes have DE+EN fortunes committed; the reveal
  flow works end-to-end in a browser from a cooled blob; a second round
  yields a different fortune (top-k sampling varies).

### ART-SCENE
The world described in specs/design.md §0–3: a real **Three.js WebGL 3D
world** — candle-lit table from a guest's seat, heightfield molten-tin
mesh (metalness/emissive driven by particle temperature), displaced
reflective water plane, candle geometry + flame + ember Points +
flickering PointLight, lathed brass spoon + copper basin, woodcut
ornament borders, brass-plate buttons, Fraktur + Garamond bundled
fonts, title screen with molten letter pour-in and cyan glitch
foreshadow. DOM only for styled text UI; no scrolling outside book
pages.
- ACCEPTANCE: browser screenshot review shows the ritual scene reading
  as a *3D game world* (candle, table, spoon, basin, molten tin all
  visible and lit); fonts render offline; 3D renders at full frame rate
  on a mid-range phone browser (WebGL1/2 compatible usage); 2D
  fallback path exists.

### INFO-SCREENS
DIE TRADITION (about: Bleigießen history, the concept, honest
explanation of how the tiny on-device network works, real weights
size + class list) and DAS DEUTUNGSBUCH (gallery of all 12 classes
with glyph, Fraktur name, traditional meaning, DE+EN fortune), both as
parchment book pages with woodcut ornament border, reachable from
title plates.
- ACCEPTANCE: both screens render complete content in browser; the
  about page states the true parameter count/size from the trained
  weights artifact; the gallery covers all 12 classes from
  oracle-weights.json class order.

### GAME-LOOP
The full state machine (design.md §2): TITEL → FIGUR WÄHLEN → SCHMELZEN
→ GUSS → ERSTARREN → ORAKEL → DEUTUNG → NÄCHSTER GAST, plus the
ORAKEL-BUCH party ledger (guest rows with figure glyph + name +
fortune, evening tally) persisted in localStorage.
- ACCEPTANCE: two consecutive guests complete in one browser session
  with different fortunes; ledger lists both with correct tally;
  reload keeps the ledger; haptics fire via navigator.vibrate calls on
  melt threshold / pour / freeze / box lock.

### PROCEDURAL-AUDIO
WebAudio only: candle crackle while heating, sizzle + splash on pour,
metallic pings while cooling, reveal chord/arpeggio, and a quiet 3/4
oom-pah Ländler background loop. All synthesized, starts after first
user gesture, mute toggle persists.
- ACCEPTANCE: no audio files in dist/ ; audio graph builds after first
  gesture without errors; each phase cue triggers once per round in a
  browser test; mute mutes.

### PAGES-PWA
Deploy as a GitHub Pages site + installable offline PWA (supersedes
ANDROID-APK after operator pivot): vite `base: '/zinn-orakel/'`,
web manifest (dark, portrait, standalone), service worker caching the
full asset set (app shell + weights + fonts) so the game runs offline
after first visit, deploy `dist/` to the `gh-pages` branch, verify the
live URL serves a working build.
- ACCEPTANCE: `https://christopherwoodall.github.io/zinn-orakel/`
  loads the game (HTTP 200, no console errors); service worker
  registers and caches; second load works with network blocked
  (verified in a browser with offline emulation); repo made public
  (Pages requirement on free plan) only after a sensitive-data scrub.

## Non-goals (and why)
- **No camera / real photo capture** — the tin is simulated; camera adds
  WebView permissions and device friction at a party.
- **No runtime network** — party game must work in a basement with no
  Wi-Fi; also keeps the repo honest about "local".
- **No i18n framework** — DE/EN only, hardcoded deck; three languages is
  not on the critical path.
- **No on-device training** — the oracle is a party trick, weights are
  frozen at build time.
- **No native packaging** — operator pivoted to a GitHub Pages PWA;
  Capacitor/APK is future work if ever wanted.
