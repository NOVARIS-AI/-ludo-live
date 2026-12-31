export type AuroraOpponentThreat = 'balanced' | 'wide' | 'central' | 'direct' | 'through' | 'shooting';

export interface AuroraOpponentRead {
  samples: number;
  confidence: number;
  wide: number;
  central: number;
  direct: number;
  through: number;
  shooting: number;
  threat: AuroraOpponentThreat;
}

/**
 * Match-local opponent memory. It records only observed kick outcomes and origin zones;
 * no network calls, persistent identifiers, or heavyweight model inference are involved.
 */
export class AuroraOpponentModel {
  private samples = 0;
  private wide = 0;
  private central = 0;
  private direct = 0;
  private through = 0;
  private shooting = 0;

  observe(
    kind: string,
    fromX: number,
    fromZ: number,
    attackDirection: 1 | -1,
    pitchLength: number,
    pitchWidth: number,
  ): void {
    const channel = Math.abs(fromZ) / Math.max(1, pitchWidth / 2);
    const progress = (fromX * attackDirection) / Math.max(1, pitchLength / 2);
    this.samples += 1;
    // Running averages make the memory bounded regardless of match length.
    const n = Math.min(this.samples, 40);
    const blend = 1 / n;
    const isWide = channel >= 0.58;
    const isCentral = channel <= 0.28;
    const isDirect = kind === 'lob' || kind === 'clear' || (kind === 'chip' && progress < 0.45);
    const isThrough = kind === 'through';
    const isShooting = kind === 'shot' || kind === 'header' || kind === 'chip';
    this.wide += ((isWide ? 1 : 0) - this.wide) * blend;
    this.central += ((isCentral ? 1 : 0) - this.central) * blend;
    this.direct += ((isDirect ? 1 : 0) - this.direct) * blend;
    this.through += ((isThrough ? 1 : 0) - this.through) * blend;
    this.shooting += ((isShooting ? 1 : 0) - this.shooting) * blend;
  }

  read(): AuroraOpponentRead {
    const confidence = Math.min(1, this.samples / 8);
    const scores: Array<[AuroraOpponentThreat, number]> = [
      ['wide', this.wide],
      ['central', this.central],
      ['direct', this.direct],
      ['through', this.through],
      ['shooting', this.shooting],
    ];
    const [threat, strength] = scores.reduce((best, item) => item[1] > best[1] ? item : best, ['balanced', 0] as [AuroraOpponentThreat, number]);
    return {
      samples: this.samples,
      confidence,
      wide: this.wide,
      central: this.central,
      direct: this.direct,
      through: this.through,
      shooting: this.shooting,
      threat: confidence >= 0.5 && strength >= 0.34 ? threat : 'balanced',
    };
  }

  reset(): void {
    this.samples = 0;
    this.wide = 0;
    this.central = 0;
    this.direct = 0;
    this.through = 0;
    this.shooting = 0;
  }
}

export function applyOpponentResponse<T extends { slots: Array<{ role: string; fx: number; fz: number }>; name: string }>(
  profile: {
    press: number;
    intercept: number;
    markDistance: number;
    runs: number;
  },
  formation: T,
  read: AuroraOpponentRead,
): { profile: typeof profile; formation: T; threat: AuroraOpponentThreat } {
  const confidence = read.confidence;
  const strength = confidence * 0.22;
  const nextProfile = { ...profile };
  let widthFactor = 1;
  let depthShift = 0;

  switch (read.threat) {
    case 'wide':
      widthFactor = 1 + strength;
      nextProfile.press = Math.max(0.02, nextProfile.press - strength * 0.12);
      nextProfile.intercept = Math.min(1, nextProfile.intercept + strength * 0.08);
      break;
    case 'central':
      widthFactor = 1 - strength;
      nextProfile.markDistance = Math.max(1.1, nextProfile.markDistance - strength * 0.45);
      nextProfile.intercept = Math.min(1, nextProfile.intercept + strength * 0.1);
      break;
    case 'direct':
    case 'through':
      depthShift = -strength * 0.22;
      nextProfile.press = Math.max(0.02, nextProfile.press - strength * 0.16);
      nextProfile.markDistance = Math.max(1.1, nextProfile.markDistance - strength * 0.25);
      break;
    case 'shooting':
      widthFactor = 1 - strength * 0.45;
      nextProfile.markDistance = Math.max(1.1, nextProfile.markDistance - strength * 0.5);
      nextProfile.intercept = Math.min(1, nextProfile.intercept + strength * 0.12);
      break;
    default:
      break;
  }

  const nextFormation = {
    ...formation,
    name: formation.name + '-read-' + read.threat,
    slots: formation.slots.map((slot) => ({
      ...slot,
      fx: Math.max(-0.95, Math.min(0.82, slot.fx + (slot.role === 'DEF' ? depthShift : depthShift * 0.35))),
      fz: Math.max(-0.94, Math.min(0.94, slot.fz * widthFactor)),
    })),
  } as T;

  return { profile: nextProfile, formation: nextFormation, threat: read.threat };
}
