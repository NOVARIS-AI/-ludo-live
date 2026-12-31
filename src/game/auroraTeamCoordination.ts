import type { AIProfile, Formation } from '../../vendor/open-clutch-xi/src/sim/config';

export type AuroraCoordinationMode = 'support' | 'overlap' | 'press-trap' | 'recovery';

export interface AuroraCoordinationContext {
  possession: boolean;
  ballProgress: number;
  ballSide: number;
  averageStamina: number;
}

/**
 * A deterministic team-shape coordinator layered around the upstream TeamBrain.
 * It coordinates support lanes, full-back overlap space, pressing compactness and
 * recovery depth without replacing the simulation's player decision system.
 */
export function deriveTeamCoordination(
  baseProfile: AIProfile,
  baseFormation: Formation,
  context: AuroraCoordinationContext,
): { profile: AIProfile; formation: Formation; mode: AuroraCoordinationMode } {
  const wideChannel = Math.abs(context.ballSide) > 0.34;
  const advanced = context.ballProgress > 0.24;
  const lowStamina = context.averageStamina < 0.48;

  let mode: AuroraCoordinationMode;
  if (!context.possession && advanced && !lowStamina) mode = 'press-trap';
  else if (!context.possession || lowStamina) mode = 'recovery';
  else if (wideChannel && advanced) mode = 'overlap';
  else mode = 'support';

  const profile: AIProfile = { ...baseProfile };
  let depthShift = 0;
  let widthFactor = 1;
  let midfieldSupport = 0;

  switch (mode) {
    case 'support':
      profile.runs = Math.min(1, profile.runs + 0.045);
      profile.vision = Math.min(1, profile.vision + 0.035);
      midfieldSupport = 0.08;
      break;
    case 'overlap':
      profile.runs = Math.min(1, profile.runs + 0.085);
      profile.vision = Math.min(1, profile.vision + 0.025);
      depthShift = 0.075;
      midfieldSupport = 0.055;
      break;
    case 'press-trap':
      profile.press = Math.min(1, profile.press + 0.075);
      profile.intercept = Math.min(1, profile.intercept + 0.045);
      profile.markDistance = Math.max(1.1, profile.markDistance - 0.12);
      widthFactor = 0.92;
      depthShift = 0.025;
      break;
    case 'recovery':
      profile.press = Math.max(0.02, profile.press - 0.055);
      profile.runs = Math.max(0.05, profile.runs - 0.035);
      profile.markDistance = Math.min(5, profile.markDistance + 0.1);
      widthFactor = 0.96;
      depthShift = -0.055;
      break;
  }

  const ballSide = Math.max(-1, Math.min(1, context.ballSide));
  const formation: Formation = {
    ...baseFormation,
    name: baseFormation.name + '-coord-' + mode,
    slots: baseFormation.slots.map((slot) => {
      const isDefender = slot.role === 'DEF';
      const isMidfielder = slot.role === 'MID';
      const overlapRun = mode === 'overlap' && isDefender ? 0.09 : 0;
      const supportShift = isMidfielder ? ballSide * midfieldSupport : 0;
      const defensiveDepth = isDefender ? depthShift : depthShift * 0.45;
      return {
        ...slot,
        fx: Math.max(-0.92, Math.min(0.82, slot.fx + defensiveDepth + overlapRun)),
        fz: Math.max(-0.94, Math.min(0.94, slot.fz * widthFactor + supportShift)),
      };
    }),
  };

  return { profile, formation, mode };
}
