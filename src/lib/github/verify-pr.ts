import "server-only";
import { getAdminDb } from "@/lib/firebase/admin";
import { createGithubClient } from "@/lib/github/client";
import { getLevelForXp, REWARD_RULES } from "@/lib/gamification";
import type { UserProfile } from "@/lib/profile";

export type PullRequestStatus = "OPEN" | "CLOSED_UNMERGED" | "MERGED";

export interface TrackedPullRequestDoc {
  id: string;
  userId: string;
  githubPrId: string;
  repoFullName: string;
  prNumber: number;
  prTitle: string;
  prUrl: string;
  issueUrl: string | null;
  status: PullRequestStatus;
  lastVerifiedAt: string;
  createdAt: string;
}

export function parsePullRequestUrl(prUrl: string): {
  owner: string;
  repo: string;
  pullNumber: number;
} | null {
  const match = prUrl
    .trim()
    .match(
      /^https?:\/\/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)\/pull\/(\d+)(?:\/.*)?$/i
    );
  if (!match) return null;

  const pullNumber = Number.parseInt(match[3], 10);
  if (!Number.isFinite(pullNumber) || pullNumber <= 0) return null;

  return {
    owner: match[1],
    repo: match[2],
    pullNumber,
  };
}

export async function listUserTrackedPullRequests(
  userId: string
): Promise<TrackedPullRequestDoc[]> {
  const db = getAdminDb();
  if (!db) return [];

  const snap = await db
    .collection("trackedPullRequests")
    .where("userId", "==", userId)
    .get();

  return snap.docs
    .map((d) => d.data() as TrackedPullRequestDoc)
    .sort((a, b) => b.lastVerifiedAt.localeCompare(a.lastVerifiedAt));
}

