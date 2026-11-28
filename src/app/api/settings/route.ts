import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";
import { getAdminDb } from "@/lib/firebase/admin";
import { ensureProfileForAuthUser } from "@/lib/profile";
import {
  normalizeGithubUsername,
  resolveGithubUser,
} from "@/lib/github/verify-pr";
import { enforceRateLimit, RATE_LIMIT_PRESETS } from "@/lib/rate-limit";

const SettingsSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "Display name must be at least 2 characters")
    .max(50)
    .optional(),
  bio: z.string().trim().max(240).optional(),
  hideIdentity: z.boolean().optional(),
  showGithub: z.boolean().optional(),
  showCoins: z.boolean().optional(),
  githubUsername: z.string().trim().max(100).nullable().optional(),
});

export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limited = enforceRateLimit(request, {
    scope: "settings",
    userId: user.uid,
    ...RATE_LIMIT_PRESETS.communityWrite,
  });
  if (limited) return limited;

  const db = getAdminDb();
  if (!db) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
  }

  const raw = await request.json().catch(() => null);
  const parsed = SettingsSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid settings" },
      { status: 400 }
    );
  }

  const existing = await ensureProfileForAuthUser(user);
  if (!existing) {
    return NextResponse.json({ error: "Profile unavailable" }, { status: 500 });
  }

  let nextGithubUsername = existing.githubUsername;
  let nextGithubId = existing.githubId;

  if (parsed.data.githubUsername !== undefined) {
    const rawHandle = parsed.data.githubUsername ?? "";
    const clean = rawHandle ? normalizeGithubUsername(rawHandle) : "";

    if (!clean) {
      if (!user.githubId) {
        nextGithubUsername = null;
        nextGithubId = null;
      }
    } else if (
      clean.toLowerCase() !== (existing.githubUsername ?? "").toLowerCase()
    ) {
      try {
        const resolved = await resolveGithubUser(clean);
        if (resolved) {
          nextGithubUsername = resolved.login;
          if (!user.githubId) {
            nextGithubId = resolved.githubId;
          }
        }
      } catch (err) {
        return NextResponse.json(
          {
            error:
              err instanceof Error
                ? err.message
                : "Could not verify that GitHub username.",
          },
          { status: 400 }
        );
      }
    }
  }

  const updated = {
    ...existing,
    displayName: parsed.data.displayName ?? existing.displayName,
    bio:
      parsed.data.bio !== undefined ? parsed.data.bio || null : existing.bio,
    hideIdentity: parsed.data.hideIdentity ?? existing.hideIdentity,
    showGithub: parsed.data.showGithub ?? existing.showGithub,
    showCoins: parsed.data.showCoins ?? existing.showCoins,
    githubUsername: nextGithubUsername,
    githubId: nextGithubId,
    updatedAt: new Date().toISOString(),
  };

  await db.collection("profiles").doc(user.uid).set(updated, { merge: true });

  return NextResponse.json({ profile: updated });
}
