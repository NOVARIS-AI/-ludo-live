import { Match } from '../../vendor/open-clutch-xi/src/sim/match';
import { FORMATIONS, type AIProfile, type Difficulty, type Formation } from '../../vendor/open-clutch-xi/src/sim/config';
import { emptyInput } from '../../vendor/open-clutch-xi/src/sim/human';
import { installPlayerAttributeEffects, type AuroraSkillMove, type PlayerAttributes } from './playerAttributes';
import { deriveAuroraTacticalProfile, type AuroraTacticalMode } from './auroraTacticalAI';
import { applyOpponentResponse, AuroraOpponentModel, type AuroraOpponentThreat } from './auroraOpponentIntelligence';
import { deriveTeamCoordination, type AuroraCoordinationMode } from './auroraTeamCoordination';
import { deriveMatchIntelligence, type AuroraMatchThreatLevel } from './auroraMatchIntelligence';
import { deriveGameManagement, type AuroraGamePlan } from './auroraGameManagement';
import { deriveGoalkeeperIntelligence, type AuroraKeeperReadiness } from './auroraGoalkeeperIntelligence';
import { AuroraReplayBuffer, AuroraReplayDirector, type AuroraReplayView } from './auroraMatchPresentation';

export type AuroraDifficulty = 'Amateur' | 'Pro' | 'World Class';
export type AuroraFormation = '4-3-3' | '4-4-2';

export interface AuroraCommand {
  moveX?: number;
  moveZ?: number;
  sprint?: boolean;
  pass?: boolean;
  shoot?: boolean;
  tackle?: boolean;
  slide?: boolean;
  through?: boolean;
  lob?: boolean;
  header?: boolean;
  skill?: { x: number; z: number };
  skillMove?: AuroraSkillMove;
}

export interface AuroraPlayer {
  id: number;
  name: string;
  side: 'home' | 'away';
  role: string;
  number: number;
  x: number;
  y: number;
  height: number;
  speed: number;
  animation: number;
  attributes: PlayerAttributes;
  skillStyle: number;
  facing: number;
  lean: number;
  intent: number;
  stamina: number;
  gaitPhase: number;
  mood: number;
  gesture: number;
  isGoalkeeper: boolean;
}

export interface AuroraSnapshot {
  players: AuroraPlayer[];
  ball: { x: number; y: number; height: number; velocity: { x: number; y: number; z: number }; spin: { x: number; y: number; z: number }; rotation: [number, number, number, number]; grounded: boolean };
  score: [number, number];
  minute: number;
  possession: 'home' | 'away';
  selectedPlayer: number;
  phase: string;
  finished: boolean;
  events: { minute: number; text: string }[];
  lastScorer: number | null;
  lastGoalTeam: number | null;
}

const FIXED_DT = 1 / 120;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/** Keep analogue and keyboard movement consistent at the simulation boundary. */
function normalizeMovement(x: number, z: number): { x: number; z: number } {
  const safeX = Number.isFinite(x) ? x : 0;
  const safeZ = Number.isFinite(z) ? z : 0;
  const magnitude = Math.hypot(safeX, safeZ);
  if (magnitude < 0.08) return { x: 0, z: 0 };
  const limited = Math.min(1, magnitude);
  const response = Math.pow(limited, 0.92) / magnitude;
  return { x: clamp(safeX * response, -1, 1), z: clamp(safeZ * response, -1, 1) };
}

function mapDifficulty(value: AuroraDifficulty): Difficulty {
  if (value === 'Amateur') return 'easy';
  if (value === 'World Class') return 'hard';
  return 'medium';
}

