import type { Match } from '../../vendor/open-clutch-xi/src/sim/match';
import { Anim } from '../../vendor/open-clutch-xi/src/sim/player';
import type { Player, PlayerCommand, KickRequest } from '../../vendor/open-clutch-xi/src/sim/player';
import { deriveAuroraPlayerIntelligence, playerMovementIntentFactor } from './auroraPlayerIntelligence';

export type AuroraSkillMove = 'doubleTouch' | 'roulette' | 'marseille' | 'elastico' | 'rainbow';

export type PlayerAttributes = {
  pace: number;
  dribbling: number;
  ballControl: number;
  passing: number;
  shooting: number;
  defending: number;
  physical: number;
  stamina: number;
  flair: number;
  aerial: number;
  agility: number;
  overall: number;
  skillStars: number;
};

const roleBases = {
  GK: { pace: 52, dribbling: 48, ballControl: 62, passing: 62, shooting: 35, defending: 48, physical: 68, stamina: 66, flair: 42, aerial: 72, agility: 55 },
  DEF: { pace: 66, dribbling: 58, ballControl: 63, passing: 66, shooting: 48, defending: 82, physical: 80, stamina: 78, flair: 48, aerial: 76, agility: 62 },
  MID: { pace: 70, dribbling: 76, ballControl: 79, passing: 82, shooting: 68, defending: 67, physical: 68, stamina: 84, flair: 72, aerial: 62, agility: 78 },
  FWD: { pace: 83, dribbling: 84, ballControl: 82, passing: 70, shooting: 85, defending: 43, physical: 72, stamina: 78, flair: 84, aerial: 78, agility: 84 },
} as const;

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

function seededVariation(id: number, key: string): number {
  let hash = (id + 1) * 2654435761;
  for (let i = 0; i < key.length; i += 1) hash = Math.imul(hash ^ key.charCodeAt(i), 16777619);
  return (Math.abs(hash >>> 0) % 19) - 9;
}

/** Stable, role-aware original roster ratings; no real-world player likeness or licensed data. */
export function createPlayerAttributes(player: Pick<Player, 'id' | 'role'>): PlayerAttributes {
  const base = roleBases[player.role];
  const values = Object.fromEntries(
    Object.entries(base).map(([key, value]) => [key, clamp(value + seededVariation(player.id, key), 35, 96)]),
  ) as Omit<PlayerAttributes, 'overall'>;
  const weights = player.role === 'GK'
    ? { defending: 0.28, aerial: 0.2, ballControl: 0.14, passing: 0.12, agility: 0.1, physical: 0.08, stamina: 0.08 }
    : player.role === 'DEF'
      ? { defending: 0.24, physical: 0.16, pace: 0.13, aerial: 0.12, passing: 0.1, stamina: 0.1, ballControl: 0.07, agility: 0.08 }
      : player.role === 'MID'
        ? { passing: 0.2, ballControl: 0.16, dribbling: 0.14, stamina: 0.12, agility: 0.1, defending: 0.1, pace: 0.08, shooting: 0.1 }
        : { shooting: 0.22, pace: 0.17, dribbling: 0.17, ballControl: 0.14, agility: 0.1, physical: 0.08, aerial: 0.07, passing: 0.05 };
  const overall = Math.round(Object.entries(weights).reduce((sum, [key, weight]) => sum + values[key as keyof typeof values] * weight, 0) / Object.values(weights).reduce((a, b) => a + b, 0));
  const skillStars = clamp(Math.round((values.dribbling * 0.65 + values.flair * 0.35) / 20), 1, 5);
  return { ...values, overall, skillStars };
}

type MutableSteering = {
  steer: (x: number, z: number, dt: number) => void;
};

type SkillWorldMethods = {
  performSkill: (player: Player, direction: { x: number; z: number }) => void;
  auroraSkillMove?: AuroraSkillMove;
};
type SkillPlayerState = Player & { auroraSkillStyle?: number };

/**
 * Apply player personality at the simulation boundary. The upstream match remains authoritative;
 * these small per-player modifiers tune steering, skill windows and kick execution without forking it.
 */
