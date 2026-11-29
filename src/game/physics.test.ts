import { describe, expect, it } from "vitest";
import { allStopped, canPlaceCue, createRack, createShotLog, DeterministicPhysics, replayShot, shootCue, type Ball } from "./physics";

describe("deterministic pool physics", () => {
  it("creates a complete stable rack with cue behind the head line", () => {
    const balls = createRack();
    expect(balls).toHaveLength(16);
    expect(balls[0].position.x).toBeLessThanOrEqual(225);
    expect(balls.find((ball) => ball.id === 8)?.kind).toBe("eight");
  });

  it("transfers momentum in an equal-mass head-on collision", () => {
    const balls: Ball[] = [
      { id: 0, kind: "cue", position: { x: 200, y: 200 }, velocity: { x: 200, y: 0 }, potted: false },
      { id: 1, kind: "solid", position: { x: 223, y: 200 }, velocity: { x: 0, y: 0 }, potted: false },
    ];
    const physics = new DeterministicPhysics();
    physics.step(balls, 1 / 120);
    expect(balls[1].velocity.x).toBeGreaterThan(150);
    expect(balls[0].velocity.x).toBeLessThan(20);
  });

  it("loses energy on a cushion and eventually stops with cloth friction", () => {
    const balls: Ball[] = [
      { id: 0, kind: "cue", position: { x: 844, y: 220 }, velocity: { x: 300, y: 0 }, potted: false },
    ];
    const physics = new DeterministicPhysics();
    const before = balls[0].velocity.x;
    physics.step(balls, 1 / 120);
    expect(balls[0].velocity.x).toBeLessThan(0);
    expect(Math.abs(balls[0].velocity.x)).toBeLessThan(before);
    for (let i = 0; i < 1200; i++) physics.step(balls, 1 / 120);
    expect(allStopped(balls)).toBe(true);
  });

  it("captures pockets and validates ball-in-hand placement", () => {
    const balls = createRack();
    balls[0].position = { x: 43, y: 43 };
    const physics = new DeterministicPhysics();
    const events = physics.step(balls, 1 / 120);
    expect(events.potted).toContain(0);
    expect(canPlaceCue(balls, { x: 200, y: 250 }, true)).toBe(true);
    expect(canPlaceCue(balls, { x: 400, y: 250 }, true)).toBe(false);
  });

  it("applies bounded shot power", () => {
    const balls = createRack();
    shootCue(balls, { x: 1, y: 0 }, 2);
    expect(balls[0].velocity.x).toBe(1150);
  });

  it("replays identical shot logs deterministically", () => {
    const balls = createRack();
    const log = createShotLog(balls, { x: 1, y: 0.02 }, 0.62);
    const first = replayShot(log);
    const second = replayShot(log);
    expect(second.steps).toBe(first.steps);
    expect(second.balls).toEqual(first.balls);
  });
});