export class AuroraFootballEngine {
  private match!: Match;
  private feed: { minute: number; text: string }[] = [];
  private attributes = new Map<number, PlayerAttributes>();
  private readonly baseProfiles: [AIProfile, AIProfile];
  private readonly baseFormations: [Formation, Formation];
  private tacticalModes: [AuroraTacticalMode, AuroraTacticalMode] = ['balanced', 'balanced'];
  private readonly opponentModels: [AuroraOpponentModel, AuroraOpponentModel] = [new AuroraOpponentModel(), new AuroraOpponentModel()];
  private opponentThreats: [AuroraOpponentThreat, AuroraOpponentThreat] = ['balanced', 'balanced'];
  private coordinationModes: [AuroraCoordinationMode, AuroraCoordinationMode] = ['support', 'support'];
  private matchThreatLevels: [AuroraMatchThreatLevel, AuroraMatchThreatLevel] = ['quiet', 'quiet'];
  private gamePlans: [AuroraGamePlan, AuroraGamePlan] = ['balanced', 'balanced'];
  private keeperReadiness: [AuroraKeeperReadiness, AuroraKeeperReadiness] = ['set', 'set'];
  private readonly replayBuffer = new AuroraReplayBuffer(240);
  private replayDirector: AuroraReplayDirector | null = null;
  private replayCaptureAccumulator = 0;

