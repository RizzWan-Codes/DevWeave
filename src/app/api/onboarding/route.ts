import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";
import { getAdminDb } from "@/lib/firebase/admin";
import { ensureProfileForAuthUser, type UserProfile } from "@/lib/profile";
import { getLevelForXp, REWARD_RULES } from "@/lib/gamification";
import { INTEREST_AREAS } from "@/lib/catalog";
import { enforceRateLimit, RATE_LIMIT_PRESETS } from "@/lib/rate-limit";

const OnboardingSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "Display name must be at least 2 characters")
    .max(50),
  bio: z.string().trim().max(240).optional().default(""),
  skills: z.array(z.string().trim().min(1)).min(1, "Select at least one skill").max(20),
  interests: z
    .array(z.string().trim().min(1))
    .min(1, "Select at least one interest")
    .max(14),
  experienceLevel: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]),
  hideIdentity: z.boolean().optional().default(false),
});

export async function POST(request: Request) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limited = enforceRateLimit(request, {
    scope: "onboarding",
    userId: sessionUser.uid,
    ...RATE_LIMIT_PRESETS.communityWrite,
  });
  if (limited) return limited;

  const db = getAdminDb();
  if (!db) {
    return NextResponse.json(
      { error: "Database service unavailable." },
      { status: 503 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = OnboardingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid onboarding input.",
      },
      { status: 400 }
    );
  }

  await ensureProfileForAuthUser(sessionUser);

  const { displayName, bio, skills, interests, experienceLevel, hideIdentity } =
    parsed.data;

  const profileRef = db.collection("profiles").doc(sessionUser.uid);
  const idempotencyKey = `onboarding_complete_${sessionUser.uid}`;
  const ledgerRef = db.collection("rewardLedger").doc(idempotencyKey);

  const updatedProfile = await db.runTransaction(async (tx) => {
    const [profileSnap, ledgerSnap] = await Promise.all([
      tx.get(profileRef),
      tx.get(ledgerRef),
    ]);

    const current = profileSnap.data() as UserProfile;
    let nextXp = current.xp ?? 0;
    let nextCoins = current.coins ?? 50;
    const now = new Date().toISOString();

    if (!ledgerSnap.exists) {
      nextXp += REWARD_RULES.ONBOARDING_COMPLETE_XP;
      nextCoins += REWARD_RULES.ONBOARDING_COMPLETE_COINS;

      tx.set(ledgerRef, {
        id: idempotencyKey,
        userId: sessionUser.uid,
        eventType: "ONBOARDING_COMPLETED",
        xpDelta: REWARD_RULES.ONBOARDING_COMPLETE_XP,
        coinDelta: REWARD_RULES.ONBOARDING_COMPLETE_COINS,
        idempotencyKey,
        createdAt: now,
      });
    }

    const nextLevel = getLevelForXp(nextXp).name;

    const nextProfile: UserProfile = {
      ...current,
      displayName,
      bio: bio || null,
      skills,
      interests,
      experienceLevel,
      hideIdentity,
      onboardingCompleted: true,
      xp: nextXp,
      coins: nextCoins,
      level: nextLevel,
      updatedAt: now,
    };

    tx.set(profileRef, nextProfile, { merge: true });
    return nextProfile;
  });

  // Auto-join matching starter communities on initial onboarding completion
  if (!updatedProfile.createdAt || updatedProfile.xp <= REWARD_RULES.ONBOARDING_COMPLETE_XP) {
    const matchedSlugs = INTEREST_AREAS.filter((area) =>
      interests.some((i) => i.toLowerCase() === area.name.toLowerCase())
    ).map((a) => a.slug);

    if (matchedSlugs.length > 0) {
      const batch = db.batch();
      const now = new Date().toISOString();
      for (const slug of matchedSlugs) {
        const memberId = `${sessionUser.uid}_${slug}`;
        batch.set(
          db.collection("communityMembers").doc(memberId),
          {
            id: memberId,
            userId: sessionUser.uid,
            communityId: slug,
            joinedAt: now,
          },
          { merge: true }
        );
      }
      await batch.commit();
    }
  }

  return NextResponse.json({ profile: updatedProfile });
}
