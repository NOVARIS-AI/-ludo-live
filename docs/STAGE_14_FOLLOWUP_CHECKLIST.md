# Stage 14 follow-up verification

## Automated checks

- [ ] Frontend production build
- [ ] TypeScript type-check
- [ ] Cloudflare Worker bundle validation
- [ ] Cloudflare Pages artifact packaging

## Manual match checks

- [ ] Score a goal and confirm the replay starts, slows near the strike and returns to kickoff.
- [ ] Skip a replay and confirm the match resumes exactly once.
- [ ] Confirm the scorer celebration and conceding-team reaction are visible in the 3D world.
- [ ] Confirm the highlights timeline records goals, shots, headers, through-ball attacks and skill plays, and clears on a new match.
- [ ] Confirm the crowd movement remains subtle and stable on a mobile device.
- [ ] Check memory use and frame pacing on a lower-memory Android phone.

The current presentation additions are committed on `aurora-fc-migration`. Automated CI is not a substitute for device playtesting.