  constructor(difficulty: AuroraDifficulty = 'Pro', formation: AuroraFormation = '4-4-2') {
    const available = FORMATIONS['11v11'];
    const chosen = available.find((item) => item.name === formation) ?? available[1];
    const ordered: Formation[] = [...available.filter((item) => item !== chosen), chosen];
    FORMATIONS['11v11'] = ordered;
    try {
      this.match = new Match({
        mode: 'match',
        format: '11v11',
        difficulty: mapDifficulty(difficulty),
        duration: 90,
        seed: 20261230,
        replays: 'all',
        autoSwitch: true,
        aiOnly: false,
        teamNames: ['NOVARIS FC', 'RIVALS FC'],
        rules: 'standard',
      });
    } finally {
      FORMATIONS['11v11'] = available;
    }

    this.attributes = installPlayerAttributeEffects(this.match);
    this.match.world.events.on('tackle', (event) => {
      const tackler = this.match.world.players[event.tacklerId];
      const victim = event.victimId === null ? null : this.match.world.players[event.victimId];
      const club = tackler?.team === 0 ? 'NOVARIS FC' : 'RIVALS FC';
      const action = event.slide ? 'slide challenge' : 'standing tackle';
      const outcome = event.won ? 'wins' : 'misses';
      const victimText = victim ? ' against ' + (victim.team === 0 ? 'NOVARIS FC' : 'RIVALS FC') + ' #' + victim.number : '';
      this.pushEvent(club + ' #' + (tackler?.number ?? event.tacklerId + 1) + ' ' + outcome + ' a ' + action + victimText + '.');
    });
    this.match.world.events.on('foul', (event) => {
      const offender = this.match.world.players[event.offenderId];
      const victim = this.match.world.players[event.victimId];
      const club = offender?.team === 0 ? 'NOVARIS FC' : 'RIVALS FC';
      this.pushEvent('Foul: ' + club + ' #' + (offender?.number ?? event.offenderId + 1) + ' challenges ' + (victim?.team === 0 ? 'NOVARIS FC' : 'RIVALS FC') + ' #' + (victim?.number ?? event.victimId + 1) + '.');
    });
    this.match.world.events.on('save', (event) => {
      const keeper = this.match.world.players[event.keeperId];
      const club = keeper?.team === 0 ? 'NOVARIS FC' : 'RIVALS FC';
      this.pushEvent(club + ' goalkeeper ' + (event.caught ? 'claims' : 'parries') + ' the shot.');
    });
    // Better close control: skilled players can take the next dribble touch sooner,
    // with a small additional benefit when a defender is applying immediate pressure.
    // The upstream world still owns touch selection, ball motion and all contact rules.
    this.match.world.events.on('touch', (event) => {
      const player = this.match.world.players[event.playerId];
      const stats = this.attributes.get(event.playerId);
      if (!player || !stats || player.team !== 0) return;
      let nearestDefender = Infinity;
      for (const opponent of this.match.world.players) {
        if (opponent.team === player.team || opponent.sentOff) continue;
        nearestDefender = Math.min(nearestDefender, Math.hypot(opponent.pos.x - player.pos.x, opponent.pos.z - player.pos.z));
      }
      const underPressure = nearestDefender < 2.2;
      const controlSkill = clamp((stats.ballControl - 45) / 55, 0, 1);
      const pressureAssist = underPressure ? 0.018 * controlSkill : 0;
      const softTouchBonus = event.soft ? 0.012 * controlSkill : 0;
      player.touchCooldown = Math.max(0.085, player.touchCooldown - 0.035 * controlSkill - pressureAssist - softTouchBonus);
    });
    this.match.world.events.on('deflect', (event) => {
      if (event.speed < 7) return;
      const player = this.match.world.players[event.playerId];
      const club = player?.team === 0 ? 'NOVARIS FC' : 'RIVALS FC';
      this.pushEvent(club + ' #' + (player?.number ?? event.playerId + 1) + ' blocks a fast ball.');
    });
    this.match.world.events.on('kick', (event) => {
      const attacker = this.match.world.players[event.playerId];
      const lastKick = this.match.world.lastKick;
      if (!attacker || !lastKick || lastKick.playerId !== event.playerId) return;
      const defendingTeam = attacker.team === 0 ? 1 : 0;
      this.opponentModels[defendingTeam].observe(
        event.kind,
        lastKick.fromX,
        lastKick.fromZ,
        this.match.world.attackDir(attacker.team),
        this.match.pitch.length,
        this.match.pitch.width,
      );
    });
    this.baseProfiles = [
      { ...this.match.brains[0].profile },
      { ...this.match.brains[1].profile },
    ];
    this.baseFormations = [
      { ...this.match.brains[0].formation, slots: this.match.brains[0].formation.slots.map((slot) => ({ ...slot })) },
      { ...this.match.brains[1].formation, slots: this.match.brains[1].formation.slots.map((slot) => ({ ...slot })) },
    ];
    this.updateTacticalProfiles(false);
    this.feed.push({ minute: 0, text: 'Open Clutch XI simulation ready. Kick-off.' });
    this.match.events.on('goal', (event) => {
      this.pushEvent(event.team === 0 ? 'GOAL! NOVARIS FC scores.' : 'GOAL! RIVALS FC scores.');
    });
    this.match.events.on('decision', (event) => this.pushEvent(event.text));
    this.match.events.on('skill', (event) => {
      if (this.match.world.players[event.playerId]?.team === 0) this.pushEvent('NOVARIS FC player ' + (event.playerId + 1) + ' beats a defender with a skill move.');
    });
    this.match.events.on('humanKick', (event) => {
      const action = event.kind === 'shot' ? 'shoots' : event.kind === 'header' ? 'heads the ball' : event.kind === 'pass' ? 'passes' : event.kind === 'through' ? 'plays a through ball' : event.kind === 'lob' ? 'lofts the ball' : 'plays the ball';
      this.pushEvent('NOVARIS FC player ' + (event.playerId + 1) + ' ' + action + '.');
    });
    this.match.events.on('fullTime', (event) => {
      this.pushEvent('Full time: ' + event.score[0] + '–' + event.score[1] + '.');
    });
  }

