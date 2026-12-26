# Wonderlings jungle revamp: characters, animation and physics (2026-10-16)

Branch: `feat/jungle-revamp`, from `feat/research-roadmap`.

## Introduction

**Problem.** Tyler's character and design data was never applied. The app has one generic mascot (Pip),
eight abstract "Wonderling" creatures, emoji-like pieces, tween-only motion and a pastel card map. His spec
describes a jungle world with 10 named animal companions, a timed animation-trigger system, colour
palettes by age and animation preferences by age.

**Source data** (copies of the Personal Vault files, found in `E:\source\repos\Apps\_ideas\`):

- `BrainBuddies/BrainBuddies-spec.txt`: the 10 animals, personalities, animation themes, voice profiles,
  animation states with durations, the jungle environment layers and per-animal props.
- `BrainBuddies/color-preferences-by-age.txt`: top 10 colours and animation preferences per age band.
- `BrainBuddies/design-and-animation.txt` and `design-references/*`: vocabulary and an animation brief.

**Objective.** Replace the game's look, characters, motion and feel with Tyler's jungle design. Keep
the learning engine (skill graph, mastery tracking, hints, CPA tiers), accessibility and privacy intact.

**Done is measured by:** every gate below green, and a real-browser play-through where each region is
hosted by its animal, every animation state fires at the spec's duration, and pieces move with physics.

## The cast (from the spec, mapped onto Wonderlings' math)

Wonderlings teaches K-2 math, so the math mentor leads, and the other animals each take the part of the
game that matches their personality in the spec.

| Animal (spec name) | Spec role and personality | Part in Wonderlings | Signature motion (spec) |
|---|---|---|---|
| **Newton the Elephant** | Math mentor, patient teacher, graduation cap | Host of the whole game: world map, warm-up, hints. Counts with his trunk (superseded 2026-12-10: no companion; Newton guides Clean-Up Creek only, the narrator speaks map and story lines, the place's own animal gives hints) | Slow, thoughtful sway; trunk points and counts; cap adjust to celebrate |
| **Beaker the Monkey** | Curious scientist, goggles and lab coat | Guide of **Banana Grove** (was Number Meadow): counting and comparing | Bouncing, swinging on a vine, discovery gestures |
| **Rhythm the Frog** | Pond musician, hops between lily pads | Guide of **Lily Pond** (was Fact Forest): make ten and adding, hops on the number line | Hopping, dancing to a beat |
| **Atlas the Gorilla** | Gentle giant, careful strength | Guide of **Tower Cliffs** (was Place Valley): stacks bamboo bundles of ten | Powerful but careful lifting and stacking |
| **Pixel the Chameleon** | Problem solver, changes colour | Guide of **Seesaw River** (was Balance Bay): equality. Turns one colour on both sides when they balance | Colour change, head tilt, curling tail |
| **Palette the Toucan** | Artist, paint-splattered beak | Host of **Free play** (superseded 2026-12-10: Palette guides Toucan Treetops only; free play shows toy blocks) | Graceful flight, paint flourishes |
| **Zen the Sloth** | Calm meditation guide | Appears in calm mode and offers a slow breath after a third miss (superseded 2026-12-10: Zen guides Hammock Hollow only; the place's own animal offers the breath) | Slow, meditative hang and breath |
| **Echo the Parrot** | Social communicator, repeats words | Reads the prompt again ("Say it again"); shows the words in a bubble while audio is off (superseded 2026-12-10: Echo guides Parrot Perch, position words, only) | Wing gestures, head bob |
| **Sage the Jaguar** | Storyteller with reading glasses | Tells each region's opening story; hosts the grown-ups' play-together cards (superseded 2026-12-10: Sage guides Jaguar Rocks only; the narrator tells the stories and the grown-ups' hub shows a gear) | Prowl, dramatic storyteller poses |
| **Journey the Butterfly** | Celebrates milestones as growth | Flies in for the biggest celebration, when a skill is mastered (superseded 2026-12-10: Journey guides Butterfly Meadow only; the place's own animal celebrates) | Floating, wing flap cycle |

The collection becomes **Jungle Friends**: all 10 animals, each with a friendship level earned only by
mastering skills (deterministic, never random). The earned ids already stored on devices keep working.

## Animation system (spec states and durations)

```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> Welcome: activity opens (2 s)
  Welcome --> Demonstrate: first item of a session (3 s)
  Demonstrate --> Idle
  Idle --> Celebrate1: correct after a hint (1.5 s)
  Idle --> Celebrate2: correct first try (2.5 s)
  Idle --> Celebrate3: skill mastered, confetti and the place's animal (3.5 s)
  Idle --> Encourage: first miss (2 s)
  Idle --> HintGesture: second miss (3 s)
  Idle --> Support: third miss, the place's animal offers a breath (4 s)
  Idle --> Attention: no touch for 30 s (2 s)
  Celebrate1 --> Idle
  Celebrate2 --> Idle
  Celebrate3 --> Idle
  Encourage --> Idle
  HintGesture --> Idle
  Support --> Idle
  Attention --> Idle
```

- **Idle:** a 2-second breathing loop, a blink every 3 to 4 seconds and an occasional personality
  gesture (Beaker scratches, Newton sways his trunk).
- **Rig:** every animal is a layered vector rig (body, head, eyes, mouth, limbs, tail or trunk) animated
  by keyframe clips through one state machine. This keeps it crisp at any size, free and offline.
- **Attention** is a gentle wave with no countdown shown, so it is not a timer.
- **Reduced motion or calm mode:** poses change without movement, and blinking continues.

## Physics

One fixed-step physics module (120 steps a second, deterministic, tested):

- **Drag:** a piece follows the finger through a spring, with squash and stretch from its velocity.
- **Drop:** a released piece falls under gravity into its slot and bounces once (restitution), then
  settles exactly on the slot, so grading and the screen-reader mirror never see a half-placed piece.
- **Frog hop:** a ballistic arc, one hop per tick, with a landing squash.
- **Seesaw:** a real lever. The beam's tilt comes from the torque of the weights on each side and is
  damped, so it wobbles and settles level when both sides match.
- **Bamboo towers:** ten units snap into a bundle with a springy jump; a bundle can be broken into ten.
- **Tap:** a wiggle (a damped spring on rotation), as the 3-5 animation preferences ask.
- **Reduced motion:** every motion jumps straight to its end state.

## Look (palette and motion, by age)

K-2 spans ages 5 to 8, so the base is the 3-5 palette with 6-9 accents:

| Use | Colours from Tyler's lists |
|---|---|
| Surfaces | Peach, Lavender, Mint Green, Sky Blue |
| Characters and pieces | Warm Orange, Lemon Yellow, Soft Purple, Coral Pink, Aqua |
| Accents (6-9) | Teal, Turquoise, Golden Yellow |

Text stays dark on these surfaces (WCAG AA). Meaning is still carried by shape and label, never by red
against green.

Motion follows the preferences: bouncy and slow-paced, sparkles and soft glows, waving and blinking, soft
pop-ups, confetti bursts, wiggle on tap, slide-in transitions, ambient particles, softly pulsing buttons,
character jump and spin reactions, sparkle-filling progress bars and parallax jungle layers (canopy, 6-frame
leaf sway, 4-phase sunbeams, 8-frame butterfly flap).

## Taken from the spec and left out (non-negotiables)

The spec is also a business plan. These parts conflict with Wonderlings' rules (free, no accounts, COPPA,
no streaks, no loot), so they are not built: the freemium tiers and in-app purchases, learning streaks and
streak counters, weekly challenges, push notifications, emailed analytics, cloud asset delivery,
the analytics pipeline and A/B testing, and the treasure-chest unlock. Friendship levels, journey maps and
offline parent-child activities fit the rules and are built.

## Work packages and order

```mermaid
flowchart TD
  P[This plan] --> C[P1 characters: rig, 10 animals, state machine]
  P --> F[P2 physics: springs, gravity, lever, hop]
  C --> R1[review + fix]
  F --> R2[review + fix]
  R1 & R2 --> M1[merge, gates]
  M1 --> W[P3 jungle world: palette, parallax, map, Jungle Friends, screens]
  M1 --> G[P4 game flow: guides in activities, states wired, new piece skins, copy]
  W --> R3[review + fix]
  G --> R4[review + fix]
  R3 & R4 --> M2[merge, full gate, Chrome play-through]
```

| Gate | Command |
|---|---|
| Types, unit tests, lint, build, size | `npm run verify` |
| Real browser, accessibility, privacy, snapshots | `npm run e2e` (Windows) and the Linux run in the Playwright Docker image |
| Godot story copy parity | `bash godot/tools/verify.sh` |
| Lighthouse | `npm run lhci` |
