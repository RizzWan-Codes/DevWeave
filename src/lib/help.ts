import "server-only";
import { getAdminDb } from "@/lib/firebase/admin";
import { toPublicAuthor, type PublicAuthorView } from "@/lib/privacy";
import { ensureProfileForAuthUser, type UserProfile } from "@/lib/profile";
import { getLevelForXp, REWARD_RULES } from "@/lib/gamification";
import type { SessionUser } from "@/lib/auth/session";
import {
  HELP_TYPES,
  type HelpCommentView,
  type HelpPostView,
  type HelpThreadDetail,
  type HelpType,
} from "@/lib/help-types";

export { HELP_TYPES };
export type { HelpCommentView, HelpPostView, HelpThreadDetail, HelpType };

export interface HelpPostRecord {
  id: string;
  authorId: string;
  repoFullName: string;
  issueNumber: number;
  issueUrl: string;
  issueTitle: string;
  title: string;
  problemDescription: string;
  alreadyTried: string;
  helpType: string;
  createdAt: string;
  updatedAt: string;
}

export interface HelpCommentRecord {
  id: string;
  helpPostId: string;
  authorId: string;
  parentId: string | null;
  body: string;
  isHelpful: boolean;
  helpfulCount: number;
  createdAt: string;
}

async function fetchProfilesMap(
  uids: string[]
): Promise<Map<string, UserProfile>> {
  const db = getAdminDb();
  const map = new Map<string, UserProfile>();
  if (!db || uids.length === 0) return map;

  const unique = Array.from(new Set(uids));
  const refs = unique.map((id) => db.collection("profiles").doc(id));
  const snaps = await db.getAll(...refs);
  for (const snap of snaps) {
    if (snap.exists) {
      map.set(snap.id, snap.data() as UserProfile);
    }
  }
  return map;
}

function toAuthor(
  profile: UserProfile | undefined,
  fallbackId: string
): PublicAuthorView {
  if (!profile) {
    return {
      isAnonymous: false,
      displayName: "Contributor",
      avatarUrl: null,
      githubUsername: null,
      profileHref: `/u/${fallbackId}`,
      level: "New Contributor",
    };
  }
  return toPublicAuthor({
    id: profile.id,
    displayName: profile.displayName,
    avatarUrl: profile.avatarUrl,
    githubUsername: profile.githubUsername,
    showGithub: profile.showGithub,
    hideIdentity: profile.hideIdentity,
    level: profile.level,
  });
}

