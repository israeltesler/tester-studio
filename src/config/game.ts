import { economyConfig } from "./economy";

export const gameConfig = {
  brand: { en: "Golden Break", he: "שבירת זהב" },
  economy: economyConfig,
  defaultLocale: "he" as const,
  turnSeconds: 45,
  rules: {
    callPocketEveryShot: false,
    eightMustContactRailBeforePocket: false,
  },
  table: { width: 900, height: 500, ballRadius: 12, pocketRadius: 24 },
  physics: {
    fixedStep: 1 / 120,
    frictionPerSecond: 0.34,
    cushionRestitution: 0.82,
    collisionRestitution: 0.98,
    stopSpeed: 3,
    maxShotSpeed: 1150,
  },
} as const;

// TODO(Stage 1): add optional cue-ball spin controls without changing core rules.
export type Locale = "he" | "en";
