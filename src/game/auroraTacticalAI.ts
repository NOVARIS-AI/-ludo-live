import type { AIProfile, Formation } from '../../vendor/open-clutch-xi/src/sim/config';
import type { PlayerAttributes } from './playerAttributes';

export type AuroraTacticalMode = 'balanced' | 'press' | 'protect' | 'possession' | 'overload';

export interface AuroraTacticalContext {
  minute: number;
  goalsFor: number;
  goalsAgainst: number;
  /** Ball position in attacking-direction coordinates, normalised to half-pitch. */
  ballProgress: number;
  /** Ball position across the pitch, normalised to half-width (-1..1). */
  ballSide: number;
  possession: boolean;
  averageStamina: number;
  keeper?: PlayerAttributes;
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const average = (players: PlayerAttributes[], pick: (player: PlayerAttributes) => number, fallback = 70) =>
  players.length ? players.reduce((sum, player) => sum + pick(player), 0) / players.length : fallback;

/**
 * A deterministic tactical layer around the pinned TeamBrain. The upstream simulation retains
 * control of individual decisions; AURORA adapts its tactical profile and fluid team shape.
 */
export function deriveAuroraTacticalProfile(
  base: AIProfile,
  baseFormation: Formation,
  players: PlayerAttributes[],
  context: AuroraTacticalContext,
): { profile: AIProfile; formation: Formation; mode: AuroraTacticalMode } {
  const pace = average(players, (player) => player.pace);
  const agility = average(players, (player) => player.agility);
  const passing = average(players, (player) => player.passing);
  const shooting = average(players, (player) => player.shooting);
  const defending = average(players, (player) => player.defending);
  const flair = average(players, (player) => player.flair);
  const control = average(players, (player) => player.ballControl);
  const stamina = clamp(context.averageStamina, 0, 1);
  const goalDifference = context.goalsFor - context.goalsAgainst;

  let mode: AuroraTacticalMode = 'balanced';
  if (context.minute >= 58 && goalDifference < 0) mode = 'press';
  else if (context.minute >= 72 && goalDifference > 0) mode = 'protect';
  else if (context.possession && context.ballProgress > 0.38 && Math.abs(context.ballSide) > 0.28) mode = 'overload';
  else if (context.possession) mode = 'possession';

  const pressShift = mode === 'press' ? 0.2 : mode === 'protect' ? -0.14 : mode === 'overload' ? 0.1 : 0;
  const runShift = mode === 'press' ? 0.18 : mode === 'protect' ? -0.13 : mode === 'overload' ? 0.14 : mode === 'possession' ? -0.025 : 0;
  const forwardZoneShift = context.ballProgress > 0.45 ? 0.035 : context.ballProgress < -0.35 ? -0.025 : 0;

  const profile: AIProfile = {
    ...base,
    reaction: clamp(base.reaction - (agility - 70) * 0.0011 - (control - 70) * 0.00035, 0.08, 0.8),
    decisionInterval: clamp(base.decisionInterval - (passing - 70) * 0.0011, 0.12, 0.9),
    decisionNoise: clamp(base.decisionNoise - (control - 70) * 0.0011, 0.015, 0.5),
    passError: clamp(base.passError * (1 - (passing - 70) * 0.004), 0.008, 0.25),
    shotError: clamp(base.shotError * (1 - (shooting - 70) * 0.004), 0.008, 0.25),
    press: clamp(base.press + (defending - 70) * 0.0022 + (stamina - 0.65) * 0.22 + pressShift + forwardZoneShift, 0.02, 1),
    intercept: clamp(base.intercept + (defending - 70) * 0.0025 + (agility - 70) * 0.001 + pressShift * 0.35, 0.05, 1),
    tackle: clamp(base.tackle + (defending - 70) * 0.0028 + (physicalAverage(players) - 70) * 0.001, 0.05, 1),
    gkReaction: clamp(base.gkReaction - ((context.keeper?.agility ?? 70) - 70) * 0.0014, 0.07, 0.65),
    gkPositioning: clamp(base.gkPositioning + ((context.keeper?.defending ?? 70) - 70) * 0.002, 0.2, 1),
    vision: clamp(base.vision + (passing - 70) * 0.0018 + (mode === 'press' ? 0.06 : mode === 'possession' ? 0.08 : 0), 0.2, 1),
    markDistance: clamp(base.markDistance - (defending - 70) * 0.007 + (mode === 'protect' ? -0.18 : 0), 1.1, 5),
    runs: clamp(base.runs + (pace - 70) * 0.002 + (flair - 70) * 0.001 + runShift, 0.05, 1),
    shotThreshold: clamp(base.shotThreshold - (shooting - 70) * 0.0012 + (mode === 'protect' ? 0.025 : 0), 0.06, 0.5),
  };

  // Fluid shape: the original formation remains the source of player roles and spacing.
  // Only bounded offsets are applied, so teams keep their identity while changing phase shape.
  const depth = mode === 'press' ? 0.13 : mode === 'protect' ? -0.12 : mode === 'overload' ? 0.09 : mode === 'possession' ? 0.055 : 0;
  const width = mode === 'protect' ? 0.78 : mode === 'possession' ? 1.12 : mode === 'overload' ? 0.94 : mode === 'press' ? 1.02 : 1;
  const ballSide = clamp(context.ballSide, -1, 1);
  const formation: Formation = {
    name: baseFormation.name + '-' + mode,
    slots: baseFormation.slots.map((slot) => {
      const roleDepth = slot.role === 'DEF' ? depth * 0.9 : slot.role === 'FWD' ? depth * 0.72 : depth;
      let fz = slot.fz * width;
      if (mode === 'overload') fz = fz * 0.7 + ballSide * 0.18;
      return {
        ...slot,
        fx: clamp(slot.fx + roleDepth, -0.9, 0.78),
        fz: clamp(fz, -0.9, 0.9),
      };
    }),
  };

  return { profile, formation, mode };
}

function physicalAverage(players: PlayerAttributes[]): number {
  return average(players, (player) => player.physical);
}
