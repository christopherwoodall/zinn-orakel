# ZINN-ORAKEL 2000 — Design (the imagination document)

> *Es war einmal ein Ritual: Zinn auf den Löffel, Löffel über die Kerze,
> das Zinn ins Wasser — und die Form verrät das Jahr.*
> ZINN-ORAKEL 2000 drags that Silvester ritual into your pocket, and puts
> a glitchy little neural oracle in the Wahrsagerin's chair.

This is a **scene, not an app**. The phone IS the candle-lit table.
No scrolling, no forms — one continuous painted world that reacts to
every touch. Think *Inscryption*'s ritual warmth, *Pentiment*'s Fraktur
woodcut dignity, and *World of Goo*'s slightly-softer-than-reality blob
physics — with the oracle theater of a fortune-teller machine that runs
on a brain smaller than a candle stub.

## 0. Rendering: go ham, but honest

The world is **real 3D via Three.js (WebGL)**, seen from a guest's seat:
a perspective camera looking down at the Tisch at ~35°. Everything
interactive stays in a 2D particle simulation, but it is *rendered*
with full dimensionality:

- **The tin is a heightfield mesh.** Particles splat density into a
  256×256 grid; the grid displaces a plane with `MeshStandardMaterial`
  (metalness 1). Molten = emissive orange + low roughness; cooling =
  emissive fades out, roughness rises, a specular glint sweeps across
  as it turns silver. This is the money surface: it looks like you
  could touch it.
- **The water is a displaced reflective plane** — the 32×16 wave sim
  moves its vertices, `RoomEnvironment` reflections carry the candle.
- **The candle is geometry**: wax cylinder with drip detail, flame as an
  additive flickering billboard, ember motes as additive `THREE.Points`
  drifting upward, and a flickering warm `PointLight` that is the
  scene's only true light.
- **Spoon** = lathed brass bowl + handle; **basin** = hammered copper
  lathe ring. Both standard materials, env-lit.
- Grain/vignette/scanlines stay as cheap CSS overlay passes on top of
  the WebGL canvas; DOM exists *only* for text UI (Fraktur headings,
  brass plates, cards) styled as part of the woodcut world.

Fallback: if WebGL is unavailable, a 2D canvas renderer paints the same
sim (party insurance; also what the dev preview uses headlessly).

---

## 1. The world

A top-down view of one **Tisch**: walnut-dark wood (procedural grain:
layered sine-noise streaks, not an image), a beeswax candle at the left
edge with an animated flame (4–6 layered flame shapes + light radius
flicker), drifting ember motes, a brass **Zinnlöffel** (the spoon,
slightly convex) resting over the flame, and at the bottom a hammered
copper **Wassergefäß** — a basin of near-black water that reflects the
candle as a wobbling gold streak.

**Lighting is the whole look.** One light source: the candle. Everything
is a warm pool of amber (radial gradient, flickering radius ±4%, slow
noise on intensity) inside a deep vignette that eats the corners of the
screen. When the oracle wakes, a second cold light appears — a cyan
scanline that belongs to no fire in the room. Warm-vs-cold is the game's
entire color story.

Palette (tokens, used by nothing else):

| Token | Hex | Use |
|---|---|---|
| `walnut` | `#171008` | table base, screen edges |
| `ember` | `#ff7a1a` | flame, molten core, gauge |
| `molten-hot` | `#ffd9a0` | inner glow of liquid tin |
| `tin` | `#b8bcc4` | solid tin, with `#4a5b78` cold rim light |
| `wasser` | `#061418` | basin water, teal-black |
| `scan-cyan` | `#37f0d4` | oracle UI, bounding boxes |
| `parchment` | `#e8d9b0` | fortune card, brass text |
| `mist` | `#8a7f6d` | smoke, steam, disabled text |

