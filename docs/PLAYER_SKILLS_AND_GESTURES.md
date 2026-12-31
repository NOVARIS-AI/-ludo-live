# AURORA FC contextual gestures and skill moves

AURORA FC maps touch and keyboard gestures to the pinned Open Clutch XI simulation. The upstream engine is the authority for ball contact, player skill actions, and animation state; the UI does not fake a move by merely playing an animation.

## Touch gestures

| Input | Match action |
| --- | --- |
| Tap PASS | Assisted ground pass |
| Double-tap PASS | Lofted pass (usable as a cross from wide areas) |
| Tap SHOOT | Assisted shot |
| Double-tap SHOOT | Aerial shot attempt; if the ball reaches head height, the simulation converts the contact into a header |
| Tap THROUGH | Through ball into space |
| Tap LOB PASS | Lofted ball |
| Tap SKILL MOVE | Step-over / stationary feint |
| Swipe SKILL MOVE left or right | Directional feint and cut |
| Swipe SKILL MOVE forward | Knock-on / directional cut into space |
| Swipe SKILL MOVE backwards | Drag-back and turn |
| Tap TACKLE | Standing tackle |
| Tap SLIDE | Sliding tackle |
| Hold SPRINT while moving | Sprint |
| Tap SWITCH | Select the next home player |

The double-tap recogniser waits 230 ms before dispatching a single tap. The second tap only forms a double tap with the same button, so a quick pass followed by a shot cannot accidentally become a lob.

## Keyboard

| Key | Action |
| --- | --- |
| WASD / Arrow keys | Move |
| Shift | Sprint |
| J / K / L | Pass / Shoot / Tackle |
| E | Skill move in the current movement direction (neutral = step-over) |
| U / I | Through ball / Lofted ball |
| H | Aerial shot/header attempt |
| X | Sliding tackle |
| Tab | Switch player |

## Simulation behaviour

The pinned upstream `InputFrame` explicitly supports `through`, `lob`, and `skill` actions. Its human command layer turns a skill input into a simulation `PlayerCommand.skill`. The world performs a step-over when the skill direction is neutral, a drag-back when the input points behind the player, and a directional feint/cut otherwise. The engine also gives the player a short burst and evade window and can wrong-foot nearby defenders.

Aerial heading is contextual rather than a separate animation-only command. When a pending kick meets the ball at the engine's configured head-height band, the world changes the kick kind to `header` and plays the `Header` animation. Double-tap SHOOT therefore requests an aerial strike; actual heading depends on the ball height and player being in reach at contact.

## Validation

The adapter and controls have been wired to the pinned upstream input schema. CI build/type-check and real-device multi-touch playtesting are still required before this feature can be called fully verified.
