# AURORA FC — World Football
AURORA FC is an original DLS-style mobile football game project: it aims for the accessible 11v11 match flow, squad building, progression and tournament experience associated with Dream League Soccer, while using original branding, UI, code and assets. It is not a copy of DLS proprietary source, art, teams or licensed content. Development takes place on the `aurora-fc-migration` branch. The former Ludo Live `main` branch is untouched.

## Current implementation
- Replaced the Ludo frontend entry experience with an original football match-centre interface.
- 22-player, 11-a-side tactical pitch with selectable players and a moving ball.
- Match clock, scoreline, kick-off/pause/reset, speed control and match feed.
- Formation selector (4-3-3, 4-4-2, 3-5-2) and AI difficulty selector.
- Responsive mobile layout and squad-management view.
- Added an interactive Three.js 3D match world with stadium stands, goals, pitch markings, floodlights, crowd placeholders, 22 procedural player rigs, running animation and orbit/zoom camera.
- Added on-pitch pass, shoot and sprint prototype controls.

## Honest build status
This is the first migration milestone: a browser-based match simulation prototype. It is **not yet the finished 3D football game**. The current branch does not yet include the previously developed GLB player/stadium assets, skeletal animation, Jolt physics integration, authoritative 11v11 football rules, career persistence, multiplayer, or real-device QA. The match movement is a lightweight presentation simulation, not production football AI. Those are subsequent engineering milestones and must be implemented and tested before calling this release complete.

## Development
```bash
npm install
npm run dev
npm run build
npm run typecheck
```
