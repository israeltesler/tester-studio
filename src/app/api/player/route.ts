import { NextResponse } from "next/server";
import { requireUser } from "@/lib/api/auth";
import { ensurePlayerBootstrap } from "@/lib/economy/coins";

export async function GET() {
  const { user, error } = await requireUser();
  if (error || !user) {
    return NextResponse.json({ error: error ?? "unauthorized" }, { status: error === "backend_unconfigured" ? 503 : 401 });
  }

  const snapshot = await ensurePlayerBootstrap(user.id, user.user_metadata?.full_name ?? user.email ?? null);
  if ("error" in snapshot) {
    return NextResponse.json({ error: snapshot.error }, { status: snapshot.error === "backend_unconfigured" ? 503 : 500 });
  }
  return NextResponse.json({ player: snapshot });
}