# Stage 14 — Advanced Match Presentation

## Scope delivered

Stage 14 connects the upstream match's goal, replay and celebration states to AURORA FC's React and Three.js presentation layer. The Open Clutch XI simulation remains authoritative; this stage does not change scoring, ball physics or player decisions.

### 1. Goal replay system

- The match is configured with upstream goal replays enabled for all goals.
- `AuroraReplayBuffer` keeps a bounded eight-second ring of presentation snapshots at 30 Hz. Each frame copies mutable player/ball state while reusing immutable player-attribute records.
- When the simulation enters its replay phase, AURORA FC takes the latest 3.6 seconds of footage and starts playback 1.3 seconds before the detected strike.
- The replay director slows playback to 0.55× around the decisive strike and has a seven-second hard cap.
- The React match loop pauses while replay is shown. Replay can be skipped; finishing or skipping calls the upstream `Match.endReplay()` and resumes the match.
- The 2D tactical pitch and 3D match world both display the same replay snapshots.

### 2. Celebration intelligence

- Goal celebrations and conceding-team reactions are still chosen by the upstream deterministic simulation from match context.
- AURORA FC now maps the recorded gesture codes to available CC0 animation clips: scorer and teammate celebrations use the available `Yes` / `Dance_Loop` actions, while dejection reactions use `Crouch_Idle_Loop`.
- Gesture state is part of every replay snapshot, so the same reactions are shown in the replay.
- This is a safe mapping to the current clip inventory, not a new motion-capture set. Some distinct gestures intentionally share a general-purpose clip.

### 3. Cinematic camera director

- The Three.js renderer now has three presentation states: live, celebration and replay.
- During a celebration, the camera smoothly orbits the simulation's current scorer (or the ball when no scorer is available).
- During a replay, the camera follows the replayed ball and changes its angle as the replay progresses.
- OrbitControls are disabled during cinematic shots and restored when live play resumes.
- The existing live orbit camera remains available outside presentation sequences.

## Boundaries and follow-up

- Replay footage is an in-memory, bounded match-local buffer; it is not exported or persisted.
- The current replay view samples snapshots at 30 Hz. Interpolation between adjacent replay snapshots is a future visual refinement.
- Cinematic shots are a first camera-director pass, not the full multi-camera broadcast system in the upstream game.
- Gesture mapping uses clips already loaded by the current AURORA renderer. It does not reproduce every procedural arm pose from the upstream renderer.
- Browser build/typecheck and real Android playtesting are required before calling this stage verified, especially on lower-memory phones.


### 4. Match highlights timeline

- The match UI now keeps a bounded, match-local timeline of notable events from the simulation feed: goals, shots/headers, through-ball attacks, skill plays and full-time.
- Each item is tagged by event type and minute, with a responsive layout below the 3D match view.
- The timeline is cleared when a new match is created. It is intentionally not persisted between matches.

### 5. Stadium atmosphere

- The stadium crowd now has a subtle, deterministic wave of movement, updating the 420 crowd instances at a throttled 15 Hz rather than every render frame.
- Small movement offsets preserve the existing crowd layout and keep the effect modest for mobile devices.
- The stadium lighting and stands remain procedural; no licensed crowd, club or broadcast assets were introduced.
- Crowd ambience is visual only in this pass. No audio loop is started, avoiding autoplay and battery issues on phones.

### Verification update

- CI run 417 passed: frontend production build, TypeScript check, Worker bundle validation and Cloudflare Pages artifact packaging.
- The two follow-up presentation features are committed separately after that passing checkpoint; their own CI run must pass before this full Stage 14 extension is considered verified.
- Real Android device testing remains outstanding.

- The highlights panel is mounted beneath the 3D match stage, outside the camera overlay container, so it remains readable and does not interfere with cinematic presentation controls.
