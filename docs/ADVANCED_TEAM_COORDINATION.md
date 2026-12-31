# Stage 8 — Advanced Team Coordination

Stage 8 adds a deterministic team-shape coordination layer around the pinned Open Clutch XI TeamBrain.

## Coordination modes

- **Support:** increases bounded support-run and vision tendencies and nudges midfield formation slots toward the ball-side support lane.
- **Overlap:** when possession is advanced and wide, nudges defender slots forward and adds nearby midfield support. This creates space for overlapping wide runs through the existing TeamBrain movement logic.
- **Press trap:** when the opponent has the ball in an advanced area and stamina permits, raises pressing/interception tendencies and narrows the shape to close passing lanes.
- **Recovery:** when defending or stamina is low, reduces pressing and attacking runs and shifts the shape toward a safer recovery block.

## Integration

The new src/game/auroraTeamCoordination.ts module derives a mode from possession, ball progress, ball side and average team stamina. It starts from the fresh tactical and opponent-adjusted profile/formation every update, then applies small bounded changes. The adapter writes the resulting profile and formation to the existing TeamBrain.

## Boundaries

This is coordinated team-shape and tendency adaptation, not a separate learned multi-agent controller. One-two passing is encouraged indirectly through support positioning and existing pass decisions; the module does not force a scripted pass sequence. Overlapping runs are encouraged through formation and run tendency changes rather than bespoke animation or guaranteed player routes. Open Clutch XI remains authoritative for individual decisions, ball physics and match simulation.

The opponent-response profile type was also tightened to use the complete upstream AIProfile, fixing the Stage 7 TypeScript error discovered by CI.