  /**
   * Tune the existing upstream TeamBrain at the simulation boundary. It remains responsible
   * for all player decisions; this adapter adjusts its tactical parameters only.
   */
  private updateTacticalProfiles(announce = true): void {
    const world = this.match.world;
    for (const team of [0, 1] as const) {
      const players = world.players.filter((player) => player.team === team && !player.sentOff);
      const outfieldRatings = players.filter((player) => !player.isGK)
        .map((player) => this.attributes.get(player.id))
        .filter((value): value is PlayerAttributes => Boolean(value));
      const keeper = players.find((player) => player.isGK);
      const keeperRatings = keeper ? this.attributes.get(keeper.id) : undefined;
      const goalsFor = this.match.score[team];
      const goalsAgainst = this.match.score[team === 0 ? 1 : 0];
      const ballProgress = (world.ball.pos.x * world.attackDir(team)) / (world.pitch.length / 2);
      const averageStamina = players.length
        ? players.reduce((sum, player) => sum + player.stamina, 0) / players.length
        : 0.65;
      const { profile, formation, mode } = deriveAuroraTacticalProfile(this.baseProfiles[team], this.baseFormations[team], outfieldRatings, {
        minute: this.match.minute,
        goalsFor,
        goalsAgainst,
        ballProgress,
        ballSide: world.ball.pos.z / (world.pitch.width / 2),
        possession: world.possessionTeam === team,
        averageStamina,
        keeper: keeperRatings,
      });
      const opponentResponse = applyOpponentResponse(profile, formation, this.opponentModels[team].read());
      const coordination = deriveTeamCoordination(opponentResponse.profile, opponentResponse.formation, {
        possession: world.possessionTeam === team,
        ballProgress,
        ballSide: world.ball.pos.z / (world.pitch.width / 2),
        averageStamina,
      });
      const matchRead = deriveMatchIntelligence(coordination.profile, coordination.formation, {
        possession: world.possessionTeam === team,
        ballProgress,
        ballSide: world.ball.pos.z / (world.pitch.width / 2),
        ballHeight: world.ball.pos.y,
        opponentThreat: opponentResponse.threat,
      });
      const gameManagement = deriveGameManagement(matchRead.profile, matchRead.formation, {
        minute: this.match.minute,
        goalsFor,
        goalsAgainst,
        averageStamina,
        possession: world.possessionTeam === team,
        ballProgress,
      });
      const keeperIntelligence = deriveGoalkeeperIntelligence(gameManagement.profile, keeperRatings, {
        stamina: keeper?.stamina ?? 0.65,
        danger: matchRead.intelligence.danger,
        ballHeight: world.ball.pos.y,
        opponent: this.opponentModels[team].read(),
      });
      this.match.brains[team].profile = keeperIntelligence.profile;
      this.match.brains[team].formation = gameManagement.formation;
      if (announce && keeperIntelligence.intelligence.readiness !== this.keeperReadiness[team] && this.match.phase === 'playing') {
        const club = team === 0 ? 'NOVARIS FC' : 'RIVALS FC';
        const messages: Record<AuroraKeeperReadiness, string> = {
          set: 'goalkeeper returns to a set position.',
          alert: 'goalkeeper raises alertness and adjusts for the attacking threat.',
          emergency: 'goalkeeper enters emergency shot-readiness.',
        };
        this.pushEvent(club + ' ' + messages[keeperIntelligence.intelligence.readiness]);
      }
      this.keeperReadiness[team] = keeperIntelligence.intelligence.readiness;
      if (announce && matchRead.intelligence.level !== this.matchThreatLevels[team] && this.match.phase === 'playing') {
        const club = team === 0 ? 'NOVARIS FC' : 'RIVALS FC';
        const descriptions: Record<AuroraMatchThreatLevel, string> = {
          quiet: 'has reduced its defensive alert level.',
          building: 'is reading an approaching attacking threat.',
          danger: 'has entered high-alert defensive shape.',
        };
        this.pushEvent(club + ' ' + descriptions[matchRead.intelligence.level]);
      }
      this.matchThreatLevels[team] = matchRead.intelligence.level;
      if (announce && gameManagement.plan !== this.gamePlans[team] && this.match.phase === 'playing') {
        const club = team === 0 ? 'NOVARIS FC' : 'RIVALS FC';
        const planMessages: Record<AuroraGamePlan, string> = {
          balanced: 'returns to its balanced match plan.',
          'protect-lead': 'manages the lead with a lower-risk match plan.',
          'chase-goal': 'increases its attacking risk to chase the result.',
          'conserve-energy': 'reduces pressing intensity to conserve squad energy.',
          'sustain-pressure': 'sustains pressure while energy levels allow.',
        };
        this.pushEvent(club + ' ' + planMessages[gameManagement.plan]);
      }
      this.gamePlans[team] = gameManagement.plan;
      if (announce && coordination.mode !== this.coordinationModes[team] && this.match.phase === 'playing') {
        const club = team === 0 ? 'NOVARIS FC' : 'RIVALS FC';
        const coordinationMessages: Record<AuroraCoordinationMode, string> = {
          support: club + ' forms short passing support around the ball.',
          overlap: club + ' coordinates an overlapping wide run with midfield support.',
          'press-trap': club + ' coordinates a compact press to close passing lanes.',
          recovery: club + ' drops into recovery shape and protects defensive space.',
        };
        this.pushEvent(coordinationMessages[coordination.mode]);
      }
      this.coordinationModes[team] = coordination.mode;
      if (announce && opponentResponse.threat !== this.opponentThreats[team] && opponentResponse.threat !== 'balanced' && this.match.phase === 'playing') {
        const club = team === 0 ? 'NOVARIS FC' : 'RIVALS FC';
        const threatText: Record<Exclude<AuroraOpponentThreat, 'balanced'>, string> = {
          wide: 'wide attacks',
          central: 'central attacks',
          direct: 'direct balls',
          through: 'through balls',
          shooting: 'frequent shooting',
        };
        this.pushEvent(club + ' adjusts its defensive shape after reading the opponent’s ' + threatText[opponentResponse.threat] + '.');
      }
      this.opponentThreats[team] = opponentResponse.threat;
      if (announce && mode !== this.tacticalModes[team] && this.match.phase === 'playing') {
        const club = team === 0 ? 'NOVARIS FC' : 'RIVALS FC';
        const messages: Record<AuroraTacticalMode, string> = {
          balanced: club + ' returns to a balanced tactical approach.',
          press: club + ' raises its press and pushes the team higher.',
          protect: club + ' protects its lead with a compact defensive block.',
          possession: club + ' spreads out to build possession and create passing angles.',
          overload: club + ' overloads the ball side and attacks the nearby channels.',
        };
        const message = messages[mode];
        this.pushEvent(message);
      }
      this.tacticalModes[team] = mode;
    }
  }

