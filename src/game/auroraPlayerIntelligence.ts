import type { Role } from '../../vendor/open-clutch-xi/src/sim/config';
import type { PlayerAttributes } from './playerAttributes';

export type AuroraPlayerStyle =
  | 'sweeperKeeper'
  | 'ballPlayingDefender'
  | 'stopper'
  | 'deepPlaymaker'
  | 'boxToBox'
  | 'creator'
  | 'poacher'
  | 'targetForward'
  | 'wideRunner';

export interface AuroraPlayerIntelligence {
  style: AuroraPlayerStyle;
  role: Role;
  composure: number;
  awareness: number;
  mobility: number;
  creativity: number;
  discipline: number;
  offBallIntent: number;
  onBallControl: number;
  execution: number;
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const rating = (value: number) => clamp(value, 0, 100) / 100;

/**
 * Derive a deterministic player identity from the generated attributes.
 * This is deliberately lightweight: it runs once per player at match setup,
 * not inside the 120 Hz simulation loop.
 */
export function deriveAuroraPlayerIntelligence(
  role: Role,
  attributes: PlayerAttributes,
): AuroraPlayerIntelligence {
  const composure = rating(attributes.ballControl * 0.55 + attributes.passing * 0.25 + attributes.shooting * 0.2);
  const awareness = rating(attributes.defending * 0.4 + attributes.passing * 0.35 + attributes.stamina * 0.25);
  const mobility = rating(attributes.pace * 0.45 + attributes.agility * 0.35 + attributes.stamina * 0.2);
  const creativity = rating(attributes.flair * 0.45 + attributes.dribbling * 0.35 + attributes.passing * 0.2);
  const discipline = rating(attributes.defending * 0.55 + attributes.stamina * 0.25 + attributes.physical * 0.2);

  let style: AuroraPlayerStyle;
  if (role === 'GK') style = attributes.passing >= 68 && attributes.ballControl >= 60 ? 'sweeperKeeper' : 'stopper';
  else if (role === 'DEF') style = attributes.passing >= 70 && attributes.ballControl >= 64 ? 'ballPlayingDefender' : 'stopper';
  else if (role === 'MID') {
    style = attributes.passing >= 82 && attributes.flair >= 70
      ? 'creator'
      : attributes.stamina >= 82 && attributes.defending >= 68
        ? 'boxToBox'
        : 'deepPlaymaker';
  } else {
    style = attributes.shooting >= 82 && attributes.aerial >= 76
      ? 'poacher'
      : attributes.physical >= 78
        ? 'targetForward'
        : 'wideRunner';
  }

  const roleRunBias = role === 'FWD' ? 0.08 : role === 'MID' ? 0.035 : role === 'DEF' ? -0.025 : -0.12;
  const offBallIntent = clamp(0.72 + mobility * 0.16 + creativity * 0.08 + roleRunBias, 0.58, 1.08);
  const onBallControl = clamp(0.78 + composure * 0.12 + creativity * 0.1, 0.72, 1.04);
  const execution = clamp(0.72 + composure * 0.12 + awareness * 0.08 + mobility * 0.08, 0.7, 1.02);

  return {
    style,
    role,
    composure,
    awareness,
    mobility,
    creativity,
    discipline,
    offBallIntent,
    onBallControl,
    execution,
  };
}

/**
 * A small, bounded movement-intent adjustment. It never changes player speed
 * constants or physics and leaves goalkeeper movement conservative.
 */
export function playerMovementIntentFactor(
  intelligence: AuroraPlayerIntelligence,
  hasBall: boolean,
): number {
  if (intelligence.role === 'GK') return hasBall ? 0.98 : 0.94;
  if (hasBall) return clamp(intelligence.onBallControl, 0.88, 1.025);
  return clamp(intelligence.offBallIntent, 0.88, 1.045);
}
