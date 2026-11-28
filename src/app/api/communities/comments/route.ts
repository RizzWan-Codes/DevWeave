import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";
import { getAdminDb } from "@/lib/firebase/admin";
import { ensureProfileForAuthUser } from "@/lib/profile";
import { toPublicAuthor } from "@/lib/privacy";
import { enforceRateLimit, RATE_LIMIT_PRESETS } from "@/lib/rate-limit";

const CommentSchema = z.object({
  postId: z.string().trim().min(1).max(120),
  body: z.string().trim().min(2, "Reply cannot be empty").max(2500),
  parentId: z.string().trim().optional(),
});

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limited = enforceRateLimit(request, {
    scope: "community_comment",
    userId: user.uid,
    ...RATE_LIMIT_PRESETS.communityWrite,
  });
  if (limited) return limited;

  const db = getAdminDb();
  if (!db) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
  }

  const raw = await request.json().catch(() => null);
  const parsed = CommentSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid comment" },
      { status: 400 }
    );
  }

  const { postId, body, parentId } = parsed.data;
  const postSnap = await db.collection("communityPosts").doc(postId).get();
  if (!postSnap.exists) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  const profile = await ensureProfileForAuthUser(user);
  if (!profile) {
    return NextResponse.json({ error: "Profile unavailable" }, { status: 500 });
  }

  const now = new Date().toISOString();
  const docRef = db.collection("communityComments").doc();
  const record = {
    id: docRef.id,
    postId,
    authorId: user.uid,
    parentId: parentId ?? null,
    body,
    helpfulCount: 0,
    createdAt: now,
  };
  await docRef.set(record);

  return NextResponse.json({
    comment: {
      id: record.id,
      postId: record.postId,
      parentId: record.parentId,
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
    },
  });
}
