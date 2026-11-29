import { gameConfig } from "@/config/game";

export type BallKind = "cue" | "solid" | "stripe" | "eight";
export type Vec2 = { x: number; y: number };
export type Ball = {
  id: number;
  kind: BallKind;
  position: Vec2;
  velocity: Vec2;
  potted: boolean;
};

export type PhysicsEvents = {
  potted: number[];
  collisions: Array<[number, number]>;
  rails: number[];
};

export type ShotLog = {
  initialBalls: Ball[];
  direction: Vec2;
  power: number;
};

const T = gameConfig.table;
export const PLAY_BOUNDS = { left: 44, right: T.width - 44, top: 44, bottom: T.height - 44 };
export const POCKETS: Vec2[] = [
  { x: 42, y: 42 },
  { x: T.width / 2, y: 36 },
  { x: T.width - 42, y: 42 },
  { x: 42, y: T.height - 42 },
  { x: T.width / 2, y: T.height - 36 },
  { x: T.width - 42, y: T.height - 42 },
];

const length = (v: Vec2) => Math.hypot(v.x, v.y);
const distance = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);

export function createRack(): Ball[] {
  const balls: Ball[] = [
    { id: 0, kind: "cue", position: { x: 225, y: 250 }, velocity: { x: 0, y: 0 }, potted: false },
  ];
  const order = [1, 10, 2, 11, 8, 3, 12, 4, 13, 5, 14, 6, 15, 7, 9];
  const startX = 650;
  let index = 0;
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col <= row; col++) {
      const id = order[index++];
      balls.push({
        id,
        kind: id === 8 ? "eight" : id <= 7 ? "solid" : "stripe",
        position: {
          x: startX + row * (T.ballRadius * 1.77 + 0.3),
          y: 250 + (col - row / 2) * (T.ballRadius * 2.04),
        },
        velocity: { x: 0, y: 0 },
        potted: false,
      });
    }
  }
  return balls.sort((a, b) => a.id - b.id);
}

export function canPlaceCue(balls: Ball[], position: Vec2, breakShot = false): boolean {
  const r = T.ballRadius;
  if (
    position.x < PLAY_BOUNDS.left + r ||
    position.x > (breakShot ? T.width * 0.25 : PLAY_BOUNDS.right - r) ||
    position.y < PLAY_BOUNDS.top + r ||
    position.y > PLAY_BOUNDS.bottom - r
  ) return false;
  return balls.every((ball) => ball.id === 0 || ball.potted || distance(ball.position, position) >= r * 2 + 0.5);
}

export class DeterministicPhysics {
  private accumulator = 0;

  advance(balls: Ball[], elapsedSeconds: number): PhysicsEvents {
    const aggregate: PhysicsEvents = { potted: [], collisions: [], rails: [] };
    this.accumulator += Math.min(elapsedSeconds, 0.1);
    while (this.accumulator >= gameConfig.physics.fixedStep) {
      const events = this.step(balls, gameConfig.physics.fixedStep);
      aggregate.potted.push(...events.potted);
      aggregate.collisions.push(...events.collisions);
      aggregate.rails.push(...events.rails);
      this.accumulator -= gameConfig.physics.fixedStep;
    }
    return aggregate;
  }

