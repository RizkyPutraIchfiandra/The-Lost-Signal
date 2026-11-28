# Chapter 1 — Manual Playtest Checklist

Run `npm run dev` in a desktop Chrome or Edge with WebGL2 and hardware acceleration.
Use a 1280×720 viewport for the performance note. Record what you actually see; do not tick a
line from memory.

## Start

- [ ] Menu appears over the 3D scene; Begin starts the game and captures the mouse.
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

- [ ] All six amber markers are identifiable from normal walking distance:
      sign-in sheet, closure notice, fuse panel, receiver console, archive terminal,
      maintenance note.
- [ ] Each marker reads as part of its surface, not as a floating object.
- [ ] No essential marker is hidden behind a prop or below knee height.
- [ ] Approaching a marker from the walkable side is possible within 2 m.

## Controls and UI

- [ ] WASD and mouse look work; pitch stops before straight up/down.
- [ ] Esc opens PAUSED, releases the mouse, and Resume restores control.
- [ ] Tab opens JOURNAL and releases the mouse; Tab or Return closes it.
- [ ] Pausing lowers the ambience instead of cutting it with a click.
- [ ] Resize the window and return: image keeps its aspect, no stretching.

## Performance

- [ ] Open `?debug=1`; note p50, p99, draw calls and triangles in each room.
- [ ] Target: p50 at or below 16.7 ms with p99 below 33 ms (60 FPS target, 30 FPS floor).
- [ ] Walking the full route produces no stutter or long frame spikes.

## Report

Note the browser, GPU, viewport, frame numbers per room, and any route or clue that was hard
to find. A clue that needs a second pass to notice is a finding, not a pass.
