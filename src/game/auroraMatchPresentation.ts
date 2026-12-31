import type { AuroraSnapshot } from './auroraFootballEngine';

/**
 * Compact, bounded match footage buffer. Player attributes are immutable during a match,
 * so replay frames reuse those references while copying every value that changes per frame.
 */
export class AuroraReplayBuffer {
  private readonly frames: AuroraSnapshot[] = [];
  private head = 0;
  private count = 0;

  constructor(readonly capacity = 240) {
    if (!Number.isInteger(capacity) || capacity < 10) throw new Error('Replay capacity must be at least 10 frames.');
  }

  push(snapshot: AuroraSnapshot): void {
    this.frames[this.head] = cloneReplaySnapshot(snapshot);
    this.head = (this.head + 1) % this.capacity;
    this.count = Math.min(this.capacity, this.count + 1);
  }

  clear(): void {
    this.head = 0;
    this.count = 0;
  }

  last(count: number): AuroraSnapshot[] {
    const size = Math.min(this.count, Math.max(0, Math.floor(count)));
    const result: AuroraSnapshot[] = [];
    for (let offset = size; offset > 0; offset -= 1) {
      const index = (this.head - offset + this.capacity) % this.capacity;
      result.push(this.frames[index]);
    }
    return result;
  }
}

export interface AuroraReplayView {
  snapshot: AuroraSnapshot;
  progress: number;
  index: number;
  strikeIndex: number;
}

/** Plays a goal sequence from a bounded snapshot buffer, slowing around the decisive strike. */
export class AuroraReplayDirector {
  readonly strikeIndex: number;
  private position: number;
  private elapsed = 0;
  private finished = false;

  constructor(
    readonly frames: AuroraSnapshot[],
    readonly rate = 30,
    readonly leadIn = 1.3,
    readonly maxDuration = 7,
  ) {
    this.strikeIndex = AuroraReplayDirector.findStrike(frames);
    this.position = Math.max(0, this.strikeIndex - leadIn * rate);
    if (frames.length < 10 || rate <= 0) this.finished = true;
  }

  static findStrike(frames: AuroraSnapshot[]): number {
    let bestIndex = -1;
    let bestJump = 3.5;
    for (let index = 2; index < frames.length; index += 1) {
      const previous = speedAt(frames[index - 1]);
      const current = speedAt(frames[index]);
      const jump = current - previous;
      if (jump > bestJump) {
        bestJump = jump;
        bestIndex = index;
      }
    }
    return bestIndex >= 0 ? bestIndex : Math.floor(frames.length / 2);
  }

  update(deltaSeconds: number, skip = false): AuroraReplayView | null {
    if (this.finished) return null;
    this.elapsed += Math.max(0, deltaSeconds);
    if (skip || this.elapsed >= this.maxDuration) {
      this.finished = true;
      return null;
    }
    const distanceFromStrike = (this.position - this.strikeIndex) / this.rate;
    this.position += Math.max(0, deltaSeconds) * this.rate * (distanceFromStrike < -0.35 ? 1 : 0.55);
    const lastIndex = this.frames.length - 1;
    if (this.position >= lastIndex) {
      this.finished = true;
      return null;
    }
    const index = Math.max(0, Math.floor(this.position));
    return {
      snapshot: this.frames[index],
      progress: this.position / Math.max(1, lastIndex),
      index,
      strikeIndex: this.strikeIndex,
    };
  }
}

function speedAt(snapshot: AuroraSnapshot): number {
  const velocity = snapshot.ball.velocity;
  return Math.hypot(velocity.x, velocity.y, velocity.z);
}

function cloneReplaySnapshot(snapshot: AuroraSnapshot): AuroraSnapshot {
  return {
    players: snapshot.players.map((player) => ({ ...player, attributes: player.attributes })),
    ball: {
      ...snapshot.ball,
      velocity: { ...snapshot.ball.velocity },
      spin: { ...snapshot.ball.spin },
      rotation: [...snapshot.ball.rotation] as [number, number, number, number],
    },
    score: [...snapshot.score] as [number, number],
    minute: snapshot.minute,
    possession: snapshot.possession,
    selectedPlayer: snapshot.selectedPlayer,
    phase: snapshot.phase,
    finished: snapshot.finished,
    events: snapshot.events.map((event) => ({ ...event })),
    lastScorer: snapshot.lastScorer,
    lastGoalTeam: snapshot.lastGoalTeam,
  };
}
