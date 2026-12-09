# Asset Credits

## Runtime assets
- Room shells and fixtures (walls, counters, consoles, boards) are procedural boxes built in code.
- Furniture and clutter are CC0 glTF models from Poly Haven (https://polyhaven.com, licence
  CC0 1.0, https://polyhaven.com/license), stored in `public/models/<id>/`. The list of ids is
  `MODELS` in `scripts/fetch-assets.mjs`; placements live in `src/content/chapter1/props.ts`.
- Floor, concrete, wood, wood-panel, painted-metal and rust surfaces are CC0 1k PBR textures from
  Poly Haven, stored in `public/textures/<id>/{diff,nor,rough}.jpg`. The list is `TEXTURES` in
  `scripts/fetch-assets.mjs`.
- Download or refresh both with `node scripts/fetch-assets.mjs` (about 83 MB).
- The wallpaper and suspended tile ceiling are procedural canvas textures drawn at runtime by
  `src/rendering/textures.ts`; they ship as code, not as image files.
- Background music, room tone and all sound effects are synthesised at runtime with the Web Audio
  API (`src/audio/music.ts`, `ambience.ts`, `effects.ts`). No audio files are used for them.
- Recorded voice lines in `public/audio/*.mp3` are generated locally from
  `src/content/chapter1/narrative.ts` by `scripts/generate-voice.mjs`, using an installed en-US
  Windows `System.Speech` voice (Microsoft David Desktop on the authoring machine) and ffmpeg.
  They are original output of this project's own script, not third-party recordings. Regenerate
  with `npm run voice`.

## Tooling and libraries
- three.js — MIT licence, https://threejs.org
- Vite — MIT licence, https://vite.dev
- Vitest — MIT licence, https://vitest.dev
- TypeScript — Apache-2.0 licence, https://www.typescriptlang.org
- ffmpeg — LGPL/GPL build, https://ffmpeg.org (build-time encoding only, not shipped)
- Windows System.Speech — part of Windows, used only to generate the voice assets
- Typeface: system monospace stack (`ui-monospace`, `Cascadia Mono`, `Consolas`), no webfont shipped.

Update this file in the same change that introduces any new asset, with source and licence.
