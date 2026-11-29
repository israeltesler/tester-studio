import { economyConfig } from "@/config/economy";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { israelCalendarDate } from "@/lib/dates/israel-day";
import { randomBytes } from "crypto";

export type LedgerReason =
  | "welcome_bonus"
  | "daily_bonus"
  | "shop_cue"
  | "shop_table_skin"
  | "high_stake_unlock"
  | "referral_referrer"
  | "referral_referee";

export type PlayerEconomySnapshot = {
  balance: number;
  equippedCueSlug: string;
  equippedTableSkinSlug: string;
  highStakeUnlocked: boolean;
  referralCode: string;
  ownedCueSlugs: string[];
  ownedTableSkinSlugs: string[];
  dailyBonusAvailable: boolean;
  lastDailyClaimDate: string | null;
};

function referralCode(): string {
  return randomBytes(4).toString("hex").toUpperCase();
}

export async function getBalance(userId: string): Promise<number> {
  const admin = createSupabaseAdminClient();
  if (!admin) return 0;
  const { data } = await admin
    .from("coin_ledger")
    .select("balance_after")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data?.balance_after ?? 0;
}

export async function applyCoinDelta(
  userId: string,
  delta: number,
  reason: LedgerReason,
  referenceId?: string,
  metadata?: Record<string, unknown>,
): Promise<{ balance: number } | { error: string }> {
  const admin = createSupabaseAdminClient();
  if (!admin) return { error: "backend_unconfigured" };

  const current = await getBalance(userId);
  const next = current + delta;
  if (next < 0) return { error: "insufficient_coins" };

  const { error } = await admin.from("coin_ledger").insert({
    user_id: userId,
    delta,
    balance_after: next,
    reason,
    reference_id: referenceId ?? null,
    metadata: metadata ?? {},
  });
  if (error) return { error: error.message };
  return { balance: next };
}

export async function ensurePlayerBootstrap(userId: string, displayName: string | null): Promise<PlayerEconomySnapshot | { error: string }> {
  const admin = createSupabaseAdminClient();
  if (!admin) return { error: "backend_unconfigured" };

  const { data: existing } = await admin.from("profiles").select("*").eq("id", userId).maybeSingle();

  if (!existing) {
    const code = referralCode();
    const { error: profileErr } = await admin.from("profiles").insert({
      id: userId,
      display_name: displayName ?? "Player",
      equipped_cue_slug: "starter-gild",
      equipped_table_skin_slug: "classic-emerald",
      referral_code: code,
      high_stake_unlocked: false,
    });
    if (profileErr) return { error: profileErr.message };

    await admin.from("user_cues").upsert(
      { user_id: userId, cue_slug: "starter-gild" },
      { onConflict: "user_id,cue_slug" },
    );
    await admin.from("user_table_skins").upsert(
      { user_id: userId, skin_slug: "classic-emerald" },
      { onConflict: "user_id,skin_slug" },
    );

    const welcome = await applyCoinDelta(userId, economyConfig.startingCoins, "welcome_bonus");
    if ("error" in welcome) return welcome;
  }

  return loadPlayerEconomy(userId);
}

export async function loadPlayerEconomy(userId: string): Promise<PlayerEconomySnapshot | { error: string }> {
  const admin = createSupabaseAdminClient();
  if (!admin) return { error: "backend_unconfigured" };

  const [{ data: profile, error: profileErr }, { data: cues }, { data: skins }, { data: lastDaily }] = await Promise.all([
    admin.from("profiles").select("*").eq("id", userId).single(),
    admin.from("user_cues").select("cue_slug").eq("user_id", userId),
    admin.from("user_table_skins").select("skin_slug").eq("user_id", userId),
    admin
      .from("daily_bonus_claims")
      .select("claim_date")
      .eq("user_id", userId)
      .order("claim_date", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (profileErr || !profile) return { error: profileErr?.message ?? "profile_missing" };

  const today = israelCalendarDate();
  const lastDailyClaimDate = lastDaily?.claim_date ?? null;
  const dailyBonusAvailable = lastDailyClaimDate !== today;

  return {
    balance: await getBalance(userId),
    equippedCueSlug: profile.equipped_cue_slug,
    equippedTableSkinSlug: profile.equipped_table_skin_slug,
    highStakeUnlocked: profile.high_stake_unlocked,
    referralCode: profile.referral_code,
    ownedCueSlugs: (cues ?? []).map((row) => row.cue_slug),
    ownedTableSkinSlugs: (skins ?? []).map((row) => row.skin_slug),
    dailyBonusAvailable,
    lastDailyClaimDate,
  };
}

export async function claimDailyBonus(userId: string): Promise<{ balance: number } | { error: string }> {
  const admin = createSupabaseAdminClient();
  if (!admin) return { error: "backend_unconfigured" };
  const today = israelCalendarDate();

  const { data: prior } = await admin
    .from("daily_bonus_claims")
    .select("claim_date")
    .eq("user_id", userId)
    .eq("claim_date", today)
    .maybeSingle();
  if (prior) return { error: "daily_already_claimed" };

  const delta = await applyCoinDelta(userId, economyConfig.dailyBonusCoins, "daily_bonus", today);
  if ("error" in delta) return delta;

  const { error } = await admin.from("daily_bonus_claims").insert({ user_id: userId, claim_date: today });
  if (error) return { error: error.message };
  return delta;
}