export function installPlayerAttributeEffects(match: Match): Map<number, PlayerAttributes> {
  const ratings = new Map<number, PlayerAttributes>();
  const intelligenceByPlayer = new Map<number, ReturnType<typeof deriveAuroraPlayerIntelligence>>();
  const world = match.world;
  const skillWorld = world as unknown as SkillWorldMethods;

  for (const player of world.players) {
    const stats = createPlayerAttributes(player);
    ratings.set(player.id, stats);
    const intelligence = deriveAuroraPlayerIntelligence(player.role, stats);
    intelligenceByPlayer.set(player.id, intelligence);

    const steering = player as unknown as MutableSteering;
    const baseSteer = steering.steer.bind(player);
    const agilityFactor = 0.88 + stats.agility * 0.0024;
    steering.steer = (x, z, dt) => baseSteer(x, z, dt * agilityFactor);

    const baseMove = player.move.bind(player);
    player.move = (command: PlayerCommand, dt: number, hasBall: boolean) => {
      const originalX = command.move.x;
      const originalZ = command.move.z;
      const staminaBefore = player.stamina;
      const paceFactor = 0.94 + stats.pace * 0.0012;
      const controlFactor = hasBall ? 0.92 + stats.ballControl * 0.0008 : 1;
      const intentFactor = playerMovementIntentFactor(intelligence, hasBall);
      const scale = paceFactor * controlFactor * intentFactor;
      command.move.x = clamp(originalX * scale, -1, 1);
      command.move.z = clamp(originalZ * scale, -1, 1);
      try {
        baseMove(command, dt, hasBall);
      } finally {
        command.move.x = originalX;
        command.move.z = originalZ;
      }
      const staminaDelta = player.stamina - staminaBefore;
      const staminaFactor = staminaDelta < 0
        ? clamp(1.3 - stats.stamina * 0.006, 0.7, 1.2)
        : clamp(0.75 + stats.stamina * 0.005, 0.8, 1.25);
      player.stamina = clamp(staminaBefore + staminaDelta * staminaFactor, 0, 1);
    };
  }

  const baseSkill = skillWorld.performSkill.bind(world);
  skillWorld.performSkill = (player, direction) => {
    const ball = world.ball;
    const stats = ratings.get(player.id);
    const requested = skillWorld.auroraSkillMove;
    skillWorld.auroraSkillMove = undefined;
    if (!stats || ball.heldBy !== null || Math.hypot(ball.pos.x - player.pos.x, ball.pos.z - player.pos.z) > 1.9) return;

    const minimumStars: Record<AuroraSkillMove, number> = {
      doubleTouch: 3, roulette: 3, marseille: 4, elastico: 4, rainbow: 5,
    };
    const move = requested && stats.skillStars >= minimumStars[requested] ? requested : undefined;
    baseSkill(player, direction);
    player.burst *= 0.78 + stats.dribbling * 0.004;
    player.evade *= 0.76 + stats.flair * 0.0042;

    const facingX = Math.cos(player.facing);
    const facingZ = Math.sin(player.facing);
    const side = direction.x * -facingZ + direction.z * facingX;
    const sideSign = side < 0 ? -1 : 1;
    const directionLength = Math.hypot(direction.x, direction.z);
    const exitX = directionLength > 0.2 ? direction.x / directionLength : facingX;
    const exitZ = directionLength > 0.2 ? direction.z / directionLength : facingZ;
    const playerState = player as SkillPlayerState;

    if (move === 'doubleTouch') {
      const lateralX = -facingZ * sideSign;
      const lateralZ = facingX * sideSign;
      ball.vel.set(lateralX * 3.5 + facingX * 1.8, 0, lateralZ * 3.5 + facingZ * 1.8);
      player.vel.set(lateralX * 2.4 + facingX * 2.1, lateralZ * 2.4 + facingZ * 2.1);
      player.facing = Math.atan2(lateralZ + facingZ * 0.35, lateralX + facingX * 0.35);
      player.setAnim(Anim.Skill, 0.38);
      playerState.auroraSkillStyle = 1;
    } else if (move === 'roulette' || move === 'marseille') {
      const turn = (move === 'roulette' ? sideSign : -sideSign) * Math.PI * 2;
      player.facing += turn;
      const outX = Math.cos(player.facing);
      const outZ = Math.sin(player.facing);
      ball.vel.set(outX * 3.9, 0, outZ * 3.9);
      player.vel.set(outX * 2.9, outZ * 2.9);
      player.burst = Math.max(player.burst, 0.48 + stats.dribbling * 0.003);
      player.setAnim(Anim.Skill, 0.46);
      playerState.auroraSkillStyle = move === 'roulette' ? 2 : 3;
    } else if (move === 'elastico') {
      const lateralX = -facingZ * sideSign;
      const lateralZ = facingX * sideSign;
      ball.vel.set(facingX * 3.4 + lateralX * 2.2, 0, facingZ * 3.4 + lateralZ * 2.2);
      ball.spin.y = -sideSign * (3.2 + stats.flair * 0.035);
      player.vel.set(exitX * 3.7, exitZ * 3.7);
      player.setAnim(Anim.Skill, 0.4);
      playerState.auroraSkillStyle = 4;
    } else if (move === 'rainbow') {
      ball.pos.y = Math.max(ball.pos.y, 0.22);
      ball.vel.set(facingX * 2.8, 4.4, facingZ * 2.8);
      ball.spin.y = sideSign * 2.1;
      player.vy = Math.max(player.vy, 1.9);
      player.noControl = Math.max(player.noControl, 0.16);
      player.setAnim(Anim.Skill, 0.48);
      playerState.auroraSkillStyle = 5;
    }
  };

  const baseApplyKick = world.applyKick.bind(world);
  world.applyKick = (player, request: KickRequest, throwRoll: boolean) => {
    const stats = ratings.get(player.id);
    const intelligence = intelligenceByPlayer.get(player.id);
    if (stats) {
      const relevant = request.kind === 'pass' || request.kind === 'through' || request.kind === 'lob'
        ? stats.passing
        : request.kind === 'header'
          ? stats.aerial
          : request.kind === 'shot' || request.kind === 'chip'
            ? stats.shooting
            : null;
      if (relevant !== null) request.error = (request.error ?? 0.02) * clamp(1.3 - relevant * 0.006, 0.7, 1.15);
      if (intelligence) request.error = (request.error ?? 0.02) * clamp(1.08 - intelligence.execution * 0.08, 0.96, 1.04);
    }
    baseApplyKick(player, request, throwRoll);
  };

  return ratings;
}
