import { NextResponse } from "next/server";
import { requireUser } from "@/lib/api/auth";
import { purchaseCue, purchaseTableSkin, unlockHighStakeTable } from "@/lib/economy/shop";

type Body = { kind: "cue" | "table_skin" | "high_stake"; slug?: string };

export async function POST(request: Request) {
  const { user, error } = await requireUser();
  if (error || !user) {
    return NextResponse.json({ error: error ?? "unauthorized" }, { status: error === "backend_unconfigured" ? 503 : 401 });
  }

  const body = (await request.json()) as Body;
  let result;
  if (body.kind === "cue" && body.slug) result = await purchaseCue(user.id, body.slug);
  else if (body.kind === "table_skin" && body.slug) result = await purchaseTableSkin(user.id, body.slug);
  else if (body.kind === "high_stake") result = await unlockHighStakeTable(user.id);
  else return NextResponse.json({ error: "invalid_request" }, { status: 400 });

  if ("error" in result) {
    const status = result.error === "insufficient_coins" ? 402 : 400;
    return NextResponse.json({ error: result.error }, { status });
  }
  return NextResponse.json({ player: result });
}