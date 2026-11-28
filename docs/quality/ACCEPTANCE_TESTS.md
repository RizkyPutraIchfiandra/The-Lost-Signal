# Acceptance Tests — Chapter 1

## Startup
- [ ] Title screen appears without critical console errors.
- [ ] New Game starts Chapter 1.
- [ ] Continue handles absent/invalid save.

## Controls
- [ ] WASD movement is consistent across frame rates.
- [ ] Mouse look works after pointer-lock gesture.
- [ ] Escape pauses and unlocks pointer.
- [ ] Settings adjust and persist master volume and mouse sensitivity.
- [ ] Legacy saves that only store volume still load with default sensitivity.
- [ ] Dialogs keep keyboard focus inside.
- [ ] Collision prevents leaving intended space.

## Interaction
- [ ] Targeted object shows clear prompt.
- [ ] E activates correct object once.
- [ ] Prompt clears outside range/target.

## Puzzles
- [ ] Fuse routing has a fair clue, valid solution, reset, feedback.
- [ ] Frequency tuning clue is sufficient; tolerance documented.
- [ ] Archive match can be deduced from available evidence.
- [ ] Validators tested for success, failure, boundary, and reset.

## Evidence/story
- [ ] Evidence collected and journaled.
- [ ] Valid connection unlocks inference.
- [ ] Invalid connection gives non-spoiling feedback.
- [ ] Essential audio clues have transcripts.
- [ ] Opening transmission plays from the title screen with synced transcript highlighting.
- [ ] Reveal only triggers after documented objectives.

## Persistence
- [ ] Refresh restores progress.
- [ ] Invalid data safely recovers.
- [ ] New Game/reset behavior is predictable.

## Quality
- [ ] Typecheck passes.
- [ ] Tests pass.
- [ ] Production build passes.
- [ ] Audio still resolves when the build is served from a subpath.
- [ ] No known critical console errors.
- [ ] Assets credited and licensed.
- [ ] Manual playthrough completed.
