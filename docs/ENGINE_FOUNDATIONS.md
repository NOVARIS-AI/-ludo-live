# AURORA FC — Open-Source Engine Foundations

## Decision

AURORA FC will be assembled from established open-source foundations. We will not write a complete renderer, physics engine, football simulation, animation system, or input framework from scratch.

The game remains an original DLS-style football title: original name, visual identity, club identities, UI, progression design, and game-specific integration. We may reuse and adapt code only where its licence permits, while preserving required notices and source-distribution obligations.

## Candidate foundation projects

| Area | Candidate | Intended use | Licence / constraint |
|---|---|---|---|
| Football simulation | [Open Clutch XI](https://github.com/chrisguindon/open-clutch-xi) | Primary candidate for deterministic 11v11 simulation, player actions, formations, rules, AI and match events | EPL-2.0. Review obligations before copying or modifying source; retain notices and meet source-availability requirements for covered modifications. |
| 3D match presentation | [FIFACHER](https://github.com/acherm/fifacher) | Selectively adapt/reference stadium composition, crowd instancing, camera, pitch presentation, player rigs, touch controls and match presentation | Verify the repository's current licence and notices before copying code or assets. Until verified, treat as reference only. |
| 3D rendering | [Three.js](https://threejs.org/) | Existing renderer and scene graph | MIT. |
| Rigid-body physics | [JoltPhysics.js](https://github.com/jrouwe/JoltPhysics.js) | Ball dynamics, collisions and selected physical interactions | MIT. |
| Alternative physics candidate | [Rapier](https://rapier.rs/) | Evaluate only if Jolt's browser/mobile integration or performance is unsuitable | Apache-2.0. Do not run both engines for the same physical world. |

These are candidate integrations, not claims that upstream projects have already been vendored into this repository.

## Target architecture

1. **Simulation core (headless TypeScript):** one authoritative match state, fixed-step update, deterministic random seed, formations, player decisions, match rules, score and clock.
2. **Physics adapter:** one selected physics world. It owns the ball's physical movement and collision response. The simulation sends kick impulses and receives ball state.
3. **Rendering adapter (Three.js):** reads immutable/small frame snapshots and renders the pitch, stadium, players, ball, camera and effects. It must not invent goals or change authoritative match state.
4. **Animation adapter:** maps simulation locomotion/action states to player animation clips or procedural animation. Prefer properly rigged, licensed models and clips.
5. **Input adapter:** maps touch joystick, action buttons, keyboard and gamepad into player commands. Input never writes directly into renderer-only positions.
6. **Game layer:** squads, substitutions, career, transfers, tournaments, saves and settings.
7. **Presentation layer:** original AURORA FC UI, commentary, audio and accessibility.

## Non-negotiable integration rules

- There must be exactly one authoritative football simulation.
- There must be exactly one physics world for the match ball and physical player interactions.
- Rendering consumes simulation snapshots; it does not decide goals, fouls, possession or match outcomes.
- Fixed-step simulation is separated from variable-rate rendering.
- All upstream code, assets, fonts, sounds and data receive a licence/provenance entry before inclusion.
- Do not copy DLS proprietary code, art, UI, branding, player likenesses, club marks or licensed content.
- Keep upstream attribution and required licence files. For EPL-2.0 components, review and satisfy the licence's source and notice requirements before distribution.

## Migration plan

### Phase 1 — Audit and compatibility (initial pass complete)
- Pinned Open Clutch XI at commit `9760ac92ff9298946f8520c92ea006dfa530d2e9` as `vendor/open-clutch-xi`.
- Confirmed the upstream project is EPL-2.0 and recorded provenance in `THIRD_PARTY_NOTICES.md`.
- Added recursive submodule checkout to CI and Cloudflare deployment workflows.
- Added `src/game/auroraFootballEngine.ts` as the AURORA FC input/state adapter.
- FIFACHER remains reference-only because its licence was not confirmed; no code or assets were copied.

### Phase 2 — Adopt football simulation (first integration pass complete; validation pending)
- Connected the AURORA FC match UI to the upstream `Match` class for 11v11 play.
- Routed pass, shot, tackle and movement/sprint commands through the upstream human-input interface.
- Mapped upstream player, ball, score, possession, match-clock and event state into the AURORA FC presentation model.
- Replaced the previous random movement, possession changes and random goals with the upstream deterministic simulation.
- Automated build and type-check results are still pending; do not treat the integration as validated until CI completes.

### Phase 3 — Physics
- Integrate Jolt behind a PhysicsWorld interface.
- Start with ball-ground, ball-post, ball-player and goal-net collisions.
- Use fixed timestep and explicit conversion between simulation units and Three.js coordinates.
- Benchmark on low-memory Android devices before enabling expensive effects.

### Phase 4 — Presentation and controls
- Selectively port verified FIFACHER presentation techniques and keep Three.js as the renderer.
- Add proper rigged player assets and animation state mapping.
- Replace prototype buttons with mobile joystick and contextual pass/shoot/sprint/tackle controls.
- Add camera modes, quality scaling and graceful fallback for weaker devices.

### Phase 5 — Career and release readiness
- Connect authoritative match results to career progression, squad management and tournaments.
- Add save migration/versioning, accessibility and performance budgets.
- Run CI build, unit tests, browser smoke tests and real Android-device QA before declaring a milestone complete.

## Current repository status

The current aurora-fc-migration branch still contains the initial Three.js match-centre prototype. Its player movement and pass/shoot/sprint controls are placeholders. The candidate upstream engines have not yet been integrated, and no successful production build or real-device test is claimed by this document.