  private isReplayPhase(): boolean {
    // Match.step() can transition the phase; isolate the check from loop narrowing.
    return (this.match.phase as string) === 'replay';
  }

  private pushEvent(text: string): void {
    this.feed.unshift({ minute: Math.floor(this.match.minute), text });
    this.feed = this.feed.slice(0, 8);
  }

  selectPlayer(id: number): void {
    const player = this.match.world.players[id];
    if (player && player.team === 0 && !player.sentOff) this.match.setHuman(id);
  }

  advance(command: AuroraCommand = {}, steps = 1): AuroraSnapshot {
    const count = clamp(Math.floor(steps), 1, 24);
    if (this.match.phase !== 'replay') this.updateTacticalProfiles();
    for (let index = 0; index < count; index += 1) {
      if (this.match.phase === 'replay') break;
      const input = emptyInput();
      const movement = normalizeMovement(
        index === 0 && command.skill ? command.skill.x : command.moveX ?? 0,
        index === 0 && command.skill ? command.skill.z : command.moveZ ?? 0,
      );
      input.move.x = movement.x;
      input.move.z = movement.z;
      input.sprint = Boolean(command.sprint || (index === 0 && command.slide));
      input.passOnPress = true;
      input.shotOnPress = true;
      input.defendScheme = 'direct';

      if (index === 0 && command.pass) {
        input.buttons.pass.pressed = true;
        input.buttons.pass.down = true;
      }
      if (index === 0 && (command.shoot || command.header)) {
        input.buttons.shoot.pressed = true;
        input.buttons.shoot.down = true;
      }
      if (index === 0 && command.through) {
        input.buttons.through.released = true;
        input.buttons.through.held = 0.18;
      }
      if (index === 0 && command.lob) {
        input.buttons.lob.released = true;
        input.buttons.lob.held = 0.35;
      }
      if (index === 0 && (command.skill || command.skillMove)) {
        input.buttons.skill.pressed = true;
        input.buttons.skill.down = true;
      }
      if (index === 0 && (command.tackle || command.slide)) {
        input.buttons.tackle.pressed = true;
        input.buttons.tackle.down = true;
      }
      if (index === 0 && command.skillMove) {
        (this.match.world as typeof this.match.world & { auroraSkillMove?: AuroraSkillMove }).auroraSkillMove = command.skillMove;
      }
      this.match.step(FIXED_DT, input);
      this.replayCaptureAccumulator += FIXED_DT;
      while (this.replayCaptureAccumulator >= 1 / 30) {
        this.replayCaptureAccumulator -= 1 / 30;
        if (!this.isReplayPhase()) this.replayBuffer.push(this.snapshot());
      }
      if (index === 0 && command.skillMove) {
        (this.match.world as typeof this.match.world & { auroraSkillMove?: AuroraSkillMove }).auroraSkillMove = undefined;
      }
    }
    return this.snapshot();
  }

