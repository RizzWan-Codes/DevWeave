import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";
import { getAdminDb } from "@/lib/firebase/admin";
import { enforceRateLimit, RATE_LIMIT_PRESETS } from "@/lib/rate-limit";

const FollowSchema = z.object({
  targetUserId: z.string().trim().min(1).max(120),
  action: z.enum(["follow", "unfollow"]),
});

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limited = enforceRateLimit(request, {
    scope: "follows",
    userId: user.uid,
    ...RATE_LIMIT_PRESETS.communityWrite,
  });
  if (limited) return limited;

  const db = getAdminDb();
  if (!db) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
  }

  const raw = await request.json().catch(() => null);
  const parsed = FollowSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { targetUserId, action } = parsed.data;
  if (targetUserId === user.uid) {
    return NextResponse.json(
      { error: "You cannot follow your own profile" },
      { status: 400 }
    );
  }

  const targetSnap = await db.collection("profiles").doc(targetUserId).get();
  if (!targetSnap.exists) {
    return NextResponse.json({ error: "Contributor not found" }, { status: 404 });
  }

  const followId = `${user.uid}_${targetUserId}`;
  const followRef = db.collection("follows").doc(followId);

  if (action === "follow") {
    await followRef.set(
      {
        id: followId,
        followerId: user.uid,
        followingId: targetUserId,
        createdAt: new Date().toISOString(),
      },
      { merge: true }
    );
  } else {
    await followRef.delete();
  }

  return NextResponse.json({ ok: true, isFollowing: action === "follow" });
}
