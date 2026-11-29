import { NextResponse } from "next/server";
import { requireUser } from "@/lib/api/auth";
import { recordReferralSkeleton } from "@/lib/economy/shop";

export async function POST(request: Request) {
  const { user, error } = await requireUser();
  if (error || !user) {
    return NextResponse.json({ error: error ?? "unauthorized" }, { status: error === "backend_unconfigured" ? 503 : 401 });
  }

  const body = (await request.json()) as { code?: string };
  if (!body.code?.trim()) return NextResponse.json({ error: "missing_code" }, { status: 400 });

  const result = await recordReferralSkeleton(user.id, body.code.trim());
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json(result);
}