# THE LOST SIGNAL — OpenCode CLI Project Pack

A browser-based cinematic first-person 3D mystery puzzle game, developed with OpenCode CLI.

## Getting started
1. Extract this folder.
2. Open a terminal in this project root.
3. Start OpenCode (`opencode`).
4. Select your configured DeepSeek V4.1 Flash model.
5. Send Prompt 00 from `PROMPTS.md` before asking it to code.
6. Review its plan. Then proceed one milestone at a time.

## Local development
Requires Node 20.19+ (tested on 24.21.0) and a browser with WebGL2.

```
npm install
npm run dev        # http://localhost:5173
npm run typecheck  # tsc --noEmit, strict
npm test           # vitest run
npm run build      # typecheck + production bundle in dist/
npm run preview    # serve the production build
```

On this machine `npm` resolves to a 0-byte stub in `C:\Windows\System32`, so call the real
binary explicitly or fix `PATH` order:

```
& "C:\Program Files\nodejs\npm.cmd" install
& "C:\Program Files\nodejs\npm.cmd" run dev
```

## Current status
Chapter 1 vertical slice is playable from the opening transmission to the end card: reception,
connecting corridor, control room, equipment bay and archive from one data file, three puzzles,
evidence journal with connection board, story flags, audio logs with recorded voice and
transcripts, objective tracker, and a callsign reveal gated on all four documented objectives.

Working: WASD movement, mouse look under pointer lock, collision, Esc pause, Tab journal, E
interact, fuse routing, receiver tuning, archive matching, evidence collection and linking,
versioned evidence and chapter-progress saves, Continue/New Game on the opening screen, master /
room-tone / effects volume plus mute and mouse sensitivity in the pause menu, layered procedural
ambience with positional one-shot effects, recorded log playback with transcript line
highlighting, window resize, WebGL2 and context-loss fallbacks.

Recorded voice: `public/audio/*.mp3` is generated from `src/content/chapter1/narrative.ts` by
`npm run voice` (Windows speech synthesis plus ffmpeg; regeneration needs Node 23.6+ because the
script imports TypeScript directly). Nothing is downloaded. The transcripts in the panels carry
the same information if audio is blocked or muted.

Presentation: dark industrial palette with a cool key light and warm practicals, emissive
fixtures, screens and wayfinding signs, procedural albedo/roughness/normal textures projected at a
fixed world scale, and a centred reticle that reacts to a valid target. Rooms use 3.8 m walls,
door jambs, ceiling ribs and dressed props (waiting area, reception counter, corridor services,
control consoles, switchgear, archive shelving) built from the same data file. Repeated boxes are
merged per material and cast shadows only where a light actually needs them; static shadow maps
are baked once at start-up and every clue glows as a small bead above its surface. Room tone ducks
under recorded voice lines, and the HUD shows the current zone, objectives and evidence toasts.

The measured budget at 1280x720 is about 160 draw calls and 8.3k triangles at spawn, falling to
about 70 calls / 4.8k triangles inside the control room, holding 55-60 fps on the authoring
machine.

Not built yet: Chapters 2–4, credits beyond the Chapter 1 end card, and any ending branch.
Chapter 1 ends with the reveal and the end card.

Controls: `WASD` move, mouse look, `E` interact or listen, `Tab` journal, `Esc` pause or back
out of settings. Add `?debug=1` for frame percentiles, draw calls, triangles, mode, zone,
position, power, evidence count and flags.

Manual check: `docs/quality/PLAYTEST_CHECKLIST.md`.

Known limitation: if the browser refuses pointer lock, the game returns to PAUSED with a note;
click Resume again. Saves are per browser profile. New Game on the opening screen clears chapter
progress but keeps the volume preference, and clearing site data removes everything. The camera has
no shake or head bob, so there is no reduced-shake toggle.

## Project quality strategy
This pack is designed to improve output quality across models by requiring:
- explicit project instructions (`AGENTS.md`)
- small milestones and plans
- requirements and acceptance criteria
- modular architecture
- typechecking, tests, build, and browser checks
- independent code review
- no claims of test success without actual command output

No prompt guarantees Claude/Astra-level results from any model. This workflow helps reduce avoidable errors and improves consistency.

## Files
- `PROJECT_BRIEF.md`: concept, creative direction, scope
- `AGENTS.md`: persistent instructions for OpenCode
- `PROMPTS.md`: staged prompts to copy into OpenCode
- `MODEL_WORKFLOW.md`: model and quality workflow
- `docs/requirements/`: feature requirements
- `docs/architecture/`: architecture and system design
- `docs/story/`: narrative outline and story rules
- `docs/quality/`: acceptance checklist
- `opencode.json`: minimal project configuration template

## Scope guard
The MVP is Chapter 1 only: compact environment, first-person movement, interactions, three puzzles, evidence journal/connection, narrative reveal, settings, persistence, and a playable browser build. Chapters 2–4 are outlined but not built until MVP is stable.