export async function verifyAndTrackPullRequest(
  userId: string,
  prUrl: string,
  issueUrl?: string | null
): Promise<{
  pullRequest: TrackedPullRequestDoc;
  xpAwarded: number;
  coinsAwarded: number;
  note: string;
}> {
  const db = getAdminDb();
  if (!db) {
    throw new Error("Database unavailable");
  }

  const parsedUrl = parsePullRequestUrl(prUrl);
  if (!parsedUrl) {
    throw new Error(
      "Enter a valid GitHub PR URL (e.g. https://github.com/owner/repo/pull/123)."
    );
  }

  const profileRef = db.collection("profiles").doc(userId);
  const profileSnap = await profileRef.get();
  if (!profileSnap.exists) {
    throw new Error("Contributor profile not found.");
  }

  const profile = profileSnap.data() as UserProfile;
  if (!profile.githubId && !profile.githubUsername) {
    throw new Error(
      "Connect your GitHub account in Onboarding or Settings before verifying pull requests."
    );
  }

  const octokit = createGithubClient();
  let prData;
  try {
    const res = await octokit.rest.pulls.get({
      owner: parsedUrl.owner,
      repo: parsedUrl.repo,
      pull_number: parsedUrl.pullNumber,
    });
    prData = res.data;
  } catch {
    throw new Error(
      `Could not find pull request #${parsedUrl.pullNumber} in ${parsedUrl.owner}/${parsedUrl.repo} on GitHub.`
    );
  }

  // Strict GitHub authorship verification (prevents claiming other users' PRs)
  const prAuthorId = prData.user?.id ? String(prData.user.id) : null;
  const prAuthorLogin = prData.user?.login?.toLowerCase() ?? null;
  const matchesId = Boolean(
    profile.githubId && prAuthorId && profile.githubId === prAuthorId
  );
  const matchesLogin = Boolean(
    profile.githubUsername &&
      prAuthorLogin &&
      profile.githubUsername.toLowerCase() === prAuthorLogin
  );

  if (!matchesId && !matchesLogin) {
    throw new Error(
      `Verification failed: PR #${prData.number} was authored by @${prData.user?.login ?? "unknown"}, which does not match your connected GitHub account.`
    );
  }

  const status: PullRequestStatus = prData.merged
    ? "MERGED"
    : prData.state === "closed"
      ? "CLOSED_UNMERGED"
      : "OPEN";

  const githubPrId = String(prData.id);
  const prDocRef = db.collection("trackedPullRequests").doc(githubPrId);
  const submitLedgerId = `pr_submitted_${githubPrId}`;
  const mergeLedgerId = `pr_merged_${githubPrId}`;
  const submitLedgerRef = db.collection("rewardLedger").doc(submitLedgerId);
  const mergeLedgerRef = db.collection("rewardLedger").doc(mergeLedgerId);

  return db.runTransaction(async (tx) => {
    const [existingPrSnap, pSnap, submitSnap, mergeSnap] = await Promise.all([
      tx.get(prDocRef),
      tx.get(profileRef),
      tx.get(submitLedgerRef),
      tx.get(mergeLedgerRef),
    ]);

    if (existingPrSnap.exists) {
      const existingPr = existingPrSnap.data() as TrackedPullRequestDoc;
      if (existingPr.userId !== userId) {
        throw new Error(
          "This pull request is already tracked on another DevWeave account."
        );
      }
    }

    const currentProfile = pSnap.data() as UserProfile;
    const now = new Date().toISOString();

    let xpAwarded = 0;
    let coinsAwarded = 0;
    let raisedDelta = 0;
    let mergedDelta = 0;
    let successDelta = 0;

    if (!submitSnap.exists) {
      xpAwarded += REWARD_RULES.PR_SUBMITTED_XP;
      raisedDelta = 1;
      tx.set(submitLedgerRef, {
        id: submitLedgerId,
        userId,
        eventType: "PR_SUBMITTED",
        xpDelta: REWARD_RULES.PR_SUBMITTED_XP,
        coinDelta: 0,
        idempotencyKey: submitLedgerId,
        metadata: {
          githubPrId,
          repoFullName: `${parsedUrl.owner}/${parsedUrl.repo}`,
          prNumber: prData.number,
        },
        createdAt: now,
      });
    }

    if (status === "MERGED" && !mergeSnap.exists) {
      xpAwarded += REWARD_RULES.PR_MERGED_XP;
      coinsAwarded += REWARD_RULES.PR_MERGED_COINS;
      mergedDelta = 1;
      successDelta = 1;
      tx.set(mergeLedgerRef, {
        id: mergeLedgerId,
        userId,
        eventType: "PR_MERGED",
        xpDelta: REWARD_RULES.PR_MERGED_XP,
        coinDelta: REWARD_RULES.PR_MERGED_COINS,
        idempotencyKey: mergeLedgerId,
        metadata: {
          githubPrId,
          repoFullName: `${parsedUrl.owner}/${parsedUrl.repo}`,
          prNumber: prData.number,
        },
        createdAt: now,
      });
    }

    const nextXp = (currentProfile.xp ?? 0) + xpAwarded;
    const nextCoins = (currentProfile.coins ?? 0) + coinsAwarded;
    const nextLevel = getLevelForXp(nextXp).name;

    tx.update(profileRef, {
      xp: nextXp,
      coins: nextCoins,
      level: nextLevel,
      prsRaisedCount: (currentProfile.prsRaisedCount ?? 0) + raisedDelta,
      prsMergedCount: (currentProfile.prsMergedCount ?? 0) + mergedDelta,
      successfulContributionsCount:
        (currentProfile.successfulContributionsCount ?? 0) + successDelta,
      updatedAt: now,
    });

    const prRecord: TrackedPullRequestDoc = {
      id: githubPrId,
      userId,
      githubPrId,
      repoFullName: `${parsedUrl.owner}/${parsedUrl.repo}`,
      prNumber: prData.number,
      prTitle: prData.title,
      prUrl: prData.html_url,
      issueUrl:
        issueUrl ??
        (existingPrSnap.exists
          ? (existingPrSnap.data() as TrackedPullRequestDoc).issueUrl
          : null),
      status,
      lastVerifiedAt: now,
      createdAt: existingPrSnap.exists
        ? (existingPrSnap.data() as TrackedPullRequestDoc).createdAt
        : now,
    };

    tx.set(prDocRef, prRecord, { merge: true });

    const note =
      status === "MERGED"
        ? xpAwarded > 0
          ? `Verified merged PR on GitHub (+${xpAwarded} XP, +${coinsAwarded} coins).`
          : "Verified merged PR on GitHub (already rewarded)."
        : status === "CLOSED_UNMERGED"
          ? "PR was closed without merge on GitHub — does not count as a successful contribution."
          : xpAwarded > 0
            ? `Tracked open PR on GitHub (+${xpAwarded} participation XP). Merge reward unlocks once maintainer merges.`
            : "PR is currently open on GitHub. Re-verify once merged.";

    return {
      pullRequest: prRecord,
      xpAwarded,
      coinsAwarded,
      note,
    };
  });
}

export async function syncUserGithubPullRequests(userId: string): Promise<{
  syncedCount: number;
  totalXpAwarded: number;
  totalCoinsAwarded: number;
}> {
  const db = getAdminDb();
  if (!db) throw new Error("Database unavailable");

  const profileSnap = await db.collection("profiles").doc(userId).get();
  if (!profileSnap.exists) throw new Error("Profile not found");

  const profile = profileSnap.data() as UserProfile;
  if (!profile.githubUsername) {
    throw new Error(
      "Your GitHub username is not linked yet. Connect GitHub in Settings or Onboarding first."
    );
  }

  const octokit = createGithubClient();
  const { data } = await octokit.rest.search.issuesAndPullRequests({
    q: `is:pr author:${profile.githubUsername} is:public`,
    sort: "updated",
    order: "desc",
    per_page: 8,
  });

  let syncedCount = 0;
  let totalXpAwarded = 0;
  let totalCoinsAwarded = 0;

  for (const item of data.items) {
    if (!item.pull_request?.html_url) continue;
    try {
      const res = await verifyAndTrackPullRequest(
        userId,
        item.pull_request.html_url
      );
      syncedCount += 1;
      totalXpAwarded += res.xpAwarded;
      totalCoinsAwarded += res.coinsAwarded;
    } catch {
      // Skip individual PRs if transient error occurs
    }
  }

  return { syncedCount, totalXpAwarded, totalCoinsAwarded };
}
