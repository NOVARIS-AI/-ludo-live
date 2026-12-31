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

## Player personality and attributes

Every generated AURORA FC player now receives a stable, role-aware attribute profile: pace, dribbling, ball control, passing, shooting, defending, physicality, stamina, flair, aerial ability and agility. The overall rating is weighted by position, so a defender is assessed differently from a forward or goalkeeper. These are original fictional roster ratings, not real-player data.

The adapter applies the ratings at the simulation boundary while retaining Open Clutch XI as the match authority:

- Pace adjusts each player's movement input scale; agility adjusts their steering response.
- Ball control modifies the movement scale while carrying the ball.
- Dribbling and flair tune the upstream skill burst and evade windows.
- Stamina tunes sprint drain and recovery; passing, shooting and aerial ability tune execution-error scaling for their corresponding kick types.
- The squad list and selected-player panel expose overall rating and core attributes.

The modifiers are intentionally conservative and bounded. They do not replace the upstream physics, match rules, AI decision system or ball-contact logic. Balance and Android playtesting are still required.

## Stage 3 — advanced skill moves

The advanced move layer is implemented through the pinned simulation's existing skill command and ball/player state, not by swapping in an animation-only effect. The player must be close enough to a free ball to execute the move. The existing Open Clutch XI ball and player physics remain authoritative.

| Move | Touch gesture | Keyboard | Minimum skill stars |
| --- | --- | --- | ---: |
| Step-over | Tap skill pad | E | 1 |
| Double touch | Swipe horizontally | R | 3 |
| Roulette | Draw a clockwise circle | T | 3 |
| Marseille turn | Draw an anticlockwise circle | Y | 4 |
| Elastico | Swipe diagonally forward | G | 4 |
| Rainbow flick | Double-tap skill pad | B | 5 |

The move rating is calculated from each fictional player's dribbling and flair. Players below a move's star requirement fall back to the engine's basic skill rather than receiving the advanced move. Double touch creates a lateral exit touch; roulette and Marseille turn rotate the player's exit direction and release the ball into the new lane; elastico applies an outward/inward-style exit impulse and sidespin; rainbow flick adds a lofted ball impulse and player jump.

The 3D renderer adds distinct procedural body turns/leans for the advanced move styles. These are presentation cues, not claims of dedicated captured mocap clips; dedicated move animations and further collision/possession tuning remain future work. Real-device gesture testing and CI are required before calling the stage verified.
