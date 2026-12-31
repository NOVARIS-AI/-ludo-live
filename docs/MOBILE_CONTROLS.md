# AURORA FC input controls

## Touch devices

- Drag the left-side virtual stick to move the selected player.
- Hold **SPRINT** while moving to sprint.
- Tap **PASS** or **SHOOT** to trigger the corresponding match action.
- Tap **TACKLE** to request a standing tackle; the engine can interpret the action contextually.
- Tap **SWITCH** to cycle to the next home player.
- Use the handedness control to move the joystick to the right side and the action cluster to the left.

The joystick uses Pointer Events, pointer capture, a 12% radial dead zone, and clamped normalized input. Its pointer is tracked independently from action-button pointers so movement and an action can be used at the same time.

## Keyboard

| Key | Action |
| --- | --- |
| WASD / Arrow keys | Move |
| Shift | Sprint while moving |
| J | Pass |
| K | Shoot |
| L | Tackle |
| Tab | Switch player |

## Simulation mapping

Input is device-agnostic before it reaches the football engine. Screen-horizontal input maps to the pitch width axis; screen-vertical input maps to the pitch length axis. The match continues to advance at fixed 1/120-second simulation steps, with the current input state supplied on each update.

## Validation still required

Run the repository CI workflow for production build and TypeScript checks, then playtest on an actual Android touch screen. Desktop CI cannot validate real multi-touch behaviour, touch ergonomics, or low-end GPU performance.
