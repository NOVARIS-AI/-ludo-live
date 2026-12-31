# Stage 5 — Fluid Tactical Intelligence

## What changed

AURORA now adapts both the pinned TeamBrain profile and its existing formation slots. It does not replace the simulation's individual decision system.

The tactical modes are:
- **Balanced:** preserve the selected formation and difficulty.
- **Press:** when trailing after minute 58, raise the team's line, increase pressing and encourage forward runs.
- **Protect:** when leading after minute 72, lower and narrow the block, reduce pressing and forward runs, and tighten marking.
- **Possession:** when in control of the ball, spread the shape to provide passing width and improve vision.
- **Overload:** when in possession in an advanced wide channel, compress the formation towards the ball side and increase nearby attacking support.

The formation changes are bounded offsets from the chosen base formation. The pinned TeamBrain still assigns the carrier, presser, cover defender, markers, supporters and runners, and continues to evaluate passes, shots, dribbles, interceptions, tackles and goalkeeper actions.

## Research and reusable projects

- [Open Clutch XI](https://github.com/chrisguindon/open-clutch-xi) remains the runtime foundation: TypeScript simulation, fixed-step physics, team-level AI and individual role assignment. It is pinned in this project under EPL-2.0.
- [AgentPitch](https://github.com/gangtao/AgentPitch) is Apache-2.0 and demonstrates deterministic, sandboxed, design-time player strategies. Its Python tick engine and physics are separate, so it is not embedded in the mobile runtime. Its strongest reusable idea is separating strategy generation from deterministic match execution.
- [League-Soccer](https://github.com/awest813/League-Soccer) is Apache-2.0 and advertises a native C++ 3D match engine with zone pressure, player roles and stamina-aware AI. It is a useful comparison/reference, but its C++/OpenGL architecture is not a drop-in dependency for this TypeScript/Three.js game.
- [Google Research Football](https://github.com/google-research/football) is Apache-2.0 and provides an RL research environment with PPO examples and pretrained checkpoints. Its legacy TensorFlow 1.15 training stack and separate C++ engine make it unsuitable as an on-device dependency. It remains a possible offline research benchmark, not the live match brain.

## Konami-inspired design observations

Konami's public eFootball materials describe adaptive defending and attack movement, including defensive-awareness-dependent reactions, forwards tracking back, offside-aware runs, fluid formations, different attacking/defensive playing styles and ball-side overload. AURORA implements an original subset of these broad football concepts; it does not reproduce proprietary code, data or animations.

## Performance and limitations

The new layer is deterministic and local; no LLM is called during the match. Formation slots are recalculated at the engine adapter boundary and the upstream TeamBrain smooths movement towards them. This is a tactical improvement, not yet a learned policy. Per-player role instructions, coordinated set-piece routines, opponent tendency memory, and statistical self-play evaluation remain future milestones.
