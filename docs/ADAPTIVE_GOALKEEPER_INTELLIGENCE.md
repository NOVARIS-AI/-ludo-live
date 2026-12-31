# Stage 13 — Adaptive Goalkeeper Intelligence

## What changed

- Added a keeper-specific readiness layer using the fictional goalkeeper's agility, defending, aerial, physical and stamina attributes.
- Readiness also considers live match danger, current ball height and observed opponent shot, through-ball and direct-ball tendencies.
- The layer applies small bounded adjustments to the existing goalkeeper reaction interval and positioning quality. Low stamina reduces the benefit, and high aerial ability contributes more when the ball is airborne.
- The match feed reports transitions between set, alert and emergency readiness.

## Simulation authority

The pinned Open Clutch XI goalkeeper AI remains responsible for angle-narrowing positioning, predicted shot trajectory, lateral shuffling, dives, loose-ball sweeping, one-on-one smothering, catching and distribution. The AURORA layer does not invent saves, move the keeper directly, guarantee outcomes or change the upstream simulation source.

## Verification and limits

The existing upstream AI suite includes a test for a goalkeeper reacting to a corner-bound shot. This integration should be checked by the branch's GitHub Actions build/typecheck and the upstream keeper tests. No Android device playtest is claimed. The readiness labels describe the AI profile state, not a promise that a shot will be saved.
