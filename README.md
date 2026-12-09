<p align="center">
  <img src="docs/media/banner.svg" alt="The Lost Signal — a first-person mystery in an abandoned communications facility" width="100%">
</p>

<p align="center">
  <a href="https://the-lost-signal.vercel.app"><img src="https://img.shields.io/badge/%E2%96%B6_PLAY_NOW-in_browser-ffb347?style=for-the-badge&labelColor=1a1a1a" alt="Play in browser"></a>
</p>

<p align="center">
  <a href="https://github.com/RizkyPutraIchfiandra/THE_LOST_SIGNAL_OPENCODE_PACK/actions/workflows/ci.yml"><img src="https://github.com/RizkyPutraIchfiandra/THE_LOST_SIGNAL_OPENCODE_PACK/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/badge/tests-168_passing-2f6f57?style=flat-square&labelColor=161a1c" alt="Tests">
  <img src="https://img.shields.io/badge/license-MIT-ffb347?style=flat-square&labelColor=161a1c" alt="License">
  <img src="https://img.shields.io/badge/three.js-0.187-000000?style=flat-square&labelColor=161a1c&logo=three.js&logoColor=white" alt="Three.js">
  <img src="https://img.shields.io/badge/vite-8.4-646CFF?style=flat-square&labelColor=161a1c&logo=vite&logoColor=white" alt="Vite">
  <img src="https://img.shields.io/badge/TypeScript-7.0-3178C6?style=flat-square&labelColor=161a1c&logo=typescript&logoColor=white" alt="TypeScript">
</p>

<p align="center">
  <sub><b>A cinematic first-person mystery for the browser.</b><br>
  Restore the equipment, decode the transmission, and connect the evidence<br>
  before the story notices you are there.</sub>
</p>

---

## The hook

A lone investigator walks into an abandoned communications facility after receiving a radio transmission that should have been impossible. The building is officially decommissioned. The equipment is dead. And yet the signal repeats, carrying a short sequence of numbers and a phrase addressed to you.

Inside, staff records describe a station that studied anomalous transmissions. The final recordings contradict the official closure report.

> **Chapter 1 is playable end to end** — reception, corridor, control room, equipment bay and archive, closed by a reveal that uses your callsign.

## What you actually do

You do not shoot anything. You observe, deduce and experiment.

| Puzzle | What it asks |
|:--|:--|
| **Fuse routing** | Restore limited power by tracing a live path through the switchgear |
| **Receiver tuning** | Bring a dead receiver back into range on the correct frequency |
| **Archive matching** | Match a captured transmission against the station's log archive |

Every clue is discoverable, every failure gives feedback, and there are no soft locks.

## Features

| Area | Detail |
|:--|:--|
| **Movement** | First-person walk and mouse look under pointer lock, collision, centred reticle that reacts to valid targets |
| **Investigation** | Evidence journal with a connection board, story flags, objective tracker |
| **Narrative** | Audio logs with synced transcript highlighting, room tone that ducks under recorded voice |
| **Atmosphere** | Layered procedural ambience, positional one-shot effects, emissive fixtures, projected procedural textures |
| **Persistence** | Versioned chapter-progress and preference saves, Continue / New Game |
| **Settings** | Master, room-tone and effects volume, mute, mouse sensitivity |
| **Accessibility** | Full transcripts for essential audio, keyboard-driven menus, clues never rely on colour alone |
| **Diagnostics** | `?debug=1` shows frame percentiles, draw calls, triangles, zone, power and flags |

## Tech stack

| Layer | Choice |
|:--|:--|
| Rendering | **Three.js** 0.187 — custom world builder, procedural albedo/roughness/normal textures, baked static shadows |
| Language | **TypeScript** in strict mode, no UI framework |
| Build | **Vite** 8 |
| Tests | **Vitest** 5 — 168 unit tests across 17 files |
| Deploy | **Vercel**, production build from `main` on every push |

## Architecture

```mermaid
flowchart TD
    Boot[app · boot + frame loop] --> Renderer[rendering · world, textures, postfx]
    Content[content · rooms, props, narrative] --> Renderer
    Content --> Puzzles
    Boot --> Player[player · movement, collision]
    Player --> Interaction[interaction · prompts]
    Interaction --> Puzzles[puzzles · fuse, tuning, archive]
    Puzzles --> Evidence[evidence · journal, board]
    Evidence --> Save[persistence · versioned saves]
    Evidence --> UI[ui · HUD, journal, settings]
    Renderer --> Audio[audio · ambience, effects]
```

```text
src/
├── app/          boot sequence, capability checks, frame loop
├── content/      the single chapter data file: rooms, props, narrative, voice
├── rendering/    renderer, world builder, procedural textures, post effects
├── player/       movement, collision, view configuration
├── interaction/  interactable registry and prompts
├── puzzles/      fuse routing, receiver tuning, archive matching
├── evidence/     journal, connection board, progress
├── audio/        buses, ambience, one-shot effects
├── persistence/  versioned save data
└── ui/           HUD, journal and settings panels
```

## Getting started

```bash
npm install
npm run dev        # http://localhost:5173
```

Requires **Node 20.19+** (tested on 24.21.0) and a desktop browser with **WebGL2**.

| Command | Purpose |
|:--|:--|
| `npm run dev` | Development server with hot reload |
| `npm run build` | Strict typecheck and production bundle in `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest unit suite |
| `npm run voice` | Regenerate recorded logs from the narrative file |

## Controls

| Input | Action |
|:--|:--|
| `WASD` | Move |
| Mouse | Look |
| `E` | Interact or listen |
| `Tab` | Evidence journal |
| `Esc` | Pause, or back out of settings |

## Performance

Measured at 1280×720 on the authoring machine:

| Scene | Draw calls | Triangles | Frame rate |
|:--|--:|--:|--:|
| Spawn | ~160 | ~8.3k | 55–60 fps |
| Control room | ~70 | ~4.8k | 55–60 fps |

Repeated boxes are merged per material, shadows are limited to lights that need them, and static shadow maps are baked once at start-up.

## Roadmap

- [x] **Chapter 1 — The Arrival** — reception, corridor, control room, equipment bay, archive, callsign reveal
- [ ] **Chapter 2 — The Frequency** — waveform, timestamp and frequency puzzles
- [ ] **Chapter 3 — The Echo** — staff quarters and the sealed research room
- [ ] **Chapter 4 — The Source** — transmitter chamber and ending branches

## Known limitations

- If the browser refuses pointer lock, the game returns to `PAUSED` with a note — click Resume again.
- Saves are per browser profile; clearing site data removes them.
- No camera shake or head bob, so there is no reduced-shake toggle.

## Documentation

| Document | Contents |
|:--|:--|
| [`docs/requirements/MVP_REQUIREMENTS.md`](docs/requirements/MVP_REQUIREMENTS.md) | Feature requirements and acceptance criteria |
| [`docs/architecture/TECHNICAL_DESIGN.md`](docs/architecture/TECHNICAL_DESIGN.md) | System design and module contracts |
| [`docs/story/STORY_BIBLE.md`](docs/story/STORY_BIBLE.md) | Narrative outline and story rules |
| [`docs/quality/PLAYTEST_CHECKLIST.md`](docs/quality/PLAYTEST_CHECKLIST.md) | Manual playtest checklist |

## Assets and license

Third-party models and textures, with attribution, are listed in [`ASSET_CREDITS.md`](ASSET_CREDITS.md).

Code is released under the [MIT License](LICENSE).

<p align="center"><sub>Some signals are never meant to be found.</sub></p>