  step(balls: Ball[], dt: number): PhysicsEvents {
    const events: PhysicsEvents = { potted: [], collisions: [], rails: [] };
    const active = balls.filter((ball) => !ball.potted).sort((a, b) => a.id - b.id);

    for (const ball of active) {
      ball.position.x += ball.velocity.x * dt;
      ball.position.y += ball.velocity.y * dt;

      const pocket = POCKETS.findIndex((point) => distance(point, ball.position) <= T.pocketRadius);
      if (pocket >= 0) {
        ball.potted = true;
        ball.velocity = { x: 0, y: 0 };
        events.potted.push(ball.id);
        continue;
      }

      const r = T.ballRadius;
      if (ball.position.x - r < PLAY_BOUNDS.left) {
        ball.position.x = PLAY_BOUNDS.left + r;
        ball.velocity.x = Math.abs(ball.velocity.x) * gameConfig.physics.cushionRestitution;
        events.rails.push(ball.id);
      } else if (ball.position.x + r > PLAY_BOUNDS.right) {
        ball.position.x = PLAY_BOUNDS.right - r;
        ball.velocity.x = -Math.abs(ball.velocity.x) * gameConfig.physics.cushionRestitution;
        events.rails.push(ball.id);
      }
      if (ball.position.y - r < PLAY_BOUNDS.top) {
        ball.position.y = PLAY_BOUNDS.top + r;
        ball.velocity.y = Math.abs(ball.velocity.y) * gameConfig.physics.cushionRestitution;
        events.rails.push(ball.id);
      } else if (ball.position.y + r > PLAY_BOUNDS.bottom) {
        ball.position.y = PLAY_BOUNDS.bottom - r;
        ball.velocity.y = -Math.abs(ball.velocity.y) * gameConfig.physics.cushionRestitution;
        events.rails.push(ball.id);
      }
    }

    for (let i = 0; i < active.length; i++) {
      const a = active[i];
      if (a.potted) continue;
      for (let j = i + 1; j < active.length; j++) {
        const b = active[j];
        if (b.potted) continue;
        const dx = b.position.x - a.position.x;
        const dy = b.position.y - a.position.y;
        const d = Math.hypot(dx, dy);
        const min = T.ballRadius * 2;
        if (d === 0 || d >= min) continue;
        const nx = dx / d;
        const ny = dy / d;
        const overlap = min - d;
        a.position.x -= nx * overlap * 0.5;
        a.position.y -= ny * overlap * 0.5;
        b.position.x += nx * overlap * 0.5;
        b.position.y += ny * overlap * 0.5;
        const relative = (b.velocity.x - a.velocity.x) * nx + (b.velocity.y - a.velocity.y) * ny;
        if (relative < 0) {
          const impulse = -((1 + gameConfig.physics.collisionRestitution) * relative) / 2;
          a.velocity.x -= impulse * nx;
          a.velocity.y -= impulse * ny;
          b.velocity.x += impulse * nx;
          b.velocity.y += impulse * ny;
          events.collisions.push([a.id, b.id]);
        }
      }
    }

    for (const ball of active) {
      if (ball.potted) continue;
      const speed = length(ball.velocity);
      if (speed === 0) continue;
      const next = Math.max(0, speed - gameConfig.physics.frictionPerSecond * 120 * dt);
      if (next < gameConfig.physics.stopSpeed) {
        ball.velocity = { x: 0, y: 0 };
      } else {
        const scale = next / speed;
        ball.velocity.x *= scale;
        ball.velocity.y *= scale;
      }
    }
    return events;
  }
}

export function allStopped(balls: Ball[]): boolean {
  return balls.every((ball) => ball.potted || length(ball.velocity) < gameConfig.physics.stopSpeed);
}

export function shootCue(balls: Ball[], direction: Vec2, power: number, powerMaxMultiplier = 1): void {
  const cue = balls.find((ball) => ball.id === 0);
  if (!cue || cue.potted) return;
  const magnitude = Math.hypot(direction.x, direction.y) || 1;
  const speed = Math.max(0, Math.min(1, power)) * gameConfig.physics.maxShotSpeed * powerMaxMultiplier;
  cue.velocity = { x: (direction.x / magnitude) * speed, y: (direction.y / magnitude) * speed };
}

export function createShotLog(balls: Ball[], direction: Vec2, power: number): ShotLog {
  return {
    initialBalls: balls.map((ball) => ({
      ...ball,
      position: { ...ball.position },
      velocity: { ...ball.velocity },
    })),
    direction: { ...direction },
    power: Math.max(0, Math.min(1, power)),
  };
}

export function replayShot(log: ShotLog, maxSteps = 120 * 60): { balls: Ball[]; steps: number } {
  const balls = log.initialBalls.map((ball) => ({
    ...ball,
    position: { ...ball.position },
    velocity: { ...ball.velocity },
  }));
  const physics = new DeterministicPhysics();
  shootCue(balls, log.direction, log.power);
  let steps = 0;
  do {
    physics.step(balls, gameConfig.physics.fixedStep);
    steps += 1;
  } while (!allStopped(balls) && steps < maxSteps);
  return { balls, steps };
}
