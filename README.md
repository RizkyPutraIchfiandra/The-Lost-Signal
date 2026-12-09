<div align="center">

<img src="docs/media/banner.svg" alt="The Lost Signal — a first-person mystery in an abandoned communications facility" width="100%" />

<br />

<img src="docs/media/logo.svg" alt="The Lost Signal icon" width="96" />

# The Lost Signal

**Some signals are never meant to be found.**

A cinematic first-person mystery for the browser. Walk into an abandoned communications facility, restore its equipment, decode the transmission, and connect the evidence before the story notices you are there.

![CI](https://github.com/RizkyPutraIchfiandra/The-Lost-Signal/actions/workflows/ci.yml/badge.svg)
![Tests](https://img.shields.io/badge/Tests-168%20passing-2f6f57?logo=vitest&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-0.187-000000?logo=three.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-FFD600)

<br />

### [▶ Play in browser](https://the-lost-signal.vercel.app)

Desktop browser with WebGL2. No install, no account.

</div>

---

## What you can do

- **Explore a dead station:** reception, connecting corridor, control room, equipment bay and archive, all built from one chapter data file.
- **Restore the power:** trace a live path through the switchgear to bring the facility back online.
- **Tune the receiver:** find the correct frequency and pull the carrier out of the noise.
- **Match the evidence:** compare a captured header against the station's own archive log and connect the record.
- **Keep an investigation journal:** every clue lands on a connection board with story flags and a running objective tracker.
- **Listen to the logs:** recorded voice lines play with synced transcript highlighting, and the room tone ducks underneath them.
- **Pick up where you left off:** chapter progress and preferences save per browser profile, with Continue and New Game.
- **Tune the room:** master, room-tone and effects volume, mute, and mouse sensitivity in the pause menu.
- **See how it runs:** add `?debug=1` for frame percentiles, draw calls, triangles, current zone, power state and flags.

## Screens

<table>
  <tr>
    <td width="50%"><img src="docs/media/shot-title.png" alt="Opening screen with the incoming transmission and controls" /></td>
    <td width="50%"><img src="docs/media/shot-gameplay.png" alt="Reception area with the objective tracker and interaction reticle" /></td>
  </tr>
  <tr>
    <td><b>Opening transmission</b><br />Callsign assignment, controls and the first story beat before you move.</td>
    <td><b>Reception</b><br />Objective tracker, interaction reticle and the dressed waiting area.</td>
  </tr>
</table>

## Built with

| Technology | What it does here |
| --- | --- |
| [Three.js](https://threejs.org) 0.187 | Rendering, the custom world builder, and the static shadow maps baked once at start-up. |
| [TypeScript](https://www.typescriptlang.org) 7 | Strict-mode game code with no UI framework in the way. |
| [Vite](https://vite.dev) 8 | Development server and the production bundle in `dist/`. |
| Procedural materials | Albedo, roughness and normal maps generated at a fixed world scale instead of shipped textures. |
| Web Audio | Layered ambience, positional one-shot effects, and a room-tone bus that ducks under voice. |
| [Vitest](https://vitest.dev) 5 | 168 unit tests across 17 files covering puzzles, saves, layout and narrative contracts. |
| [Vercel](https://vercel.com) | Production build and hosting, redeployed on every push to `main`. |

## Getting started

### Prerequisites

- Node.js 20.19 or newer (tested on 24.21.0)
- A desktop browser with WebGL2

### 1. Install

```bash
npm install
```

### 2. Run it

```bash
npm run dev        # http://localhost:5173
```

Open `http://localhost:5173/?debug=1` to watch the runtime budget while you play.

### 3. Build a production bundle

```bash
npm run build      # strict typecheck, then vite build into dist/
npm run preview    # serve that bundle locally
```

### Controls

| Input | Action |
| --- | --- |
| `WASD` | Move |
| Mouse | Look |
| `E` | Interact or listen |
| `Tab` | Evidence journal |
| `Esc` | Pause, or back out of settings |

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
.
├── index.html                   Vite entry
├── src/
│   ├── app/                     boot sequence, capability checks, frame loop
│   ├── content/chapter1/        the single chapter data file: rooms, props, narrative
│   ├── rendering/               renderer, world builder, procedural textures, postfx
│   ├── player/                  movement, collision, view configuration
│   ├── interaction/             interactable registry and prompts
│   ├── puzzles/                 fuse routing, receiver tuning, archive matching
│   ├── evidence/                journal, connection board, progress
│   ├── audio/                   buses, ambience, one-shot effects
│   ├── persistence/             versioned save data
│   ├── ui/                      HUD, journal and settings panels
│   └── styles/                  base palette and layout
├── tests/                       168 unit tests across 17 files
├── docs/                        requirements, architecture, story, quality, media
└── scripts/                     asset fetch and voice generation
```

## Performance

Measured at 1280×720 on the authoring machine:

| Scene | Draw calls | Triangles | Frame rate |
| --- | --: | --: | --: |
| Spawn | ~160 | ~8.3k | 55–60 fps |
| Control room | ~70 | ~4.8k | 55–60 fps |

Repeated boxes are merged per material, shadows are limited to the lights that need them, and every static shadow map is baked once at start-up. Clues glow as a small bead above their surface instead of adding another light.

## Testing

The suite covers the puzzle rules, save versioning, collision, layout and narrative contracts, so a broken clue chain fails a test instead of a playtest.

```bash
npm run typecheck   # tsc --noEmit, strict
npm test            # vitest run
npm run build       # typecheck + production bundle
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Strict typecheck and production bundle into `dist/` |
| `npm run preview` | Serve the production bundle |
| `npm run typecheck` | Type check only |
| `npm test` | Run the Vitest unit suite |
| `npm run voice` | Regenerate the recorded logs from the narrative file |

## Roadmap

- [x] **Chapter 1 — The Arrival:** reception, corridor, control room, equipment bay, archive, callsign reveal
- [ ] **Chapter 2 — The Frequency:** waveform, timestamp and frequency puzzles
- [ ] **Chapter 3 — The Echo:** staff quarters and the sealed research room
- [ ] **Chapter 4 — The Source:** transmitter chamber and ending branches

## Known limitations

- If the browser refuses pointer lock, the game returns to `PAUSED` with a note. Click Resume again.
- Saves are per browser profile, so clearing site data removes them.
- There is no camera shake or head bob, so there is no reduced-shake toggle.

## Documentation

| Document | Contents |
| --- | --- |
| [`docs/requirements/MVP_REQUIREMENTS.md`](docs/requirements/MVP_REQUIREMENTS.md) | Feature requirements and acceptance criteria |
| [`docs/architecture/TECHNICAL_DESIGN.md`](docs/architecture/TECHNICAL_DESIGN.md) | System design and module contracts |
| [`docs/story/STORY_BIBLE.md`](docs/story/STORY_BIBLE.md) | Narrative outline and story rules |
| [`docs/quality/PLAYTEST_CHECKLIST.md`](docs/quality/PLAYTEST_CHECKLIST.md) | Manual playtest checklist |

Model and texture attribution lives in [`ASSET_CREDITS.md`](ASSET_CREDITS.md).

## License

[MIT](LICENSE)
