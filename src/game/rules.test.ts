import { describe, expect, it } from "vitest";
import { createRack } from "./physics";
import { concede, evaluateShot, initialMatchState, mustCallPocket, type MatchState, type ShotReport } from "./rules";

const report = (values: Partial<ShotReport> = {}): ShotReport => ({
  firstContact: 1,
  potted: [],
  pocketByBall: {},
  railAfterContact: true,
  scratch: false,
  ...values,
});

describe("eight-ball rules", () => {
  it("assigns groups on the first legal object-ball pot and retains turn", () => {
    const result = evaluateShot(createRack(), initialMatchState(), report({ potted: [1], pocketByBall: { 1: 0 } }));
    expect(result.state.groups).toEqual(["solid", "stripe"]);
    expect(result.retainTurn).toBe(true);
    expect(result.foul).toBeNull();
  });

  it.each([
    ["scratch", report({ scratch: true, potted: [0] })],
    ["noContact", report({ firstContact: null, railAfterContact: false })],
    ["noRail", report({ railAfterContact: false })],
    ["wrongFirst", report({ firstContact: 8 })],
  ] as const)("detects %s and awards ball in hand", (foul, shot) => {
    const result = evaluateShot(createRack(), initialMatchState(), shot);
    expect(result.foul).toBe(foul);
    expect(result.state.ballInHand).toBe(true);
    expect(result.state.currentPlayer).toBe(1);
  });

  it("detects wrong-group pots after assignment", () => {
    const state: MatchState = { ...initialMatchState(), groups: ["solid", "stripe"], breakShot: false };
    const result = evaluateShot(createRack(), state, report({ firstContact: 1, potted: [10] }));
    expect(result.foul).toBe("wrongGroup");
  });

  it("awards an early eight to the opponent", () => {
    const result = evaluateShot(createRack(), initialMatchState(), report({ firstContact: 8, potted: [8], pocketByBall: { 8: 2 } }));
    expect(result.state.winner).toBe(1);
    expect(result.state.winReason).toBe("earlyEight");
  });

  it("requires a called pocket and wins only on the correct one", () => {
    const balls = createRack().map((ball) => ball.kind === "solid" ? { ...ball, potted: true } : ball);
    const state: MatchState = { ...initialMatchState(), groups: ["solid", "stripe"], breakShot: false, calledPocket: 3 };
    expect(mustCallPocket(balls, state)).toBe(true);
    const win = evaluateShot(balls, state, report({ firstContact: 8, potted: [8], pocketByBall: { 8: 3 } }));
    expect(win.state.winner).toBe(0);
    const loss = evaluateShot(balls, state, report({ firstContact: 8, potted: [8], pocketByBall: { 8: 4 } }));
    expect(loss.state.winner).toBe(1);
    expect(loss.state.winReason).toBe("wrongPocket");
  });

  it("makes scratch with the eight a loss and concession a loss", () => {
    const balls = createRack().map((ball) => ball.kind === "solid" ? { ...ball, potted: true } : ball);
    const state: MatchState = { ...initialMatchState(), groups: ["solid", "stripe"], calledPocket: 0 };
    const scratched = evaluateShot(balls, state, report({ firstContact: 8, potted: [8, 0], pocketByBall: { 8: 0, 0: 1 }, scratch: true }));
    expect(scratched.state.winReason).toBe("eightScratch");
    expect(concede(state).winner).toBe(1);
  });
});
