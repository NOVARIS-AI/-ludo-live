# Stage 11 — Contextual Player Animation Intelligence

## Goal

Make the 3D players read more like footballers responding to the live simulation, while keeping the upstream Open Clutch XI simulation authoritative.

## Simulation telemetry

The match snapshot now exposes the existing player state needed by the renderer: facing direction, acceleration-derived lean, movement intent, stamina, gait phase, emotional mood and gesture, and goalkeeper role. These are read-only presentation signals. They do not change player decisions, ball physics or match outcomes.

## Animation behaviour

The Three.js renderer turns skinned and procedural players using their simulation facing direction; adds bounded body lean from acceleration and a subtle low-stamina posture cue; blends idle, walk, jog and sprint based on simulated speed; uses stamina-aware locomotion playback and a conservative goalkeeper tempo; maps upstream action states to available CC0 clips for tackle/slide, stumble, dive/roll, throw-in, celebration, header/jump and recovery; cross-fades action clips; reads mood for celebration or dejection reactions; and uses simulation gait phase for procedural fallback locomotion.

The renderer only uses clips found in the existing anims.glb library. Missing or unavailable clips continue to fall back to the existing procedural rig.

## Limits

This is contextual animation blending, not motion capture or a new animation pack. The current upstream action-state enum does not distinguish every football technique, so some actions share a general-purpose clip (for example, a dive uses the available roll clip). Precise foot-to-ball contact, keeper-specific dive sets, unique header/kick motion capture, facial animation and Android GPU profiling remain future work.
