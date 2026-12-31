# AURORA FC — World Football

AURORA FC is an original DLS-style mobile football game project. It aims for the accessible 11v11 match flow, squad building, progression and tournament experience associated with Dream League Soccer, while using original branding, UI, club identities and game-specific assets. It does not copy DLS proprietary source, art, teams or licensed content.

Development takes place on the `aurora-fc-migration` branch. The former Ludo Live `main` branch is untouched.

## Open-source engine foundations

AURORA FC is being assembled from established open-source foundations rather than rebuilding every engine subsystem:

- **Football simulation, AI, rules and ball physics:** Open Clutch XI, pinned as a Git submodule at `vendor/open-clutch-xi`, commit `9760ac92ff9298946f8520c92ea006dfa530d2e9`. It provides a deterministic 120 Hz simulation, 11v11 rules, utility-based team AI, ball physics, and human input commands. Its source is EPL-2.0; see `THIRD_PARTY_NOTICES.md` and the upstream licence.
- **3D renderer:** Three.js in the AURORA FC presentation layer. The renderer consumes simulation snapshots; it does not decide match outcomes.
- **FIFACHER:** reference-only for presentation ideas until its source licence is confirmed. No FIFACHER code or assets are copied.
- **Physics decision:** do not add Jolt on top of Open Clutch XI's existing ball physics. That would create competing physics authorities. Re-evaluate Jolt only if we deliberately replace the upstream ball-physics subsystem behind a single adapter.

The adapter in `src/game/auroraFootballEngine.ts` maps the upstream match state to AURORA FC's UI and 3D presentation.

## Current implementation

- Original AURORA FC match-centre interface and responsive layout.
- 22-player, 11-a-side match driven by the Open Clutch XI simulation rather than random player movement or random goals.
- Upstream AI, match phases, scoring, standard 11v11 rules and ball physics.
- Fixed-step 120 Hz simulation advanced independently from the React rendering interval.
- Multi-touch analogue movement, sprint, pass, shoot, through balls, lofted passes, standing and sliding tackles, and player switching routed through the simulation's human input interface.
- Contextual skill gestures: tap for a step-over, directional swipe for a feint/cut, and backward swipe for a drag-back; double-tap PASS for a lofted ball and double-tap SHOOT for an aerial strike/header attempt.
- Role-aware fictional player attributes (pace, dribbling, ball control, passing, shooting, defending, physicality, stamina, flair, aerial ability and agility) with bounded effects on movement, steering, skill windows and kick execution; ratings appear in squad and player-focus panels.
- Advanced skill-move layer: double touch, roulette, Marseille turn, elastico and rainbow flick, with player skill-star unlocks, ball/player impulses, touch gestures and keyboard actions.
- 3D presentation now displays simulation-driven ball height and player jumps; skill actions receive a short procedural feint lean.
- Formation selection for 4-3-3 and 4-4-2, with Amateur, Pro and World Class difficulty mapping.
- Three.js presentation scene with stadium stands, goals, pitch markings, floodlights, crowd placeholders and camera controls.
- CC0 Quaternius skinned player bodies with original AURORA FC home/away kit overlays, player numbers and kit pieces bound to the character skeleton.
- Skeletal locomotion blends across idle, walk, jog and sprint clips, with additional upstream action clips mapped to slide, stumble, goalkeeper dive, throw-in, celebration and recovery states; procedural rigs remain as a graceful fallback.

## Remaining work

This is an integration milestone, not a finished DLS-style game. The Three.js presentation now loads upstream CC0 skinned player bodies, blends idle/walk/jog/sprint clips, maps available action clips to match states, and adds original AURORA FC kit overlays bound to the skeleton. The procedural rigs remain as a fallback if asset loading fails. Hair/appearance variation, more precise kick/tackle/keeper layers, detailed stadium asset integration and visual playtesting remain future work. The first touch-control, contextual-skill and role-aware player-attribute milestones are implemented on the development branch. Substitutions, full career progression, transfers, tournaments, licensed asset review, performance scaling and real Android-device QA remain future work.

The Open Clutch XI source is pinned as a Git submodule. GitHub Actions checks out submodules recursively so the imported simulation source is present during builds.

## Build and development

Use Node.js 22 or newer.

```bash
git clone --recurse-submodules https://github.com/NOVARIS-AI/-ludo-live.git
cd -ludo-live
git checkout aurora-fc-migration
npm install
npm run dev
npm run build
npm run typecheck
```

If the repository was already cloned without submodules, run:

```bash
git submodule update --init --recursive
```

## Licensing and attribution

Open Clutch XI is Copyright (c) 2026 Christopher Guindon and is licensed under EPL-2.0. Its source is included as a pinned submodule, not copied into AURORA FC files. Preserve the upstream licence and notices when distributing builds. See `THIRD_PARTY_NOTICES.md` for provenance.


## Stage 4 — Advanced Football AI

The match adapter tunes the pinned Open Clutch XI TeamBrain from fictional player ratings and live match context. Teams adapt between balanced, press and protect plans based on the score and match minute. See docs/ADVANCED_FOOTBALL_AI.md.


