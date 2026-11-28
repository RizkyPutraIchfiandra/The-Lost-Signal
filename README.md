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
M1 and M2 are implemented: modular renderer, world, camera, focus machine, first-person
controller with delta-time movement and wall sliding, pause, journal placeholder, and a
`?debug=1` overlay reporting frame percentiles, draw calls, triangles, mode and position.

Working: WASD movement, mouse look under pointer lock, collision against room walls and props,
Esc pause with resume, Tab journal toggle, E interact intent (no targets yet, so it only records),
window resize, WebGL2 and context-loss fallbacks.

Not built yet: interaction targets, puzzles, evidence, narrative, audio, saves. The game cannot
be completed, and nothing here should be described as a playable chapter.

Controls: `WASD` move, mouse look, `E` interact, `Tab` journal, `Esc` pause.

Known limitation: if the browser refuses pointer lock, the game stays in playing mode with
keyboard movement but no mouse look, and there is no user-facing message for that case yet.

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
