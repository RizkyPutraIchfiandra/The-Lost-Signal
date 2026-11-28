# Technical Design

## Suggested stack
TypeScript strict mode, Vite, Three.js, lightweight test runner (Vitest recommended), Web Audio API, LocalStorage for MVP. Select dependencies only after repository audit.

## Module boundaries
- `core`: bootstrap, lifecycle, game loop, event types
- `rendering`: renderer, scene, camera, lighting
- `player`: input, controller, collision
- `interactions`: raycasting, interactable interface
- `puzzles`: puzzle state, pure validation
- `evidence`: records, journal, connection logic
- `narrative`: story data, dialogue, flags, chapter flow
- `audio`: sound manager, ambience, playback and subtitle events
- `ui`: menus, prompt, journal, puzzle panels, subtitles
- `persistence`: schema, validation, save/load/migration

## Architecture principles
Use explicit interfaces, typed events or a small state/action pattern, and composition. Avoid a giant central file and avoid unnecessary framework layers. Scene/UI code must not own puzzle validation. Story content should be data. Save data is untrusted input and validated.

## 3D
Single renderer and active scene; perspective camera. Cap pixel ratio. Use modest real-time shadows; consider baked/static techniques. Use fog carefully. Dispose resources/listeners. Lazy-load if future chapters grow.

## Tests
Unit tests for puzzle validators, evidence connections, save-schema validation, and state transitions. Integration/manual test for complete chapter progression and browser interactions.

## Asset policy
Use placeholder geometry before custom assets. Track sources and licenses in `ASSET_CREDITS.md`. Do not use unlicensed assets. Keep downloads and texture sizes reasonable.

## Build gates
Typecheck, unit tests, lint if configured, production build. Browser smoke test and manual playtest are required before claiming the vertical slice is playable.
