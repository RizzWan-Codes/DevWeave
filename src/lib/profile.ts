import "server-only";
import { getAdminDb } from "@/lib/firebase/admin";
import type { SessionUser } from "@/lib/auth/session";

export type ExperienceLevel = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  bio: string | null;
  skills: string[];
  interests: string[];
  experienceLevel: ExperienceLevel;
  onboardingCompleted: boolean;
  githubId: string | null;
  githubUsername: string | null;
  showGithub: boolean;
  hideIdentity: boolean;
  showCoins: boolean;
  xp: number;
  level: string;
  coins: number;
  prsRaisedCount: number;
  prsMergedCount: number;
  successfulContributionsCount: number;
  createdAt: string;
  updatedAt: string;
}

export async function getProfileById(uid: string): Promise<UserProfile | null> {
  const db = getAdminDb();
  if (!db) {
    return null;
  }

  const snap = await db.collection("profiles").doc(uid).get();
  if (!snap.exists) {
    return null;
  }
  return snap.data() as UserProfile;
}

export async function ensureProfileForAuthUser(
  user: SessionUser,
  githubUsername?: string | null
): Promise<UserProfile | null> {
  const db = getAdminDb();
  if (!db) {
    return null;
  }

  const docRef = db.collection("profiles").doc(user.uid);
  const snap = await docRef.get();
  const now = new Date().toISOString();

  if (snap.exists) {
    const existing = snap.data() as UserProfile;
    const nextGithubId = user.githubId ?? existing.githubId;
    const nextGithubUsername = githubUsername ?? existing.githubUsername;
    const nextAvatar = existing.avatarUrl ?? user.picture;

    if (
      nextGithubId !== existing.githubId ||
      nextGithubUsername !== existing.githubUsername ||
      nextAvatar !== existing.avatarUrl
    ) {
      const updated: UserProfile = {
        ...existing,
        githubId: nextGithubId,
        githubUsername: nextGithubUsername,
        avatarUrl: nextAvatar,
        updatedAt: now,
      };
      await docRef.set(updated, { merge: true });
      return updated;
    }

    return existing;
  }

  const fallbackName =
    user.name?.trim() ||
    githubUsername?.trim() ||
    user.email.split("@")[0] ||
    "Developer";

  const created: UserProfile = {
    id: user.uid,
    email: user.email,
    displayName: fallbackName,
    avatarUrl: user.picture ?? null,
    bio: null,
    skills: [],
    interests: [],
    experienceLevel: "BEGINNER",
    onboardingCompleted: false,
    githubId: user.githubId ?? null,
    githubUsername: githubUsername ?? null,
    showGithub: true,
    hideIdentity: false,
    showCoins: true,
    xp: 0,
    level: "New Contributor",
    coins: 50,
    prsRaisedCount: 0,
    prsMergedCount: 0,
    successfulContributionsCount: 0,
    createdAt: now,
    updatedAt: now,
  };

  await docRef.set(created);
  return created;
}
