# Chapter 1 — Manual Playtest Checklist

Run `npm run dev` in a desktop Chrome or Edge with WebGL2 and hardware acceleration.
Use a 1280×720 viewport for the performance note. Record what you actually see; do not tick a
line from memory.

## Start

- [ ] Menu appears over the 3D scene; Begin starts the game and captures the mouse.
- [ ] After a save exists, the menu shows Continue and New Game instead of Begin.
- [ ] Continue restores the last session; New Game clears chapter progress and reloads.
- [ ] Console has no errors after Begin.
- [ ] Subtle low hum is audible after Begin and stays quiet enough to talk over.

## Route

- [ ] From spawn, the lit strip above the corridor mouth is visible without hunting.
- [ ] Walk reception → corridor → control room without snagging on a door edge.
- [ ] Return the same way; the control-room side of the corridor is also signposted.
- [ ] Walls, desk, consoles and crates block movement; sliding along a wall does not stick.
- [ ] Look up in every room: ceilings and light fixtures are present, no holes.
- [ ] Look down: one continuous floor, no seams or gaps at doorways.

## Clues

- [ ] All eight amber markers are identifiable from normal walking distance:
      sign-in sheet, closure notice, reception recorder, fuse panel, array control recorder,
      receiver console, archive terminal, maintenance note.
- [ ] Each marker reads as part of its surface, not as a floating object.
- [ ] No essential marker is hidden behind a prop or below knee height.
- [ ] Approaching a marker from the walkable side is possible within 2 m.

## Audio logs and narrative

- [ ] The opening panel shows the 44.700 MHz transmission and assigns investigator WREN.
- [ ] Listen plays the opening signal and highlights each line as it is spoken.
- [ ] Begin/Continue stops the opening playback.
- [ ] Reception recorder and array control recorder both show a transcript when used with E.
- [ ] Each recording plays audible lines; the active transcript line is highlighted and closing
      the panel stops the audio immediately.
- [ ] Audio is subordinate to the transcript: every clue is readable with sound muted.
- [ ] After fuse, receiver and archive work, the journal shows three DONE and one OPEN objective.
- [ ] Closing the journal before the final connection does not trigger the reveal.
- [ ] The reveal names WREN and only appears after all four objectives are DONE.
- [ ] Closing the reveal shows the end card, and "Return to the station" restores play.

## Persistence

- [ ] Solve the fuse, lock the receiver and match the archive log; reload the page.
- [ ] Power is still on, both puzzles read as solved, and their evidence records are present.
- [ ] Complete the chapter, reload, and confirm the reveal does not replay by itself.
- [ ] Clear site data, reload, and confirm Chapter 1 starts from a clean state.

## Controls and UI

- [ ] WASD and mouse look work; pitch stops before straight up/down.
- [ ] Esc opens PAUSED, releases the mouse, and Resume restores control.
- [ ] Settings opens from PAUSED and changes master volume and mouse sensitivity.
- [ ] Both settings survive a reload; volume follows log playback and room tone, and a higher
      sensitivity turns the view further for the same mouse movement.
- [ ] BACK returns to PAUSED.
- [ ] Esc inside Settings returns to PAUSED, not to play.
- [ ] Tab moves focus inside a dialog and never reaches the game behind it.
- [ ] Tab opens JOURNAL and releases the mouse; Tab cycles focus inside, CLOSE returns to play.
- [ ] Pausing lowers the ambience instead of cutting it with a click.
- [ ] Resize the window and return: image keeps its aspect, no stretching.

## Performance

- [ ] Open `?debug=1`; note p50, p99, draw calls and triangles in each room.
- [ ] Target: p50 at or below 16.7 ms with p99 below 33 ms (60 FPS target, 30 FPS floor).
- [ ] Walking the full route produces no stutter or long frame spikes.

## Report

Note the browser, GPU, viewport, frame numbers per room, and any route or clue that was hard
to find. A clue that needs a second pass to notice is a finding, not a pass.
