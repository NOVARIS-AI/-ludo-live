# AURORA FC input controls

## Touch devices

- Drag the analogue stick to move the selected player.
- Hold **SPRINT** while moving.
- Tap **PASS** for a ground pass; double-tap **PASS** for a lofted pass / contextual cross.
- Tap **SHOOT** for a shot; double-tap **SHOOT** for an aerial strike attempt. When the ball is at head height and the player reaches it, the simulation converts the contact into a header.
- Tap **THROUGH** to send a pass into space.
- Tap **LOB / CROSS** for a lofted ball.
- Tap **SKILL MOVE** for a step-over.
- Swipe **SKILL MOVE** sideways or forwards for a directional feint and cut.
- Swipe **SKILL MOVE** backwards for a drag-back and turn.
- Tap **TACKLE** for a standing tackle or **SLIDE** for a sliding tackle.
- Tap **SWITCH** to cycle to the next home player.
- Use the handedness control to swap the joystick and action cluster.

The joystick uses Pointer Events, pointer capture, a 12% radial dead zone and clamped normalized input. Its pointer is tracked independently from action-button and skill-gesture pointers so movement and actions can be combined. Double-tap recognition waits 230 ms and only pairs taps on the same action button.

## Keyboard

| Key | Action |
| --- | --- |
| WASD / Arrow keys | Move |
| Shift | Sprint |
| J / K / L | Pass / Shoot / Tackle |
| E | Skill move in the current movement direction (neutral = step-over) |
| U / I | Through ball / Lofted ball |
| H | Aerial strike / contextual header attempt |
| X | Sliding tackle |
| Tab | Switch player |

## Simulation mapping

The adapter uses the pinned Open Clutch XI `InputFrame` actions for `skill`, `through` and `lob`. Its simulation handles the step-over, drag-back and directional feint/cut, including the burst and defender wrong-footing window. Aerial heading is contextual: a pending kick meeting the ball in the engine's head-height band becomes a header and sets the upstream Header animation state.

The 3D renderer now displays simulation player elevation and ball elevation. The available character animation pack does not contain a dedicated football skill-move clip, so skill presentation currently adds a brief procedural body feint while the simulation handles the real ball movement.

## Validation still required

GitHub Actions production build and TypeScript checks must complete successfully. Real Android multi-touch playtesting is still required to validate touch ergonomics, double-tap timing and low-end GPU performance.
