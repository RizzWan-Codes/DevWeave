import "server-only";
import { getAdminDb } from "@/lib/firebase/admin";
import { createGithubClient } from "@/lib/github/client";
import {
  calculatePrRewards,
  getLevelForXp,
} from "@/lib/gamification";
import type { UserProfile } from "@/lib/profile";

export type PullRequestStatus = "OPEN" | "CLOSED_UNMERGED" | "MERGED";

export type PullRequestReviewState =
  | "APPROVED"
  | "CHANGES_REQUESTED"
  | "REVIEWED"
  | "PENDING_REVIEW";

export interface LinkedPrIssue {
  repoFullName: string;
  number: number;
  url: string;
  title?: string | null;
}

export interface TrackedPullRequestDoc {
  id: string;
  userId: string;
  githubPrId: string;
  orgLogin?: string;
  repoFullName: string;
  prNumber: number;
  prTitle: string;
  prUrl: string;
  issueUrl: string | null;
  linkedIssues?: LinkedPrIssue[];
  status: PullRequestStatus;
  isOwnRepo?: boolean;
  repoStars?: number;
  starBonusXp?: number;
  reviewState?: PullRequestReviewState;
  approvedBy?: string[];
  reviewedBy?: string[];
  mergedBy?: string | null;
  mergedAt?: string | null;
  lastVerifiedAt: string;
  createdAt: string;
}

const AUTO_SYNC_COOLDOWN_MS = 45_000;
const lastAutoSyncMap = new Map<string, number>();

