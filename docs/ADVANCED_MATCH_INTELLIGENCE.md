# Stage 9 — Advanced Match Intelligence

## Purpose

This layer adds contextual defensive and goalkeeper readiness without replacing the pinned Open Clutch XI simulation. The upstream TeamBrain still makes player decisions and the upstream match remains authoritative for ball physics, saves, collisions and results.

## Inputs

- Whether the team has possession.
- Ball progress relative to that team's attacking direction.
- Ball channel across the pitch.
- Current ball height.
- The match-local opponent tendency classification from Stage 7.

## Behaviour

The model calculates a bounded danger score. Approaching attacks in the defending team's half increase readiness; central attacks receive a stronger compactness response; known direct/through/shooting tendencies add a small bounded threat adjustment. Aerial height influences the keeper-alert score.

The adapter adjusts only existing TeamBrain parameters:
- goalkeeper reaction interval (lower is quicker in the upstream profile),
- goalkeeper positioning,
- interception tendency,
- marking distance,
- defensive line depth and width.

Threat states are quiet, building and danger. Changes are surfaced in the match feed.

## Guardrails and limitations

- No direct goalkeeper teleportation, scripted saves or replacement ball physics.
- No network inference and no persistent opponent profile.
- All adjustments are clamped and recalculated from the current derived profile each update.
- Aerial height is a contextual signal, not a complete trajectory prediction.
- Real keeper animation quality and save outcomes still depend on upstream simulation behaviour and require match playtesting.
