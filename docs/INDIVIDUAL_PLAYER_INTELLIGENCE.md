# Stage 6 — Individual Football Intelligence

## Goal

Give each generated player a stable football identity instead of applying identical movement and execution behaviour to every outfield player. The layer is deterministic, attribute-driven, inexpensive, and runs through the existing Open Clutch XI simulation adapter.

## Player identities

The profile is derived once when a match is created from role and original AURORA attributes:

- **Sweeper keeper / stopper:** goalkeeper passing and control distinguish a more comfortable build-up keeper from a conservative keeper. Goalkeeper movement remains deliberately restrained.
- **Ball-playing defender / stopper:** passing and ball control distinguish defenders who are more comfortable circulating possession.
- **Creator / deep playmaker / box-to-box:** passing, flair, stamina and defending distinguish midfield tendencies.
- **Poacher / target forward / wide runner:** shooting, aerial ability, physicality and mobility distinguish forward tendencies.

Each profile also carries bounded composure, awareness, mobility, creativity, discipline, off-ball intent, on-ball control and execution values.

## Runtime integration

- auroraPlayerIntelligence.ts derives the profile once per player; it does not add work to every 120 Hz decision tick.
- playerAttributes.ts applies small, bounded movement-intent differences for on-ball and off-ball movement. Goalkeepers receive conservative factors.
- Player-specific execution quality slightly adjusts kick error on top of the existing passing, shooting and aerial attribute effects.
- The upstream TeamBrain remains authoritative for player movement targets, passing options, pressing, marking and match decisions.
- The simulation remains deterministic and no external model/API is called during a match.

## Validation and limitations

This is a first individualisation layer, not a learned neural policy and not yet a full independent planner for every player. The current upstream interface supplies role and command intent to the adapter, but does not expose all tactical candidate scores to AURORA. More advanced anticipation, timed runs, player memory and action selection require a later TeamBrain extension or a separately validated policy interface.

The previous mobile skill-action union typing issue was corrected in MobileControls.tsx as part of keeping the branch type-safe. CI is the source of truth for build and type-check status; do not describe the stage as verified until the run completes successfully.
