import { cueCatalog, tableSkinCatalog } from "@/config/catalog";
import { economyConfig } from "@/config/economy";
import { applyCoinDelta, loadPlayerEconomy } from "@/lib/economy/coins";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function purchaseCue(userId: string, cueSlug: string) {
  const item = cueCatalog.find((cue) => cue.slug === cueSlug);
  if (!item) return { error: "unknown_cue" as const };

  const economy = await loadPlayerEconomy(userId);
  if ("error" in economy) return economy;
  if (economy.ownedCueSlugs.includes(cueSlug)) return { error: "already_owned" as const };
  if (economy.balance < item.price) return { error: "insufficient_coins" as const };

  const admin = createSupabaseAdminClient();
  if (!admin) return { error: "backend_unconfigured" as const };

  const charged = await applyCoinDelta(userId, -item.price, "shop_cue", cueSlug, { slug: cueSlug });
  if ("error" in charged) return charged;

  const { error } = await admin.from("user_cues").insert({ user_id: userId, cue_slug: cueSlug });
  if (error) return { error: error.message };
  return loadPlayerEconomy(userId);
}

export async function purchaseTableSkin(userId: string, skinSlug: string) {
  const item = tableSkinCatalog.find((skin) => skin.slug === skinSlug);
  if (!item) return { error: "unknown_skin" as const };

  const economy = await loadPlayerEconomy(userId);
  if ("error" in economy) return economy;
  if (economy.ownedTableSkinSlugs.includes(skinSlug)) return { error: "already_owned" as const };
  if (economy.balance < item.price) return { error: "insufficient_coins" as const };

  const admin = createSupabaseAdminClient();
  if (!admin) return { error: "backend_unconfigured" as const };

  const charged = await applyCoinDelta(userId, -item.price, "shop_table_skin", skinSlug, { slug: skinSlug });
  if ("error" in charged) return charged;

  const { error } = await admin.from("user_table_skins").insert({ user_id: userId, skin_slug: skinSlug });
  if (error) return { error: error.message };
  return loadPlayerEconomy(userId);
}

export async function unlockHighStakeTable(userId: string) {
  const economy = await loadPlayerEconomy(userId);
  if ("error" in economy) return economy;
  if (economy.highStakeUnlocked) return { error: "already_unlocked" as const };
  if (economy.balance < economyConfig.highStakeTableUnlockCost) return { error: "insufficient_coins" as const };

  const admin = createSupabaseAdminClient();
  if (!admin) return { error: "backend_unconfigured" as const };

  const charged = await applyCoinDelta(userId, -economyConfig.highStakeTableUnlockCost, "high_stake_unlock");
  if ("error" in charged) return charged;

  await admin.from("user_tables").upsert({ user_id: userId, table_key: "high_stake" });
  await admin.from("profiles").update({ high_stake_unlocked: true }).eq("id", userId);
  return loadPlayerEconomy(userId);
}

export async function equipCue(userId: string, cueSlug: string) {
  const economy = await loadPlayerEconomy(userId);
  if ("error" in economy) return economy;
  if (!economy.ownedCueSlugs.includes(cueSlug)) return { error: "not_owned" as const };
  const admin = createSupabaseAdminClient();
  if (!admin) return { error: "backend_unconfigured" as const };
  const { error } = await admin.from("profiles").update({ equipped_cue_slug: cueSlug }).eq("id", userId);
  if (error) return { error: error.message };
  return loadPlayerEconomy(userId);
}

export async function equipTableSkin(userId: string, skinSlug: string) {
  const economy = await loadPlayerEconomy(userId);
  if ("error" in economy) return economy;
  if (!economy.ownedTableSkinSlugs.includes(skinSlug)) return { error: "not_owned" as const };
  const admin = createSupabaseAdminClient();
  if (!admin) return { error: "backend_unconfigured" as const };
  const { error } = await admin.from("profiles").update({ equipped_table_skin_slug: skinSlug }).eq("id", userId);
  if (error) return { error: error.message };
  return loadPlayerEconomy(userId);
}

export async function recordReferralSkeleton(referredUserId: string, referralCode: string) {
  const admin = createSupabaseAdminClient();
  if (!admin) return { error: "backend_unconfigured" as const };

  const { data: referrer } = await admin
    .from("profiles")
    .select("id")
    .eq("referral_code", referralCode.toUpperCase())
    .maybeSingle();
  if (!referrer || referrer.id === referredUserId) return { error: "invalid_referral" as const };

  const { error } = await admin.from("referrals").insert({
    referrer_id: referrer.id,
    referred_id: referredUserId,
    status: "registered",
  });
  if (error && !error.message.includes("duplicate")) return { error: error.message };

  await admin.from("profiles").update({ referred_by: referrer.id }).eq("id", referredUserId);
  return { ok: true as const, referrerId: referrer.id };
}