  beginReplay(): AuroraReplayView | null {
    if (this.match.phase !== 'replay') return null;
    const frames = this.replayBuffer.last(Math.round(3.6 * 30));
    if (frames.length < 10) return null;
    this.replayDirector = new AuroraReplayDirector(frames, 30, 1.3, 7);
    return this.replayDirector.update(0, false);
  }

  advanceReplay(deltaSeconds: number, skip = false): AuroraReplayView | null {
    return this.replayDirector?.update(deltaSeconds, skip) ?? null;
  }

  finishReplay(): AuroraSnapshot {
    this.replayDirector = null;
    this.match.endReplay();
    this.replayBuffer.clear();
    this.replayCaptureAccumulator = 0;
    return this.snapshot();
  }

  snapshot(): AuroraSnapshot {
    const pitch = this.match.pitch;
    const players = this.match.world.players.map((player) => ({
      id: player.id,
      name: player.name,
      side: player.team === 0 ? 'home' as const : 'away' as const,
      role: player.role,
      number: player.number,
      x: clamp(50 + (player.pos.z / pitch.width) * 100, 2, 98),
      y: clamp(50 - (player.pos.x / pitch.length) * 100, 2, 98),
      height: player.y,
      speed: player.speed,
      animation: player.anim,
      attributes: this.attributes.get(player.id)!,
      skillStyle: (player as typeof player & { auroraSkillStyle?: number }).auroraSkillStyle ?? 0,
      facing: player.facing,
      lean: player.lean,
      intent: player.intent,
      stamina: player.stamina,
      gaitPhase: player.gaitPhase,
      mood: player.mood,
      gesture: player.gesture,
      isGoalkeeper: player.isGK,
    }));
    const ball = this.match.world.ball;
    return {
      players,
      ball: {
        x: clamp(50 + (ball.pos.z / pitch.width) * 100, 2, 98),
        y: clamp(50 - (ball.pos.x / pitch.length) * 100, 2, 98),
        height: ball.pos.y,
        velocity: { x: ball.vel.x, y: ball.vel.y, z: ball.vel.z },
        spin: { x: ball.spin.x, y: ball.spin.y, z: ball.spin.z },
        rotation: [...ball.quat] as [number, number, number, number],
        grounded: ball.grounded,
      },
      score: [this.match.score[0], this.match.score[1]],
      minute: Math.floor(this.match.minute),
      possession: this.match.world.possessionTeam === 1 ? 'away' : 'home',
      selectedPlayer: this.match.humanId ?? 1,
      phase: this.match.phase,
      finished: this.match.phase === 'fullTime',
      events: [...this.feed],
      lastScorer: this.match.lastScorer,
      lastGoalTeam: this.match.lastGoalTeam,
    };
  }
}

export function createAuroraFootballEngine(
  difficulty: AuroraDifficulty = 'Pro',
  formation: AuroraFormation = '4-4-2',
): AuroraFootballEngine {
  return new AuroraFootballEngine(difficulty, formation);
}
