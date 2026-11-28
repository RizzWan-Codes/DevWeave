import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";
import { getAdminDb } from "@/lib/firebase/admin";
import { ensureProfileForAuthUser } from "@/lib/profile";
import { toPublicAuthor } from "@/lib/privacy";
import { enforceRateLimit, RATE_LIMIT_PRESETS } from "@/lib/rate-limit";

const CreatePostSchema = z.object({
  communityId: z.string().trim().min(1).max(80),
  type: z.enum([
    "DISCUSSION",
    "QUESTION",
    "ANNOUNCEMENT",
    "SHOWCASE",
    "RESOURCE",
  ]),
  title: z.string().trim().min(4, "Title must be at least 4 characters").max(140),
  body: z.string().trim().min(10, "Post body must be at least 10 characters").max(4000),
});

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limited = enforceRateLimit(request, {
    scope: "community_post",
    userId: user.uid,
    ...RATE_LIMIT_PRESETS.communityWrite,
  });
  if (limited) return limited;

  const db = getAdminDb();
  if (!db) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
  }

  const raw = await request.json().catch(() => null);
  const parsed = CreatePostSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid post input" },
      { status: 400 }
    );
  }

  const { communityId, type, title, body } = parsed.data;
  const commSnap = await db.collection("communities").doc(communityId).get();
  if (!commSnap.exists || communityId === "_seed_v1") {
    return NextResponse.json({ error: "Community not found" }, { status: 404 });
  }

  const profile = await ensureProfileForAuthUser(user);
  if (!profile) {
    return NextResponse.json({ error: "Profile unavailable" }, { status: 500 });
  }

  const now = new Date().toISOString();
  const docRef = db.collection("communityPosts").doc();
  const record = {
    id: docRef.id,
    communityId,
    authorId: user.uid,
    type,
    title,
    body,
    helpfulCount: 0,
    createdAt: now,
    updatedAt: now,
  };

  await docRef.set(record);

  return NextResponse.json({
    post: {
      id: record.id,
      communityId: record.communityId,
      type: record.type,
      title: record.title,
      body: record.body,
      helpfulCount: 0,
      createdAt: record.createdAt,
      author: toPublicAuthor({
        id: profile.id,
        displayName: profile.displayName,
        avatarUrl: profile.avatarUrl,
        githubUsername: profile.githubUsername,
        showGithub: profile.showGithub,
        hideIdentity: profile.hideIdentity,
        level: profile.level,
      }),
      comments: [],
    },
  });
}
