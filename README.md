# THE LOST SIGNAL

**Some signals are never meant to be found.**

A cinematic first-person mystery game that runs in the browser. You play a lone investigator entering an abandoned communications facility after receiving a transmission that should have been impossible. Restore the equipment, decode the signal, and connect the evidence before the story notices you are there.

[![CI](https://github.com/RizkyPutraIchfiandra/THE_LOST_SIGNAL_OPENCODE_PACK/actions/workflows/ci.yml/badge.svg)](https://github.com/RizkyPutraIchfiandra/THE_LOST_SIGNAL_OPENCODE_PACK/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Three.js](https://img.shields.io/badge/three.js-0.187.0-black.svg?logo=three.js&logoColor=white)](https://threejs.org)
[![Vite](https://img.shields.io/badge/vite-8.4.0-646CFF.svg?logo=vite&logoColor=white)](https://vite.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.0.2-3178C6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org)

## Play it now

**[the-lost-signal.vercel.app](https://the-lost-signal.vercel.app)** — no install required, desktop browser with WebGL2.

## Overview

| | |
|---|---|
| **Genre** | First-person exploration, environmental puzzle, narrative adventure |
| **Platform** | Desktop browsers with WebGL2 |
| **Mode** | Single player, chapter based |
| **Playtime** | Chapter 1 runs 15â€“25 minutes |
| **Status** | Chapter 1 vertical slice is playable end to end |

The design pillars are investigation over combat, fair puzzles with no soft locks, environmental storytelling, restrained atmosphere, and performance first.

## Features

- First-person movement, mouse look, collision and interaction prompts.
- Three distinct puzzles: fuse routing, receiver tuning, and transmission-to-archive matching.
- Evidence journal with a connection board, story flags and objective tracker.
- Layered procedural ambience with positional one-shot effects, plus recorded logs with synced transcripts.
- Chapter progress and preference saves, with Continue and New Game.
- Pause menu with master, room-tone and effects volume, mute and mouse sensitivity.
- Accessibility: subtitles and transcripts for essential audio, keyboard-driven menus, clues never rely on colour alone.

## Tech stack

- **Three.js** for rendering, custom procedural textures and baked static shadows.
- **TypeScript** in strict mode, no framework.
- **Vite** for development and production bundling.
- **Vitest** for the 168 unit tests that cover puzzles, saves, layout and narrative contracts.

## Getting started

Requires Node 20.19+ (tested on 24.21.0) and a browser with WebGL2.

```bash
npm install
npm run dev        # http://localhost:5173
```

Open `?debug=1` on the URL for frame percentiles, draw calls, triangles, current zone, power state and flags.

### Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Development server with hot reload |
| `npm run build` | Strict typecheck plus production bundle in `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest unit suite |
| `npm run voice` | Regenerate recorded logs from the narrative file |

### Controls

| Input | Action |
|---|---|
| `WASD` | Move |
| Mouse | Look |
| `E` | Interact or listen |
| `Tab` | Evidence journal |
| `Esc` | Pause, or back out of settings |

## Project structure

```text
src/
  app/          boot sequence and application wiring
  content/      chapter data: rooms, props, narrative, voice lines
  core/         shared runtime utilities
  rendering/    renderer, world building, textures, post effects
  player/       movement, collision and view configuration
  interaction/  interactable registry and prompts
  puzzles/      fuse routing, tuning, archive matching
  evidence/     journal, connection board and progress
  audio/        buses, ambience and effects
  persistence/  versioned save data
  ui/           HUD, journal and settings panels
tests/          168 unit tests across 17 files
docs/           requirements, architecture, story bible, quality checklists
```

## Status and roadmap

Chapter 1 is complete: reception, connecting corridor, control room, equipment bay and archive from a single data file, ending with the callsign reveal and end card.

Not built yet: Chapters 2â€“4 and any ending branch.

The measured budget at 1280Ã—720 is about 160 draw calls and 8.3k triangles at spawn, dropping to about 70 calls and 4.8k triangles inside the control room, holding 55â€“60 fps on the authoring machine.

## Known limitations

- If the browser refuses pointer lock, the game returns to PAUSED with a note. Click Resume again.
- Saves are per browser profile. Clearing site data removes them.
- No camera shake or head bob, so there is no reduced-shake toggle.

## Documentation

- [`docs/requirements/MVP_REQUIREMENTS.md`](docs/requirements/MVP_REQUIREMENTS.md) â€” feature requirements and acceptance criteria
- [`docs/architecture/TECHNICAL_DESIGN.md`](docs/architecture/TECHNICAL_DESIGN.md) â€” system design and module contracts
- [`docs/story/STORY_BIBLE.md`](docs/story/STORY_BIBLE.md) â€” narrative outline and story rules
- [`docs/quality/PLAYTEST_CHECKLIST.md`](docs/quality/PLAYTEST_CHECKLIST.md) â€” manual playtest checklist
- [`ASSET_CREDITS.md`](ASSET_CREDITS.md) â€” model and texture attribution

## License

Released under the [MIT License](LICENSE).
