# Stage 4 — Advanced Football AI

## Integration approach

AURORA FC keeps the pinned Open Clutch XI simulation authoritative. Its existing TeamBrain already performs 11v11 role assignment, carrier utility decisions, passing and shooting evaluation, forward runs, support positioning, pressing, marking, interception and goalkeeper decisions. Stage 4 does not fork or replace those systems.

The new auroraTacticalAI module derives each team's live AIProfile from its original difficulty profile, fictional squad ratings and match context. It adjusts reaction and decision cadence, pass/shot execution error, pressing, interceptions, tackling, goalkeeper response, marking distance, passing vision and forward runs.

## Adaptive match plans

- **Balanced:** the default plan, preserving the selected difficulty.
- **Press:** when a team is behind after minute 58, it raises pressure, vision and forward runs.
- **Protect:** when a team is ahead after minute 72, it reduces pressing and forward runs and tightens marking.

The engine updates these profiles at the simulation boundary and adds a match-feed message when a team changes plan. No cloud model or network call is used during a match, so the AI remains offline.

## Rating influence

Outfield averages influence reaction, decision interval, passing/shot error, press, interception, tackling, vision, marking and runs. The goalkeeper's own agility and defending ratings tune goalkeeper reaction and positioning. Team stamina influences pressing intensity.

## Validation and limits

This stage is an integration layer, not a trained neural policy or a player-tracking model. GitHub Actions is the authoritative build/type-check. Android gameplay balancing and long-match simulation tests remain necessary.
