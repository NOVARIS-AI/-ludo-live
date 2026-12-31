# Stage 12 — Ball Telemetry and Presentation

## What changed

- The match snapshot now exposes the upstream ball's linear velocity, angular spin, integrated orientation quaternion and grounded state alongside its position and height.
- The 3D renderer maps the simulation quaternion into the renderer's pitch coordinate system. The ball's visible rotation therefore follows the simulation's angular state rather than a decorative time-based spin.
- A soft ground shadow follows the ball and scales/fades with its simulated height, improving the visual read of aerial balls and bounces.
- The existing 2D pitch and controls continue to consume the same position fields; the additional snapshot fields are additive.

## What already exists upstream

The pinned Open Clutch XI Ball implementation remains the sole authority for gravity, quadratic air drag, Magnus curl/topspin, spin decay, bounce restitution and spin transfer, rolling resistance, goal-post collision, net damping, and ball orientation integration. Its kick model already supports pass, through, lob, chip, shot, header, clearance and touch requests, including a curl parameter. Its ball-control system uses directional first touches rather than attaching the ball to a player's foot. The adapter does not reimplement any of those mechanics.

## Boundaries

This stage adds simulation-faithful telemetry and rendering, not new claims about gameplay physics. It does not yet expose a user-facing curl control, change kick tuning, or alter first-touch balance. Those require a separate tested gameplay change through the upstream kick/input boundary. The upstream submodule and its licence remain unchanged.

## Verification

GitHub Actions is the authoritative build/typecheck check for this branch. The Stage 11 workflow was still queued when Stage 12 work began; a new workflow run should be inspected after these commits. A browser and Android-device playtest is still required to judge the ball's visual rotation, shadow and performance on target hardware.