## Stage 5 — Fluid Tactical Intelligence

AURORA FC now adapts the pinned TeamBrain profile and formation shape through balanced, press, protect, possession and overload modes. See [Fluid Tactical Intelligence](docs/FLUID_TACTICAL_AI.md).


## Stage 6 — Individual Football Intelligence

Players now receive deterministic, attribute-derived identities (such as creator, box-to-box, ball-playing defender, poacher and wide runner). These profiles apply small bounded differences to on-ball/off-ball movement intent and execution quality while preserving the upstream TeamBrain as the authority for tactical choices. See [Individual Player Intelligence](docs/INDIVIDUAL_PLAYER_INTELLIGENCE.md). The previous mobile skill-action TypeScript union has also been corrected.


## Stage 7 — Opponent Intelligence

A match-local opponent model observes kick types and pitch channels, waits for sufficient evidence, then adapts defensive width, depth, pressing and marking to recurring wide, central, direct, through-ball or shooting tendencies. It is deterministic, event-driven and keeps Open Clutch XI as the authoritative simulation. See [Opponent Intelligence](docs/OPPONENT_INTELLIGENCE.md).


## Stage 8 — Advanced Team Coordination

AURORA FC now coordinates support lanes, overlapping wide runs, compact pressing traps and defensive recovery through bounded team-shape and TeamBrain profile adaptation. The upstream simulation remains authoritative; one-two combinations are encouraged through support positioning rather than forced scripted sequences. See [Advanced Team Coordination](docs/ADVANCED_TEAM_COORDINATION.md).


## Stage 9 — Advanced Match Intelligence

A match-state intelligence layer reads ball danger, pitch channel, aerial height and observed opponent tendencies. It tunes goalkeeper reaction/positioning and defensive compactness through existing TeamBrain profile parameters. It does not directly animate or control goalkeeper saves. See [Advanced Match Intelligence](docs/ADVANCED_MATCH_INTELLIGENCE.md).


## Stage 10 — Adaptive Game Management

The match manager selects bounded plans for protecting a lead, chasing a goal, conserving energy, sustaining pressure or returning to balance. Decisions use score, match time, possession, field progress and average squad stamina; all plans derive from the original team profile and formation. See [Adaptive Game Management](docs/ADAPTIVE_GAME_MANAGEMENT.md).


## Stage 11 — Contextual Player Animation Intelligence

The renderer now consumes simulation-derived facing, acceleration lean, intent, stamina, gait phase, emotional mood and goalkeeper role. Skinned locomotion blends across movement speeds with stamina-aware playback, action clips cross-fade, and existing CC0 clips are mapped to tackle/slide, stumble, dive/roll, throw, celebration, header/jump and recovery states. Mood can trigger celebration or dejection reactions. The simulation remains authoritative; this stage improves presentation and does not invent new match outcomes. See [Contextual Player Animation Intelligence](docs/CONTEXTUAL_PLAYER_ANIMATION.md).


## Stage 12 — Simulation-Driven Ball Telemetry and Presentation

The AURORA adapter now carries the upstream ball's 3D velocity, angular spin, grounded state and integrated orientation quaternion in each match snapshot. The Three.js match world applies the simulation quaternion to the rendered ball and adds a height-responsive ground shadow, so curl, topspin, bounce and rolling are represented by the same physics state that determines gameplay. This is a presentation/telemetry integration: gravity, drag, Magnus force, bounce, rolling resistance, posts, net collisions, directional first touch and pass-speed solving remain implemented by the pinned Open Clutch XI simulation. No competing physics engine or duplicate ball integrator has been added. See [Ball Telemetry and Presentation](docs/BALL_TELEMETRY_AND_PRESENTATION.md).


## Stage 13 — Adaptive Goalkeeper Intelligence

A goalkeeper-specific readiness layer now combines the keeper's agility, defending, aerial ability, physicality and live stamina with match danger, ball height and observed opponent shot/through/direct tendencies. It makes small bounded adjustments to the existing upstream goalkeeper reaction interval and positioning quality, and reports set/alert/emergency readiness changes in the match feed. Open Clutch XI's `thinkKeeper` remains authoritative for angle narrowing, predicted shot interception, dives, loose-ball sweeps, one-v-ones, catches and distribution; AURORA does not force saves or teleport keepers. See [Adaptive Goalkeeper Intelligence](docs/ADAPTIVE_GOALKEEPER_INTELLIGENCE.md).


## Stage 14 — Advanced Match Presentation

AURORA FC now enables the upstream goal-replay lifecycle and records a bounded 30 Hz match-snapshot buffer for slow-motion goal replays, with skip and automatic match resume. Simulation-selected scorer, teammate and conceding-team gesture codes are mapped to available CC0 celebration/reaction clips. The Three.js renderer adds cinematic scorer-orbit and replay ball-follow cameras, restoring the interactive live camera after each sequence. See [Advanced Match Presentation](docs/ADVANCED_MATCH_PRESENTATION.md).