export function normalizeGithubUsername(raw: string): string {
  return raw
    .trim()
    .replace(/^https?:\/\/github\.com\//i, "")
    .replace(/^@+/, "")
    .split("/")[0]
    .trim();
}

export async function resolveGithubUser(usernameInput: string): Promise<{
  login: string;
  githubId: string;
} | null> {
  const clean = normalizeGithubUsername(usernameInput);
  if (!clean || !/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/.test(clean)) {
    throw new Error("Enter a valid GitHub username (letters, numbers, hyphens).");
  }

  const octokit = createGithubClient();
  try {
    const { data } = await octokit.rest.users.getByUsername({
      username: clean,
    });
    return {
      login: data.login,
      githubId: String(data.id),
    };
  } catch {
    throw new Error(`GitHub user "@${clean}" was not found.`);
  }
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

function parseIssueUrl(issueUrl: string): {
  repoFullName: string;
  number: number;
  url: string;
} | null {
  const match = issueUrl
    .trim()
    .match(
      /^https?:\/\/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)\/issues\/(\d+)(?:[/?#].*)?$/i
    );
  if (!match) return null;
  const num = Number.parseInt(match[3], 10);
  if (!Number.isFinite(num) || num <= 0) return null;
  const repoFullName = `${match[1]}/${match[2]}`;
  return {
    repoFullName,
    number: num,
    url: `https://github.com/${repoFullName}/issues/${num}`,
  };
}

function extractLinkedIssueRefs(
  body: string | null | undefined,
  defaultRepoFullName: string,
  explicitIssueUrl?: string | null
): Array<{ repoFullName: string; number: number; url: string }> {
  const found = new Map<string, { repoFullName: string; number: number; url: string }>();

  const addRef = (repoFullName: string, number: number) => {
    if (!Number.isFinite(number) || number <= 0) return;
    const key = `${repoFullName.toLowerCase()}#${number}`;
    if (!found.has(key)) {
      found.set(key, {
        repoFullName,
        number,
        url: `https://github.com/${repoFullName}/issues/${number}`,
      });
    }
  };

  if (explicitIssueUrl) {
    const parsed = parseIssueUrl(explicitIssueUrl);
    if (parsed) {
      addRef(parsed.repoFullName, parsed.number);
    }
  }

  if (body) {
    // Full GitHub issue URLs mentioned in PR body
    const urlRegex =
      /https?:\/\/github\.com\/([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)\/issues\/(\d+)/gi;
    for (const m of body.matchAll(urlRegex)) {
      const num = Number.parseInt(m[2], 10);
      addRef(m[1], num);
    }

    // Closing keywords like "Fixes #123", "Closes owner/repo#45", "Resolves #7"
    const keywordRegex =
      /\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?|ref(?:erence)?s?)\s+(?:([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+))?#(\d+)\b/gi;
    for (const m of body.matchAll(keywordRegex)) {
      const repo = m[1] ? m[1] : defaultRepoFullName;
      const num = Number.parseInt(m[2], 10);
      addRef(repo, num);
    }
  }

  return Array.from(found.values()).slice(0, 5);
}

function deriveReviewDetails(
  reviews: Array<{ user?: { login?: string | null } | null; state?: string }>,
  prAuthorLogin: string | null
): {
  reviewState: PullRequestReviewState;
  approvedBy: string[];
  reviewedBy: string[];
} {
  const latestByReviewer = new Map<string, { login: string; state: string }>();
  for (const review of reviews) {
    const login = review.user?.login ?? null;
    const key = login?.toLowerCase() ?? null;
    if (!key || !login || (prAuthorLogin && key === prAuthorLogin)) {
      continue;
    }
    const state = (review.state ?? "").toUpperCase();
    if (state === "DISMISSED") {
      latestByReviewer.delete(key);
      continue;
    }
    if (state === "APPROVED" || state === "CHANGES_REQUESTED" || state === "COMMENTED") {
      latestByReviewer.set(key, { login, state });
    }
  }

  const entries = Array.from(latestByReviewer.values());
  const approvedBy = entries
    .filter((e) => e.state === "APPROVED")
    .map((e) => e.login);
  const reviewedBy = entries.map((e) => e.login);
  const states = entries.map((e) => e.state);

  let reviewState: PullRequestReviewState = "PENDING_REVIEW";
  if (states.includes("APPROVED")) reviewState = "APPROVED";
  else if (states.includes("CHANGES_REQUESTED")) reviewState = "CHANGES_REQUESTED";
  else if (states.length > 0) reviewState = "REVIEWED";

  return { reviewState, approvedBy, reviewedBy };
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
      "Connect your GitHub username in Settings or above before verifying pull requests."
    );
  }

  const octokit = createGithubClient();
  let prData;
  let reviewsData: Array<{
    user?: { login?: string | null } | null;
    state?: string;
  }> = [];

  try {
    const [prRes, reviewsRes] = await Promise.all([
      octokit.rest.pulls.get({
        owner: parsedUrl.owner,
        repo: parsedUrl.repo,
        pull_number: parsedUrl.pullNumber,
      }),
      octokit.rest.pulls
        .listReviews({
          owner: parsedUrl.owner,
          repo: parsedUrl.repo,
          pull_number: parsedUrl.pullNumber,
          per_page: 25,
        })
        .catch(() => ({ data: [] })),
    ]);
    prData = prRes.data;
    reviewsData = reviewsRes.data;
  } catch {
    throw new Error(
      `Could not find pull request #${parsedUrl.pullNumber} in ${parsedUrl.owner}/${parsedUrl.repo} on GitHub.`
    );
  }

  // Strict GitHub authorship verification (prevents claiming other users' PRs)
  const prAuthorId = prData.user?.id ? String(prData.user.id) : null;
  const prAuthorLogin = prData.user?.login?.toLowerCase() ?? null;
  const normalizedProfileLogin = profile.githubUsername
    ? normalizeGithubUsername(profile.githubUsername).toLowerCase()
    : null;

  const matchesId = Boolean(
    profile.githubId && prAuthorId && profile.githubId === prAuthorId
  );
  const matchesLogin = Boolean(
    normalizedProfileLogin &&
      prAuthorLogin &&
      normalizedProfileLogin === prAuthorLogin
  );

  if (!matchesId && !matchesLogin) {
    throw new Error(
      `Verification failed: PR #${prData.number} was authored by @${prData.user?.login ?? "unknown"}, which does not match your connected GitHub account.`
    );
  }

  const canonicalRepo =
    prData.base?.repo?.full_name ?? `${parsedUrl.owner}/${parsedUrl.repo}`;
  const orgLogin =
    prData.base?.repo?.owner?.login ?? parsedUrl.owner;
  const repoOwnerId = prData.base?.repo?.owner?.id
    ? String(prData.base.repo.owner.id)
    : null;
  const repoOwnerLogin = orgLogin.toLowerCase();
  const isOwnRepo = Boolean(
    (profile.githubId && repoOwnerId && profile.githubId === repoOwnerId) ||
      (normalizedProfileLogin && repoOwnerLogin === normalizedProfileLogin) ||
      (prAuthorLogin && repoOwnerLogin === prAuthorLogin)
  );
  const repoStars =
    typeof prData.base?.repo?.stargazers_count === "number"
      ? prData.base.repo.stargazers_count
      : 0;
  const prRewards = calculatePrRewards({ isOwnRepo, repoStars });

  const rawIssueRefs = extractLinkedIssueRefs(
    prData.body,
    canonicalRepo,
    issueUrl
  );

  // Best-effort resolve up to 3 linked issue titles
  const linkedIssues: LinkedPrIssue[] = await Promise.all(
    rawIssueRefs.slice(0, 3).map(async (ref) => {
      const [refOwner, refRepo] = ref.repoFullName.split("/");
      try {
        const { data: iss } = await octokit.rest.issues.get({
          owner: refOwner,
          repo: refRepo,
          issue_number: ref.number,
        });
        return {
          repoFullName: ref.repoFullName,
          number: ref.number,
          url: ref.url,
          title: iss.title ?? null,
        };
      } catch {
        return {
          repoFullName: ref.repoFullName,
          number: ref.number,
          url: ref.url,
          title: null,
        };
      }
    })
  );

  const status: PullRequestStatus = prData.merged
    ? "MERGED"
    : prData.state === "closed"
      ? "CLOSED_UNMERGED"
      : "OPEN";

  const { reviewState, approvedBy, reviewedBy } = deriveReviewDetails(
    reviewsData,
    prAuthorLogin
  );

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
      xpAwarded += prRewards.submittedXp;
      raisedDelta = 1;
      tx.set(submitLedgerRef, {
        id: submitLedgerId,
        userId,
        eventType: "PR_SUBMITTED",
        xpDelta: prRewards.submittedXp,
        coinDelta: 0,
        idempotencyKey: submitLedgerId,
        metadata: {
          githubPrId,
          repoFullName: canonicalRepo,
          prNumber: prData.number,
          isOwnRepo,
          repoStars,
        },
        createdAt: now,
      });
    }

    if (status === "MERGED" && !mergeSnap.exists) {
      xpAwarded += prRewards.mergedXp;
      coinsAwarded += prRewards.mergedCoins;
      mergedDelta = 1;
      successDelta = 1;
      tx.set(mergeLedgerRef, {
        id: mergeLedgerId,
        userId,
        eventType: "PR_MERGED",
        xpDelta: prRewards.mergedXp,
        coinDelta: prRewards.mergedCoins,
        idempotencyKey: mergeLedgerId,
        metadata: {
          githubPrId,
          repoFullName: canonicalRepo,
          prNumber: prData.number,
          isOwnRepo,
          repoStars,
          starBonusXp: prRewards.starBonusXp,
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

    const existingIssueUrl = existingPrSnap.exists
      ? (existingPrSnap.data() as TrackedPullRequestDoc).issueUrl
      : null;

    const resolvedIssueUrl =
      issueUrl ?? existingIssueUrl ?? linkedIssues[0]?.url ?? null;

    const prRecord: TrackedPullRequestDoc = {
      id: githubPrId,
      userId,
      githubPrId,
      orgLogin,
      repoFullName: canonicalRepo,
      prNumber: prData.number,
      prTitle: prData.title,
      prUrl: prData.html_url,
      issueUrl: resolvedIssueUrl,
      linkedIssues,
      status,
      isOwnRepo,
      repoStars,
      starBonusXp: prRewards.starBonusXp,
      reviewState,
      approvedBy,
      reviewedBy,
      mergedBy: prData.merged_by?.login ?? null,
      mergedAt: prData.merged_at ?? null,
      lastVerifiedAt: now,
      createdAt: existingPrSnap.exists
        ? (existingPrSnap.data() as TrackedPullRequestDoc).createdAt
        : now,
    };

    tx.set(prDocRef, prRecord, { merge: true });

    const ownRepoNoteSuffix = isOwnRepo
      ? " (Own repository: 1 XP, 0 coins — full rewards & star bonus apply on external repos.)"
      : prRewards.starBonusXp > 0
        ? ` (Includes +${prRewards.starBonusXp} XP from ${repoStars.toLocaleString()} repo stars.)`
        : "";

    const note =
      status === "MERGED"
        ? xpAwarded > 0
          ? `Verified merged PR on GitHub (+${xpAwarded} XP, +${coinsAwarded} coins).${ownRepoNoteSuffix}`
          : `Verified merged PR on GitHub (already rewarded).${ownRepoNoteSuffix}`
        : status === "CLOSED_UNMERGED"
          ? "PR was closed without merge on GitHub — does not count as a successful contribution."
          : reviewState === "APPROVED"
            ? `PR approved by ${approvedBy.map((u) => `@${u}`).join(", ")} — awaiting merge.`
            : xpAwarded > 0
              ? `Tracked open PR on GitHub (+${xpAwarded} participation XP).${ownRepoNoteSuffix}`
              : "PR is currently open on GitHub. Updates automatically when reviewed or merged.";

    return {
      pullRequest: prRecord,
      xpAwarded,
      coinsAwarded,
      note,
    };
  });
}

export async function syncUserGithubPullRequests(
  userId: string,
  options?: { respectCooldown?: boolean }
): Promise<{
  syncedCount: number;
  totalXpAwarded: number;
  totalCoinsAwarded: number;
  skippedByCooldown?: boolean;
}> {
  const db = getAdminDb();
  if (!db) throw new Error("Database unavailable");

  if (options?.respectCooldown) {
    const last = lastAutoSyncMap.get(userId) ?? 0;
    if (Date.now() - last < AUTO_SYNC_COOLDOWN_MS) {
      return {
        syncedCount: 0,
        totalXpAwarded: 0,
        totalCoinsAwarded: 0,
        skippedByCooldown: true,
      };
    }
  }

  const profileSnap = await db.collection("profiles").doc(userId).get();
  if (!profileSnap.exists) throw new Error("Profile not found");

  const profile = profileSnap.data() as UserProfile;
  const cleanHandle = profile.githubUsername
    ? normalizeGithubUsername(profile.githubUsername)
    : "";

  if (!cleanHandle) {
    throw new Error(
      "Your GitHub username is not linked yet. Connect GitHub in Settings or PR Verification first."
    );
  }

  lastAutoSyncMap.set(userId, Date.now());

  const octokit = createGithubClient();
  const [searchRes, eventsRes, existingPrs] = await Promise.allSettled([
    octokit.rest.search.issuesAndPullRequests({
      q: `is:pr author:${cleanHandle} is:public`,
      sort: "updated",
      order: "desc",
      per_page: 12,
    }),
    octokit.rest.activity.listPublicEventsForUser({
      username: cleanHandle,
      per_page: 25,
    }),
    listUserTrackedPullRequests(userId),
  ]);

  const urlSet = new Set<string>();

  // 1. Immediate public PR events (avoids GitHub Search indexing lag on newly opened PRs)
  if (eventsRes.status === "fulfilled") {
    for (const event of eventsRes.value.data) {
      if (event.type !== "PullRequestEvent" && event.type !== "PullRequestReviewEvent") {
        continue;
      }
      const payload = event.payload as
        | { pull_request?: { html_url?: string } }
        | undefined;
      if (payload?.pull_request?.html_url) {
        urlSet.add(payload.pull_request.html_url);
      }
    }
  }

  // 2. GitHub Search index results
  if (searchRes.status === "fulfilled") {
    for (const item of searchRes.value.data.items) {
      if (item.pull_request?.html_url) {
        urlSet.add(item.pull_request.html_url);
      }
    }
  }

  // 3. Re-check all OPEN PRs and backfill any tracked PR missing org/linkedIssues/reviewers
  if (existingPrs.status === "fulfilled") {
    for (const pr of existingPrs.value) {
      if (
        pr.status === "OPEN" ||
        !pr.orgLogin ||
        pr.approvedBy === undefined ||
        pr.linkedIssues === undefined ||
        pr.isOwnRepo === undefined ||
        pr.repoStars === undefined
      ) {
        urlSet.add(pr.prUrl);
      }
    }
  }

  const urlsToVerify = Array.from(urlSet).slice(0, 15);
  let syncedCount = 0;
  let totalXpAwarded = 0;
  let totalCoinsAwarded = 0;

  for (let i = 0; i < urlsToVerify.length; i += 4) {
    const chunk = urlsToVerify.slice(i, i + 4);
    const settled = await Promise.allSettled(
      chunk.map((url) => verifyAndTrackPullRequest(userId, url))
    );
    for (const result of settled) {
      if (result.status === "fulfilled") {
        syncedCount += 1;
        totalXpAwarded += result.value.xpAwarded;
        totalCoinsAwarded += result.value.coinsAwarded;
      }
    }
  }

  return { syncedCount, totalXpAwarded, totalCoinsAwarded };
}

export async function autoSyncUserGithubPullRequests(
  userId: string
): Promise<boolean> {
  try {
    const res = await syncUserGithubPullRequests(userId, {
      respectCooldown: true,
    });
    return !res.skippedByCooldown && res.syncedCount > 0;
  } catch {
    return false;
  }
}
