import { NextResponse } from "next/server";
import { requireUser } from "@/lib/api/auth";
import { equipCue, equipTableSkin } from "@/lib/economy/shop";

type Body = { kind: "cue" | "table_skin"; slug: string };

export async function POST(request: Request) {
  const { user, error } = await requireUser();
  if (error || !user) {
    return NextResponse.json({ error: error ?? "unauthorized" }, { status: error === "backend_unconfigured" ? 503 : 401 });
  }

  const body = (await request.json()) as Body;
  const result =
    body.kind === "cue"
      ? await equipCue(user.id, body.slug)
      : body.kind === "table_skin"
        ? await equipTableSkin(user.id, body.slug)
        : { error: "invalid_request" as const };

  if ("error" in result) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ player: result });
}