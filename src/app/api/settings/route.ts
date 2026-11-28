import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";
import { getAdminDb } from "@/lib/firebase/admin";
import { ensureProfileForAuthUser } from "@/lib/profile";
import { enforceRateLimit, RATE_LIMIT_PRESETS } from "@/lib/rate-limit";

const SettingsSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "Display name must be at least 2 characters")
    .max(50),
  bio: z.string().trim().max(240).optional().default(""),
  hideIdentity: z.boolean(),
  showGithub: z.boolean(),
  showCoins: z.boolean(),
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

  const updated = {
    ...existing,
    displayName: parsed.data.displayName,
    bio: parsed.data.bio || null,
    hideIdentity: parsed.data.hideIdentity,
    showGithub: parsed.data.showGithub,
    showCoins: parsed.data.showCoins,
    updatedAt: new Date().toISOString(),
  };

  await db.collection("profiles").doc(user.uid).set(updated, { merge: true });

  return NextResponse.json({ profile: updated });
}
