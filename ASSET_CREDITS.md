# Asset Credits

## Runtime assets
- All geometry is procedural placeholder geometry generated in code.
- All colours and materials are authored in source.
- No textures or models are loaded from disk or network. The floor grid is a procedural canvas
  texture drawn at runtime by `src/rendering/textures.ts`; it ships as code, not as an image file.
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
