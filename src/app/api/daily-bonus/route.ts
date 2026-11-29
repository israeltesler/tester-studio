import { NextResponse } from "next/server";
import { requireUser } from "@/lib/api/auth";
import { claimDailyBonus, loadPlayerEconomy } from "@/lib/economy/coins";

export async function POST() {
  const { user, error } = await requireUser();
  if (error || !user) {
    return NextResponse.json({ error: error ?? "unauthorized" }, { status: error === "backend_unconfigured" ? 503 : 401 });
  }

  const result = await claimDailyBonus(user.id);
  if ("error" in result) {
    const status = result.error === "daily_already_claimed" ? 409 : 500;
    return NextResponse.json({ error: result.error }, { status });
  }

  const player = await loadPlayerEconomy(user.id);
  if ("error" in player) return NextResponse.json({ error: player.error }, { status: 500 });
  return NextResponse.json({ player, balance: result.balance });
}