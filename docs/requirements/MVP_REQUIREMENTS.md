# Chapter 1 MVP Requirements

## R1 Startup and progression
Title screen supports New Game and Continue. Continue handles absent/corrupt saves gracefully. New Game begins Chapter 1.

## R2 Environment
Reception, corridor, and control room form a navigable connected space. Collision prevents passing through major walls/props. Route and objectives are legible.

## R3 Player controls
WASD, mouse look, pointer lock after user gesture, E interact, Tab journal, Esc pause/unlock. Sensitivity can be adjusted. Movement uses delta time.

## R4 Interaction
Targeting an interactable within range displays prompt and activates it. Prompt clears when target/range changes. Input should not accidentally trigger multiple actions.

## R5 Puzzle
Three puzzles: fuse routing, frequency tuning, transmission/archive matching. Each has clue, objective, deterministic validator, feedback, reset/retry, no soft-lock.

## R6 Evidence
Collect evidence records; inspect them in journal; connect clues on board. Correct connections unlock inference/story flag. Incorrect connections are non-spoiling. Evidence persists.

## R7 Narrative
Opening signal, documents, audio logs with transcripts, chapter progression, chapter-end reveal. Required objectives gate reveal.

## R8 Persistence
Versioned save data stores chapter, puzzle progress, evidence, story flags, settings. Validate and recover malformed saves.

## R9 UX and accessibility
Pause/settings, volume, subtitles/transcripts, reduced camera shake, readable prompts and menus. Essential clue information cannot depend on color alone or audio alone.

## R10 Browser resilience
WebGL failure is handled clearly. Assets load with fallbacks. Avoid critical runtime errors. Performance is profiled and tuned for mid-range hardware.
