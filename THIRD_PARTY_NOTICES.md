# Third-party notices

## Open Clutch XI

- **Project:** Open Clutch XI
- **Source:** https://github.com/chrisguindon/open-clutch-xi
- **Pinned commit:** `9760ac92ff9298946f8520c92ea006dfa530d2e9`
- **Location:** `vendor/open-clutch-xi` (Git submodule)
- **Copyright:** Copyright (c) 2026 Christopher Guindon
- **Licence:** Eclipse Public License 2.0 (EPL-2.0)
- **Use in AURORA FC:** the upstream TypeScript simulation is imported by `src/game/auroraFootballEngine.ts`; `public/assets/player.glb` and `public/assets/anims.glb` are loaded by the Three.js presentation for skinned player bodies and locomotion clips.
- **Asset credits:** the upstream asset inventory identifies the Quaternius player bodies and Universal Animation Library clips as CC0. The source files remain in the pinned submodule; AURORA FC does not repackage them as newly authored assets.

The submodule retains the upstream source tree, file headers, `LICENSE`, `NOTICE.md` and other attribution files at the pinned commit. Do not remove or rewrite those files. Before distributing a modified copy of EPL-2.0-covered source, review the licence's source-code availability, notice and distribution requirements. This notice does not replace the upstream licence.

## FIFACHER

- **Project:** FIFACHER
- **Source:** https://github.com/acherm/fifacher
- **Use in AURORA FC:** research/reference only.
- **Code/assets copied:** none.

The repository did not expose a recognised licence in the GitHub repository metadata during this audit. Do not copy or redistribute its code or assets unless its maintainer provides clear permission or a compatible licence.

## Three.js

- **Project:** Three.js
- **Source:** https://github.com/mrdoob/three.js
- **Use in AURORA FC:** 3D rendering dependency.
- **Licence:** MIT.

The dependency's own licence and notices remain authoritative.
