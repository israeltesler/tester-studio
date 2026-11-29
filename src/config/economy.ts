/** Economy defaults — mirrored in Supabase `game_settings` seed for admin override later. */
export const economyConfig = {
  startingCoins: 1000,
  dailyBonusCoins: 300,
  referralReferrerReward: 500,
  referralRefereeReward: 250,
  highStakeTableUnlockCost: 2500,
  rewardedAdCoins: 0,
  timezone: "Asia/Jerusalem",
} as const;

export type EconomyConfig = typeof economyConfig;