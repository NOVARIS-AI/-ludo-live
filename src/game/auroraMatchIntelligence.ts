import type { AIProfile, Formation } from '../../vendor/open-clutch-xi/src/sim/config';
import type { AuroraOpponentThreat } from './auroraOpponentIntelligence';

export type AuroraMatchThreatLevel = 'quiet' | 'building' | 'danger';

export interface AuroraMatchIntelligenceContext {
  possession: boolean;
  /** Team-relative ball progress: -1 is own goal, +1 is opponent goal. */
  ballProgress: number;
  /** Normalised pitch width (-1..1). */
  ballSide: number;
  ballHeight: number;
  opponentThreat: AuroraOpponentThreat;
}

export interface AuroraMatchIntelligence {
  level: AuroraMatchThreatLevel;
  danger: number;
  keeperAlert: number;
  defensiveCompactness: number;
}

/**
 * Converts the live match picture into bounded defensive/keeper readiness.
 * This deliberately tunes existing TeamBrain parameters; it does not simulate
 * saves, move the goalkeeper directly, or replace the upstream match engine.
 */
export function deriveMatchIntelligence(
  baseProfile: AIProfile,
  baseFormation: Formation,
  context: AuroraMatchIntelligenceContext,
): { profile: AIProfile; formation: Formation; intelligence: AuroraMatchIntelligence } {
  const ownHalfDanger = context.possession ? 0 : clamp((-context.ballProgress - 0.08) / 0.82, 0, 1);
  const centralLane = 1 - clamp(Math.abs(context.ballSide) / 0.72, 0, 1);
  const aerialBall = clamp((context.ballHeight - 0.55) / 1.8, 0, 1);
  const threatBonus = context.opponentThreat === 'through' || context.opponentThreat === 'direct'
    ? 0.12
    : context.opponentThreat === 'shooting' || context.opponentThreat === 'central' ? 0.08 : 0;
  const danger = clamp(ownHalfDanger * (0.72 + centralLane * 0.28) + threatBonus, 0, 1);
  const keeperAlert = clamp(danger * (0.82 + aerialBall * 0.18), 0, 1);
  const level: AuroraMatchThreatLevel = danger >= 0.62 ? 'danger' : danger >= 0.24 ? 'building' : 'quiet';
  const defensiveCompactness = clamp(danger * (context.opponentThreat === 'wide' ? 0.55 : 0.9), 0, 1);

  const profile: AIProfile = {
    ...baseProfile,
    // gkReaction is an interval in the upstream profile: lower means quicker response.
    gkReaction: clamp(baseProfile.gkReaction - keeperAlert * 0.055, 0.07, 0.65),
    gkPositioning: clamp(baseProfile.gkPositioning + keeperAlert * 0.075, 0.2, 1),
    intercept: clamp(baseProfile.intercept + defensiveCompactness * 0.055, 0.05, 1),
    markDistance: clamp(baseProfile.markDistance - defensiveCompactness * 0.22, 1.1, 5),
  };

  const widthFactor = context.opponentThreat === 'wide'
    ? 1 + defensiveCompactness * 0.08
    : 1 - defensiveCompactness * 0.075;
  const depthShift = -danger * 0.075;
  const formation: Formation = {
    ...baseFormation,
    name: baseFormation.name + '-match-' + level,
    slots: baseFormation.slots.map((slot) => ({
      ...slot,
      fx: clamp(slot.fx + (slot.role === 'DEF' ? depthShift : depthShift * 0.35), -0.95, 0.82),
      fz: clamp(slot.fz * widthFactor, -0.94, 0.94),
    })),
  };

  return {
    profile,
    formation,
    intelligence: { level, danger, keeperAlert, defensiveCompactness },
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