export async function listHelpPosts(filters?: {
  repoFullName?: string;
  issueNumber?: number;
  helpType?: string;
  query?: string;
}): Promise<HelpPostView[]> {
  const db = getAdminDb();
  if (!db) return [];

  let ref: FirebaseFirestore.Query = db.collection("helpPosts");
  if (filters?.repoFullName && filters.issueNumber) {
    ref = ref
      .where("repoFullName", "==", filters.repoFullName)
      .where("issueNumber", "==", filters.issueNumber);
  }

  const [postsSnap, commentsSnap] = await Promise.all([
    ref.get(),
    db.collection("helpComments").get(),
  ]);

  const rawPosts = postsSnap.docs.map((d) => d.data() as HelpPostRecord);
  const rawComments = commentsSnap.docs.map((d) => d.data() as HelpCommentRecord);

  const commentCounts = new Map<string, number>();
  const helpfulFlags = new Map<string, boolean>();
  for (const c of rawComments) {
    commentCounts.set(c.helpPostId, (commentCounts.get(c.helpPostId) ?? 0) + 1);
    if (c.isHelpful) {
      helpfulFlags.set(c.helpPostId, true);
    }
  }

  const profilesMap = await fetchProfilesMap(rawPosts.map((p) => p.authorId));
  const q = filters?.query?.trim().toLowerCase() ?? "";

  return rawPosts
    .filter((p) => {
      if (
        filters?.helpType &&
        filters.helpType !== "All" &&
        p.helpType !== filters.helpType
      ) {
        return false;
      }
      if (
        filters?.repoFullName &&
        !filters?.issueNumber &&
        !p.repoFullName.toLowerCase().includes(filters.repoFullName.toLowerCase())
      ) {
        return false;
      }
      if (q) {
        const hay = `${p.title} ${p.repoFullName} ${p.issueTitle} ${p.problemDescription}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((p) => ({
      id: p.id,
      repoFullName: p.repoFullName,
      issueNumber: p.issueNumber,
      issueUrl: p.issueUrl,
      issueTitle: p.issueTitle,
      title: p.title,
      problemDescription: p.problemDescription,
      alreadyTried: p.alreadyTried,
      helpType: p.helpType,
      createdAt: p.createdAt,
      commentCount: commentCounts.get(p.id) ?? 0,
      hasHelpfulAnswer: helpfulFlags.get(p.id) ?? false,
      author: toAuthor(profilesMap.get(p.authorId), p.authorId),
    }));
}

export async function getHelpThreadDetail(
  postId: string,
  viewerUid?: string | null
): Promise<HelpThreadDetail | null> {
  const db = getAdminDb();
  if (!db) return null;

  const postSnap = await db.collection("helpPosts").doc(postId).get();
  if (!postSnap.exists) return null;

  const post = postSnap.data() as HelpPostRecord;
  const commentsSnap = await db
    .collection("helpComments")
    .where("helpPostId", "==", postId)
    .get();

  const rawComments = commentsSnap.docs
    .map((d) => d.data() as HelpCommentRecord)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  const profilesMap = await fetchProfilesMap([
    post.authorId,
    ...rawComments.map((c) => c.authorId),
  ]);

  return {
    post: {
      id: post.id,
      repoFullName: post.repoFullName,
      issueNumber: post.issueNumber,
      issueUrl: post.issueUrl,
      issueTitle: post.issueTitle,
      title: post.title,
      problemDescription: post.problemDescription,
      alreadyTried: post.alreadyTried,
      helpType: post.helpType,
      createdAt: post.createdAt,
      commentCount: rawComments.length,
      hasHelpfulAnswer: rawComments.some((c) => c.isHelpful),
      author: toAuthor(profilesMap.get(post.authorId), post.authorId),
    },
    isPostAuthor: Boolean(viewerUid && viewerUid === post.authorId),
    comments: rawComments.map((c) => ({
      id: c.id,
      helpPostId: c.helpPostId,
      parentId: c.parentId ?? null,
      body: c.body,
      isHelpful: Boolean(c.isHelpful),
      helpfulCount: c.helpfulCount ?? 0,
      isOwnComment: Boolean(viewerUid && viewerUid === c.authorId),
      createdAt: c.createdAt,
      author: toAuthor(profilesMap.get(c.authorId), c.authorId),
    })),
  };
}

export async function createHelpPost(
  sessionUser: SessionUser,
  input: {
    repoFullName: string;
    issueNumber: number;
    issueUrl: string;
    issueTitle: string;
    title: string;
    problemDescription: string;
    alreadyTried: string;
    helpType: HelpType;
  }
): Promise<HelpPostView> {
  const db = getAdminDb();
  if (!db) {
    throw new Error("Database unavailable");
  }

  const profile = await ensureProfileForAuthUser(sessionUser);
  if (!profile) {
    throw new Error("Profile unavailable");
  }

  const now = new Date().toISOString();
  const docRef = db.collection("helpPosts").doc();
  const record: HelpPostRecord = {
    id: docRef.id,
    authorId: profile.id,
    repoFullName: input.repoFullName,
    issueNumber: input.issueNumber,
    issueUrl: input.issueUrl,
    issueTitle: input.issueTitle,
    title: input.title,
    problemDescription: input.problemDescription,
    alreadyTried: input.alreadyTried,
    helpType: input.helpType,
    createdAt: now,
    updatedAt: now,
  };

  await docRef.set(record);

  return {
    id: record.id,
    repoFullName: record.repoFullName,
    issueNumber: record.issueNumber,
    issueUrl: record.issueUrl,
    issueTitle: record.issueTitle,
    title: record.title,
    problemDescription: record.problemDescription,
    alreadyTried: record.alreadyTried,
    helpType: record.helpType,
    createdAt: record.createdAt,
    commentCount: 0,
    hasHelpfulAnswer: false,
    author: toAuthor(profile, profile.id),
  };
}

export async function addHelpComment(
  sessionUser: SessionUser,
  input: {
    helpPostId: string;
    body: string;
    parentId?: string;
  }
): Promise<HelpCommentView> {
  const db = getAdminDb();
  if (!db) throw new Error("Database unavailable");

  const postSnap = await db.collection("helpPosts").doc(input.helpPostId).get();
  if (!postSnap.exists) {
    throw new Error("Help post not found");
  }

  const profile = await ensureProfileForAuthUser(sessionUser);
  if (!profile) throw new Error("Profile unavailable");

  const now = new Date().toISOString();
  const docRef = db.collection("helpComments").doc();
  const record: HelpCommentRecord = {
    id: docRef.id,
    helpPostId: input.helpPostId,
    authorId: profile.id,
    parentId: input.parentId ?? null,
    body: input.body,
    isHelpful: false,
    helpfulCount: 0,
    createdAt: now,
  };

  await docRef.set(record);

  return {
    id: record.id,
    helpPostId: record.helpPostId,
    parentId: record.parentId,
    body: record.body,
    isHelpful: false,
    helpfulCount: 0,
    isOwnComment: true,
    createdAt: record.createdAt,
    author: toAuthor(profile, profile.id),
  };
}

export async function markHelpCommentHelpful(
  voterUid: string,
  commentId: string
): Promise<{
  helpfulCount: number;
  rewardGranted: boolean;
}> {
  const db = getAdminDb();
  if (!db) throw new Error("Database unavailable");

  const commentRef = db.collection("helpComments").doc(commentId);
  const voteId = `${voterUid}_${commentId}`;
  const voteRef = db.collection("helpfulVotes").doc(voteId);
  const rewardId = `helpful_answer_${commentId}`;
  const rewardRef = db.collection("rewardLedger").doc(rewardId);

  return db.runTransaction(async (tx) => {
    const [commentSnap, voteSnap, rewardSnap] = await Promise.all([
      tx.get(commentRef),
      tx.get(voteRef),
      tx.get(rewardRef),
    ]);

    if (!commentSnap.exists) {
      throw new Error("Comment not found");
    }

    const comment = commentSnap.data() as HelpCommentRecord;
    if (comment.authorId === voterUid) {
      throw new Error("You cannot mark your own reply as helpful");
    }

    if (voteSnap.exists) {
      return {
        helpfulCount: comment.helpfulCount ?? 0,
        rewardGranted: false,
      };
    }

    // All Firestore transaction reads MUST run before any tx.set / tx.update writes
    const authorRef = db.collection("profiles").doc(comment.authorId);
    const authorSnap = !rewardSnap.exists ? await tx.get(authorRef) : null;

    const nextCount = (comment.helpfulCount ?? 0) + 1;
    const now = new Date().toISOString();

    tx.set(voteRef, {
      id: voteId,
      voterUid,
      commentId,
      createdAt: now,
    });

    tx.update(commentRef, {
      isHelpful: true,
      helpfulCount: nextCount,
    });

    let rewardGranted = false;
    if (authorSnap && authorSnap.exists) {
      const author = authorSnap.data() as UserProfile;
      const nextXp = (author.xp ?? 0) + REWARD_RULES.HELPFUL_ANSWER_XP;
      const nextCoins =
        (author.coins ?? 0) + REWARD_RULES.HELPFUL_ANSWER_COINS;

      tx.update(authorRef, {
        xp: nextXp,
        coins: nextCoins,
        level: getLevelForXp(nextXp).name,
        updatedAt: now,
      });

      tx.set(rewardRef, {
        id: rewardId,
        userId: comment.authorId,
        eventType: "HELPFUL_ANSWER",
        xpDelta: REWARD_RULES.HELPFUL_ANSWER_XP,
        coinDelta: REWARD_RULES.HELPFUL_ANSWER_COINS,
        idempotencyKey: rewardId,
        metadata: { commentId, helpPostId: comment.helpPostId },
        createdAt: now,
      });
      rewardGranted = true;
    }

    return {
      helpfulCount: nextCount,
      rewardGranted,
    };
  });
}
