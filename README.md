# AURORA FC — World Football
AURORA FC is the football-game migration on the `aurora-fc-migration` branch. The former Ludo Live `main` branch is untouched.

## Current implementation
- Replaced the Ludo frontend entry experience with an original football match-centre interface.
- 22-player, 11-a-side tactical pitch with selectable players and a moving ball.
- Match clock, scoreline, kick-off/pause/reset, speed control and match feed.
- Formation selector (4-3-3, 4-4-2, 3-5-2) and AI difficulty selector.
- Responsive mobile layout and squad-management view.
- Added a procedural Three.js 3D match-world preview with pitch markings, basic stadium stands, 22 placeholder player figures, ball positioning and responsive WebGL rendering.

## Honest build status
This is the first migration milestone: a browser-based match simulation prototype. It is **not yet the finished 3D football game**. The current branch does not yet include the previously developed GLB player/stadium assets, skeletal animation, Jolt physics integration, authoritative 11v11 football rules, career persistence, multiplayer, or real-device QA. The match movement is a lightweight presentation simulation, not production football AI. Those are subsequent engineering milestones and must be implemented and tested before calling this release complete.

## Development
```bash
npm install
npm run dev
npm run build
npm run typecheck
```
