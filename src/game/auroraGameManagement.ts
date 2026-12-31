import type { AIProfile, Formation } from '../../vendor/open-clutch-xi/src/sim/config';

export type AuroraGamePlan = 'balanced' | 'protect-lead' | 'chase-goal' | 'conserve-energy' | 'sustain-pressure';

export interface AuroraGameManagementContext {
  minute: number;
  goalsFor: number;
  goalsAgainst: number;
  averageStamina: number;
  possession: boolean;
  ballProgress: number;
}

export interface AuroraGameManagementResult {
  profile: AIProfile;
  formation: Formation;
  plan: AuroraGamePlan;
  risk: number;
}

/**
 * Match-state manager. It selects a restrained risk profile from score, time,
 * possession and squad energy, always deriving from the original team profile.
 */
export function deriveGameManagement(
  baseProfile: AIProfile,
  baseFormation: Formation,
  context: AuroraGameManagementContext,
): AuroraGameManagementResult {
  const stamina = clamp(context.averageStamina, 0, 1);
  const goalDifference = context.goalsFor - context.goalsAgainst;
  let plan: AuroraGamePlan = 'balanced';

  if (context.minute >= 70 && goalDifference > 0) plan = 'protect-lead';
  else if (context.minute >= 58 && goalDifference < 0) plan = 'chase-goal';
  else if (stamina < 0.38) plan = 'conserve-energy';
  else if (context.possession && context.ballProgress > 0.32 && stamina > 0.58) plan = 'sustain-pressure';

  const energyFactor = clamp((stamina - 0.25) / 0.55, 0.25, 1);
  const profile: AIProfile = { ...baseProfile };
  let depthShift = 0;
  let widthFactor = 1;
  let risk = 0.5;

  switch (plan) {
    case 'protect-lead':
      risk = 0.24;
      profile.press = clamp(baseProfile.press - 0.09, 0.02, 1);
      profile.runs = clamp(baseProfile.runs - 0.08, 0.05, 1);
      profile.markDistance = clamp(baseProfile.markDistance - 0.12, 1.1, 5);
      depthShift = -0.075;
      widthFactor = 0.9;
      break;
    case 'chase-goal':
      risk = 0.82;
      profile.press = clamp(baseProfile.press + 0.12 * energyFactor, 0.02, 1);
      profile.runs = clamp(baseProfile.runs + 0.13 * energyFactor, 0.05, 1);
      profile.vision = clamp(baseProfile.vision + 0.055, 0.2, 1);
      profile.shotThreshold = clamp(baseProfile.shotThreshold - 0.025, 0.06, 0.5);
      depthShift = 0.085 * energyFactor;
      widthFactor = 1.04;
      break;
    case 'conserve-energy':
      risk = 0.38;
      profile.press = clamp(baseProfile.press - 0.075, 0.02, 1);
      profile.runs = clamp(baseProfile.runs - 0.09, 0.05, 1);
      depthShift = -0.035;
      widthFactor = 0.96;
      break;
    case 'sustain-pressure':
      risk = 0.68;
      profile.runs = clamp(baseProfile.runs + 0.045, 0.05, 1);
      profile.vision = clamp(baseProfile.vision + 0.035, 0.2, 1);
      depthShift = 0.035;
      break;
    default:
      break;
  }

  const formation: Formation = {
    ...baseFormation,
    name: baseFormation.name + '-plan-' + plan,
    slots: baseFormation.slots.map((slot) => ({
      ...slot,
      fx: clamp(slot.fx + depthShift * (slot.role === 'DEF' ? 0.9 : 1), -0.95, 0.82),
      fz: clamp(slot.fz * widthFactor, -0.94, 0.94),
    })),
  };

  return { profile, formation, plan, risk };
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
