import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";
import { getAdminDb } from "@/lib/firebase/admin";
import { enforceRateLimit, RATE_LIMIT_PRESETS } from "@/lib/rate-limit";

const JoinSchema = z.object({
  communityId: z.string().trim().min(1).max(80),
  action: z.enum(["join", "leave"]),
});

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limited = enforceRateLimit(request, {
    scope: "community_join",
    userId: user.uid,
    ...RATE_LIMIT_PRESETS.communityWrite,
  });
  if (limited) return limited;

  const db = getAdminDb();
  if (!db) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const parsed = JoinSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { communityId, action } = parsed.data;
  const commSnap = await db.collection("communities").doc(communityId).get();
  if (!commSnap.exists || communityId === "_seed_v1") {
    return NextResponse.json({ error: "Community not found" }, { status: 404 });
  }

  const memberId = `${user.uid}_${communityId}`;
  const memberRef = db.collection("communityMembers").doc(memberId);

  if (action === "join") {
    await memberRef.set(
      {
        id: memberId,
        userId: user.uid,
        communityId,
        joinedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  } else {
    await memberRef.delete();
  }

  return NextResponse.json({ ok: true, isJoined: action === "join" });
}
