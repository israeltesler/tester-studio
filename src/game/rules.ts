import type { Ball, BallKind } from "./physics";
import { gameConfig } from "@/config/game";

export type Group = "solid" | "stripe";
export type Foul = "scratch" | "noContact" | "wrongFirst" | "noRail" | "wrongGroup" | "wrongPocket" | "timeout";
export type MatchState = {
  currentPlayer: 0 | 1;
  groups: [Group | null, Group | null];
  breakShot: boolean;
  ballInHand: boolean;
  calledPocket: number | null;
  winner: 0 | 1 | null;
  winReason: "eight" | "earlyEight" | "wrongPocket" | "eightScratch" | "concession" | null;
};

export type ShotReport = {
  firstContact: number | null;
  potted: number[];
  pocketByBall: Record<number, number>;
  railAfterContact: boolean;
  railBallsAfterContact?: number[];
  scratch: boolean;
  timeout?: boolean;
};

export type ShotResult = {
  state: MatchState;
  foul: Foul | null;
  retainTurn: boolean;
};

export const initialMatchState = (): MatchState => ({
  currentPlayer: 0,
  groups: [null, null],
  breakShot: true,
  ballInHand: false,
  calledPocket: null,
  winner: null,
  winReason: null,
});

const opposite = (player: 0 | 1): 0 | 1 => (player === 0 ? 1 : 0);
const objectKind = (id: number): BallKind =>
  id === 0 ? "cue" : id === 8 ? "eight" : id <= 7 ? "solid" : "stripe";

export function remainingForPlayer(balls: Ball[], state: MatchState, player = state.currentPlayer): number {
  const group = state.groups[player];
  if (!group) return balls.filter((ball) => !ball.potted && (ball.kind === "solid" || ball.kind === "stripe")).length;
  return balls.filter((ball) => !ball.potted && ball.kind === group).length;
}

export function mustCallPocket(balls: Ball[], state: MatchState): boolean {
  return gameConfig.rules.callPocketEveryShot ||
    (state.groups[state.currentPlayer] !== null && remainingForPlayer(balls, state) === 0);
}

export function evaluateShot(beforeBalls: Ball[], state: MatchState, report: ShotReport): ShotResult {
  const next: MatchState = { ...state, groups: [...state.groups] as MatchState["groups"], breakShot: false };
  const player = state.currentPlayer;
  const other = opposite(player);
  const ownGroup = state.groups[player];
  const firstKind = report.firstContact === null ? null : objectKind(report.firstContact);
  const pottedKinds = report.potted.filter((id) => id !== 0 && id !== 8).map(objectKind);
  const pottedEight = report.potted.includes(8);
  const clearedBefore = ownGroup !== null && remainingForPlayer(beforeBalls, state, player) === 0;

  if (pottedEight) {
    if (!clearedBefore) {
      next.winner = other;
      next.winReason = "earlyEight";
    } else if (report.scratch) {
      next.winner = other;
      next.winReason = "eightScratch";
    } else if (
      state.calledPocket === null ||
      report.pocketByBall[8] !== state.calledPocket ||
      (gameConfig.rules.eightMustContactRailBeforePocket && !report.railBallsAfterContact?.includes(8))
    ) {
      next.winner = other;
      next.winReason = "wrongPocket";
    } else {
      next.winner = player;
      next.winReason = "eight";
    }
    return { state: next, foul: report.scratch ? "scratch" : null, retainTurn: false };
  }

  let foul: Foul | null = null;
  if (report.timeout) foul = "timeout";
  else if (report.scratch) foul = "scratch";
  else if (report.firstContact === null) foul = "noContact";
  else if (
    (ownGroup === null && firstKind === "eight") ||
    (ownGroup !== null && !clearedBefore && firstKind !== ownGroup) ||
    (clearedBefore && firstKind !== "eight")
  ) foul = "wrongFirst";
  else if (!report.railAfterContact && report.potted.length === 0) foul = "noRail";
  else if (ownGroup && pottedKinds.some((kind) => kind !== ownGroup)) foul = "wrongGroup";
  else if (
    gameConfig.rules.callPocketEveryShot &&
    (state.calledPocket === null ||
      !report.potted.some((id) => id !== 0 && report.pocketByBall[id] === state.calledPocket))
  ) foul = "wrongPocket";

  if (!foul && ownGroup === null) {
    const assigned = pottedKinds.find((kind): kind is Group => kind === "solid" || kind === "stripe");
    if (assigned) {
      next.groups[player] = assigned;
      next.groups[other] = assigned === "solid" ? "stripe" : "solid";
    }
  }

  const effectiveGroup = next.groups[player];
  const legalOwnPot = effectiveGroup
    ? pottedKinds.includes(effectiveGroup)
    : pottedKinds.length > 0;
  const retainTurn = !foul && legalOwnPot;
  if (!retainTurn) next.currentPlayer = other;
  next.ballInHand = Boolean(foul);
  next.calledPocket = null;
  return { state: next, foul, retainTurn };
}

export function concede(state: MatchState): MatchState {
  return { ...state, winner: opposite(state.currentPlayer), winReason: "concession" };
}