Type: **UnifrakturCook** (display — it drips when it should),
**EB Garamond** (fortunes, italic for prophecy), and raw `ui-monospace`
for the oracle terminal (the one deliberately un-beautiful element —
it's a machine talking, and it should look like one).

Film grain: a subtle animated noise overlay (2–3 % alpha, regenerated
every ~120 ms) + scanline shimmer only during oracle scenes. This sells
"old film of a German séance" for free.

---

## 2. The loop (one guest, ~75 seconds)

States flow strictly forward; every transition is animated (400–700 ms
eased). The only global buttons are drawn *into the scene* (brass
plates on the table edge), never floating web buttons.

```
TITEL → FIGUR WÄHLEN → SCHMELZEN → GUSS → ERSTARREN → ORAKEL → DEUTUNG → (NÄCHSTER GAST ↩)
```

### 2.1 TITEL
Dark table, candle already burning. The title **ZINN·ORAKEL 2000**
assembles in Fraktur — letters pour in like molten metal (each glyph
fades in with an orange→silver gradient sweep and a soft *plink*).
Subtitle in Garamond italic: *"Schmelze. Gieße. Erkenne dein Schicksal."*
Every ~7 s a cyan scanline glitch passes through the title for 90 ms —
the first hint that something digital haunts this ritual. One brass
plate: **SPIEL BEGINNEN**. Below, a smaller plate leads to the
**ORAKEL-BUCH** (tonight's ledger).

### 2.2 FIGUR WÄHLEN
"Such dir dein Schicksalszinn aus." A velvet tray slides in with four
Zinnfiguren: **Schwein, Herz, Anker, Kugel**. Purely cosmetic (physics
identical — that's honest alchemy), but each is a hand-drawn silver
woodcut glyph, and picking one is the ritual's first stake. Drag the
figure into the spoon; it settles with a clink, the tray slides away.

### 2.3 SCHMELZEN (the toy)
The scene's core toy. The candle's flame leans toward the spoon and
grows. **Press and hold your thumb on the figure** — it's your hand
holding it over the flame. A brass thermometer on the left edge rises:
`ZINN · 232°C` marked with a scratch. Rising heat cue stack:

- figure starts to shimmer (specular glint noise),
- at ~150°C it **wobbles** (surface vertices jitter, first *gloop*),
- at 232°C the shape **collapses into liquid**: the solid is replaced by
  a ~240-particle position-based blob (GOO school: cohesion before
  prediction, particles *slightly* lighter than reality) glowing
  molten-orange, held in the spoon's convex dish, wobbling with surface
  tension. Tiny sparks ping off. A sub-bass rumble rises under the
  crackle.

Release early and it cools back a few degrees — the gauge needle
springs back, the surface stiffens. You can tease it. When fully
molten, the brass plate flips: **GIESSEN**.

### 2.4 GUSS (the drama)
Drag the spoon toward the basin — the spoon tilts with your drag
angle. Molten tin pours in a glowing segmented stream: particles leave
the spoon under gravity, hit the dark water with a bright sizzle, white
steam bursts (particle plume), the water surface ripples (cheap 2D wave
grid on the basin — 32×16 cells, gorgeous and fast), and the metal
particles splash, sink, and swirl. The candle light reflects in the
ripples. If the pour is fast the blob splatters wider — pour speed and
tilt genuinely shape the result, so the *player* authors their fate.

### 2.5 ERSTARREN (the hush)
The beat everyone remembers: the kitchen goes quiet. Particles cool at
slightly different rates — each one crystallizes individually, color
lerping molten-orange → matte tin-silver with a single specular glint
as it flips, each with a tiny metallic *tink* (pentatonic, so the
cooling blob accidentally plays a little melody). Steam wisps fade.
Water settles. 3–4 seconds of deliberate calm. Then the plate flips:
**DAS ORAKEL ERWACHT**.

### 2.6 ORAKEL (the theater)
All candlelight dims to 30 %. Cold cyan wakes up. A scanline sweeps the
basin while a monospace terminal types at the bottom:

```
ORAKEL 2000 // DEUTUNGSNETZ v0.3 (12 KLASSEN)
ANALYSE: ▓▓▓▓▓▓░░░░  FORMFITTED…
KANDIDAT: KRONE 11% → MOND 9% → SCHWEIN 8%
```

A bounding box flickers around the blob, label cycling through
candidates, confidence numbers that visibly don't sum to 100 (they
never did — machines dream). Halfway through, the Wahrsagerin's face
materializes for ~600 ms out of noise: **das bleicherne Auge** — a pale
moon-face glyph that glitches and stutters (3-frame jitter), then
dissolves. The real model's sampled prediction WINS with a minor-chord
swell, the box locks with a *clack*, and the screen exhales.

### 2.7 DEUTUNG (the payoff)
A parchment card slides up, wax-sealed. On it:

- The figure name in Fraktur: **DIE KRONE**
- A ghost overlay: the oracle shows you **the doodle it thinks it
  sees** — the figure's hand-cut stroke glyph (we bundle a hand-authored
  woodcut-style polyline per class, shared with the ledger and tray), drawn in cyan over your
  actual tin blob at 40 % alpha. This is the money shot: your amorphous
  blob + its imagined crown, and you *see* the hallucination.
- The fortune, Garamond italic, German first:
  *"Die Krone! Das Jahr kürt dich. Was du anpackst, gerät in gute Hände —
  und die anderen Hände applaudieren."*
- English subtitle, smaller, mist color.
- **Das Orakel murmelt:** — the glitch persona's deadpan one-liner
  ("confidence: elf Prozent. Ich bin mir fast sicher. Zinn lügt nie.").

Plates: **NOCHMAL GIESSEN** and **NÄCHSTER GAST**.

### 2.8 ORAKEL-BUCH (the party keepsake)
Between rounds / from the title, a leather book page lists tonight's
table: each guest row = figure glyph + name + fortune + timestamp.
Footer tallies the evening ("3 Gäste · 2× Schwein, 1× Mond — das
Schwein liegt vorn, klassisch."). Names are entered on a wooden name
tag (custom on-screen woodcut keyboard? No — a single styled text
field, this is the one place we allow typing, styled as brass engraving;
party guests are identified by first name or insult).

---

## 2.9 DIE TRADITION & DAS DEUTUNGSBUCH (info screens)

Two deep screens, reached from brass plates on the title, both styled
as pages of the same book (parchment, woodcut ornament border):

- **DIE TRADITION** — the about page. Short history of Bleigießen
  (Roman antimony-lead divination → Silvester folk ritual → lead
  banned, Zinn takes over), what the game is, credits, and — crucially
  — **how the oracle works, honestly**: a tiny neural network (12
  classes, ~40k parameters) trained on human doodles, running entirely
  on the phone, confidently hallucinating over your tin blob. "Das
  Netzwerk ist klein, aber es träumt groß." Include the actual current
  weights size + class list.
- **DAS DEUTUNGSBUCH** — the class gallery. All 12 figures, each with
  its hand-cut glyph, Fraktur name, traditional meaning, the full DE
  fortune + EN translation. Scrolling IS allowed inside this book page
  (it's a book, not the table).

## 3. German iconography (the texture of the thing)

The German-ness must be *material*, not a costume:

- **Woodcut ornament borders** on every book page / card: a repeating
  border of Eichenlaub (oak leaves) and Raute (Bavarian lozenge)
  carved from a single canvas-drawn tile — dark parchment cut-lines,
  not stock clip-art.
- Fraktur for every display word; small-caps Garamond for structure;
  the oracle terminal alone is monospace because *it* isn't German,
  it's a machine.
- Color tokens stay candlelit — no blue-white "German flag" clichés;
  the Germany here is Gasthaus-dark, brass, wax, wood.
- Little touches: the thermometer is engraved "ZINN · SCHMELZPUNKT
  232°C", the basin rim shows hammer marks, the fortune card carries a
  wax seal, the ledger's footer tally speaks in party German ("Das
  Schwein liegt vorn, klassisch.").
- Umlauts everywhere, unapologetically: Gießen, Deutung, Wahrsagerin,
  Nachbarin — the UI is German-first with quiet English subtitles.

## 4. Game feel (non-negotiables)

- **Every touch does three things**: something moves, something sounds,
  something glows. No silent, static taps.
- Haptics: `navigator.vibrate` — soft at melt threshold, rattle on
  pour, single tick per particle-freeze burst, *thunk* on box lock.
- All motion eased (`easeOutCubic` in, `easeInOutQuad` between states);
  nothing linear, nothing instant.
- 60 fps target: particle cap ~600, water grid 32×16, all Canvas 2D,
  pre-rendered static art (spoon, basin, candle body) to offscreen
  canvases once at boot.
- Portrait 9:16 canvas scaled to any phone; touch targets ≥ 64 px.
- The frame loop degrades gracefully: if frame delta > 40 ms twice,
  halve particle count, never stutter through the pour.

## 5. Audio (all synthesized, WebAudio)

- **Der Dreivierteltakt**: quiet 3/4 Ländler loop — oom (tuba-ish sine,
  root on beat 1) · pah-pah (soft triangle chords, beats 2–3), melody
  on a Karplus-Strong pluck (sounds like a Zither — very German, zero
  assets). ~72 bpm, D minor modal. Ducks to 30 % during ORAKEL, swells
  into the DEUTUNG chord.
- Crackle while heating (filtered noise pops, density rises with
  temperature), gloop wobble (sine warble), pour sizzle (bandpassed
  noise + steam hiss), freeze pings (pentatonic metallic tinks),
  reveal: D-minor swell + sparkle arpeggio, glitch bleeps during scan.
- One master gain, mute toggle as a little bell icon, persisted to
  localStorage. Nothing plays before the first gesture.

## 6. What the oracle actually is

A ~120 KB CNN trained on 12 Quick-Draw classes, bundled into the
site as JSON weights, executed by a 100-line pure-JS forward pass. Fed a
poured tin blob, it is *confidently, gloriously wrong* — and that is the
game: the oracle is a real machine dreaming over candlelight. Top-k
sampling with a temperature parameter guarantees two guests never hear
the same fortune twice when the model hedges.

## 7. Anti-vision (what we refuse)

No menu bars, no cards-in-a-grid, no shadows-of-bootstrap, no emoji,
no stock-icon buttons, no white backgrounds, no scrolling, no "Settings"
screen (a bell mute + that's it), no tutorial screens (the scene
teaches: the thermometer shows 232°C, the candle points at the spoon,
the blob is warm — you'll hold it).
