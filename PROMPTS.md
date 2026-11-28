# OpenCode Prompt Sequence — THE LOST SIGNAL

**Model:** use your configured DeepSeek V4.1 Flash for the first test.  
**Rule:** one prompt at a time; wait, inspect the diff and results, then proceed. Avoid asking the agent to build the entire game in one shot.

## Prompt 00 — Repository audit (NO EDITS)
Read `AGENTS.md`, `PROJECT_BRIEF.md`, and every relevant document under `docs/`. Inspect the repository and git status.

Do not modify, create, delete, or install anything yet.

Return:
1. Project state and file structure.
2. Any contradictions, missing requirements, or technical risks.
3. Proposed architecture and dependency choices.
4. MVP milestone plan with task dependencies.
5. What must be clarified versus what can safely be assumed.

Do not claim a file or feature exists unless you inspected it. Do not start coding.

## Prompt 01 — Requirements and implementation plan
Based on the audit, propose a detailed but achievable Chapter 1 plan. For each milestone provide goal, files/modules likely affected, dependencies, acceptance criteria, test strategy, and risks. Keep the MVP scope unchanged. You may create/update docs only after presenting the proposed changes and explaining them. Do not implement gameplay.

## Prompt 02 — Scaffold and baseline
Implement only the approved project scaffold: Vite, strict TypeScript, Three.js, test runner, scripts, folder structure, and basic application boot. First verify the current repository and avoid replacing existing work. Add a minimal scene that renders, resize handling, clear loading/error fallback, and README setup instructions. Run install only if needed and explain dependencies. Run typecheck, tests, and build. Report exact results.

## Prompt 03 — Rendering foundation and controller
Implement a modular game runtime: renderer, scene, camera, lifecycle, resize, capped pixel ratio, first-person controls, pointer-lock behavior, delta-time movement, and basic collision for the prototype. Keep code modular and test pure controller logic where possible. Controls: WASD, mouse look, E interact, Tab journal, Esc pause. Do not add puzzle content yet. Run checks and report actual results.

## Prompt 04 — Chapter 1 environment vertical slice
Build a compact reception, connecting corridor, and control room using placeholder geometry first. Establish coherent scale, readable silhouettes, collision, lighting, restrained fog, and atmospheric sound hooks. Create a clear player route. Interactable clues must be easy to identify; do not hide essential puzzle clues in tiny details. Optimize for browser performance. Include a short manual playtest checklist. Do not build later chapters.

## Prompt 05 — Interaction framework
Create a typed interactable contract and camera raycast targeting. Show a clear prompt when an object is in range and targeted; E triggers the interaction. Separate interaction framework from UI and game rules. Add inspectable objects and reliable input handling. Test range, target switching, invalid targets, and prompt state. Run checks.

## Prompt 06 — Puzzle 1: fuse routing
Implement a small circuit-routing puzzle to restore facility power. State and validation must be pure and unit-tested. Include a contextual clue, readable controls, success/failure feedback, retry/reset, and no soft lock. Puzzle completion emits a typed event; it must not directly manipulate unrelated UI/story code. Integrate with the environment and verify the power state changes.

## Prompt 07 — Puzzle 2: frequency tuning
Implement an analog receiver tuning interaction. The target frequency must be inferable from an in-world clue. Use a clear numeric/range or dial feedback and a defined tolerance. Avoid arbitrary answer guessing. Include retry, hint behavior, state validation, and tests for correct, incorrect, and boundary values. On success, unlock a transmission and evidence.

## Prompt 08 — Puzzle 3: transmission archive
Implement a matching puzzle where the player identifies a broadcast from clues (timestamp, phrase, or frequency) and selects an archive record. Records must be inspectable. Store content as data. Validation uses stable IDs, not UI text. Include clue fairness, reset/retry, tests, and completion event.

## Prompt 09 — Evidence journal and connection board
Implement collected evidence with ID, title, description, source, chapter, and related clue IDs/transcript if relevant. Build journal and an evidence board where the player can select and connect clues. Valid connections unlock explicit inference/story flags. Invalid connections provide non-spoiling feedback. Persist evidence. Test valid/invalid pairings and duplicate collection.

## Prompt 10 — Chapter 1 narrative
Create the opening transmission, environmental documents, audio logs with transcripts, and chapter-end reveal. Use a concise story bible/timeline. Every major reveal needs foreshadowing. Keep narrative data separate from presentation. Chapter-end event must require documented objectives. Do not add unplanned branching complexity.

## Prompt 11 — Save/settings/accessibility
Implement versioned save/load, safe validation and migration/default behavior, reset/new game, audio controls, subtitles/transcripts, reduced camera shake, sensitivity setting, and pause. Test refresh/reload, malformed data, missing fields, and progression restoration.

## Prompt 12 — Polish and performance
Polish the vertical slice only: lighting/materials, sound mix, transitions, interaction feedback, UI consistency, navigation clarity. Profile and fix obvious bottlenecks. Do not chase photorealism or add scope. Check asset size/license/source tracking.

## Prompt 13 — Independent QA review
Act as an independent reviewer. Inspect the code and compare against requirements and `docs/quality/ACCEPTANCE_TESTS.md`. Run typecheck, tests, lint (if available), and production build. Test the full flow if browser tooling is available. Look for crashes, soft locks, unclear clues, broken save states, inaccessible essential information, resource leaks, and performance problems. Fix only confirmed issues with small changes. Report exact commands/output, pass/fail, and unresolved limitations.

## Prompt 14 — Demo preparation
Create a 3–5 minute demo route: start screen, opening signal, exploration, one puzzle, evidence connection, reveal. Update README with setup, commands, controls, implemented features, known limitations, asset credits/licenses, and demo instructions. Do not advertise unimplemented features.
