# Stage 10 — Adaptive Game Management

## Purpose

Stage 10 translates score, time, possession, pitch progress and average squad stamina into a bounded team risk plan. It runs after tactical, opponent, coordination and match-threat layers, using their derived profile as its input.

## Plans

- **Balanced:** retain the current tactical profile.
- **Protect lead:** reduce pressing and forward runs, tighten marking and shift the shape into a safer block late in a winning match.
- **Chase goal:** increase pressing, runs and vision when trailing late, with the boost scaled down when squad energy is low.
- **Conserve energy:** reduce pressing and running when average stamina is critically low.
- **Sustain pressure:** modestly increase forward support when in possession in an advanced area and stamina is healthy.

## Determinism and safety

The manager is deterministic and has no network dependency. Each plan is derived from the base values supplied by the previous stage, so modifiers do not accumulate over time. Profile and formation changes are clamped. Plan transitions are reported in the match feed.

## Limitations

This is tactical risk management, not a substitution system or learned policy. It does not guarantee goals, prevent fatigue or force a particular sequence of passes. Substitutions, player-specific load management and device playtesting remain separate milestones.
