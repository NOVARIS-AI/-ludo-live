import type { AIProfile } from '../../vendor/open-clutch-xi/src/sim/config';
import type { PlayerAttributes } from './playerAttributes';
import type { AuroraOpponentRead } from './auroraOpponentIntelligence';

export type AuroraKeeperReadiness = 'set' | 'alert' | 'emergency';

export interface AuroraKeeperContext {
  stamina: number;
  danger: number;
  ballHeight: number;
  opponent: AuroraOpponentRead;
}

export interface AuroraKeeperIntelligence {
  readiness: AuroraKeeperReadiness;
  readinessScore: number;
  fatigue: number;
  aerialReadiness: number;
}

/**
 * Tunes the upstream goalkeeper brain from the actual keeper's attributes,
 * stamina and observed opponent tendencies. The upstream thinkKeeper routine
 * still owns positioning, shot prediction, dives, claims and distribution.
 */
export function deriveGoalkeeperIntelligence(
  baseProfile: AIProfile,
  keeper: PlayerAttributes | undefined,
  context: AuroraKeeperContext,
): { profile: AIProfile; intelligence: AuroraKeeperIntelligence } {
  const stats = keeper ?? {
    agility: 70, defending: 70, aerial: 70, physical: 70, stamina: 70,
  } as PlayerAttributes;
  const stamina = clamp(context.stamina, 0, 1);
  const fatigue = clamp((0.58 - stamina) / 0.58, 0, 1);
  const danger = clamp(context.danger, 0, 1);
  const aerialThreat = clamp((context.ballHeight - 0.45) / 2.1, 0, 1);
  const opponentPattern = clamp(
    context.opponent.confidence *
      (context.opponent.shooting * 0.55 + context.opponent.through * 0.25 + context.opponent.direct * 0.2),
    0,
    1,
  );
  const readinessScore = clamp(danger * 0.66 + opponentPattern * 0.2 + aerialThreat * 0.14, 0, 1);
  const athleticQuality = clamp(
    (stats.agility * 0.32 + stats.defending * 0.2 + stats.aerial * 0.26 + stats.physical * 0.12 + stats.stamina * 0.1) / 100,
    0.35,
    0.96,
  );
  const fatiguePenalty = 1 - fatigue * 0.58;
  const reactionBoost = readinessScore * athleticQuality * fatiguePenalty * 0.045;
  const aerialQuality = clamp((stats.aerial - 60) / 40, -0.6, 0.9);
  const positioningBoost = readinessScore * fatiguePenalty * (0.018 + aerialThreat * 0.035 * aerialQuality);
  const profile: AIProfile = {
    ...baseProfile,
    // Lower reaction interval means the existing upstream shot-reading routine reacts sooner.
    gkReaction: clamp(baseProfile.gkReaction - reactionBoost, 0.07, 0.65),
    gkPositioning: clamp(baseProfile.gkPositioning + positioningBoost, 0.2, 1),
  };
  const readiness: AuroraKeeperReadiness = readinessScore >= 0.66
    ? 'emergency'
    : readinessScore >= 0.28 ? 'alert' : 'set';
  return {
    profile,
    intelligence: {
      readiness,
      readinessScore,
      fatigue,
      aerialReadiness: clamp((stats.aerial / 100) * (1 - fatigue * 0.4) * (0.65 + aerialThreat * 0.35), 0, 1),
    },
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
