"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  CheckCircle2,
  CornerDownRight,
  Loader2,
  MessageSquare,
  Shield,
} from "lucide-react";
import type { HelpCommentView, HelpThreadDetail } from "@/lib/help-types";
import { REWARD_RULES } from "@/lib/gamification";

interface HelpThreadClientProps {
  initialDetail: HelpThreadDetail;
  isAuthenticated: boolean;
}

function formatUtcDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function HelpThreadClient({
  initialDetail,
  isAuthenticated,
}: HelpThreadClientProps) {
  const router = useRouter();
  const [comments, setComments] = React.useState<HelpCommentView[]>(
    initialDetail.comments
  );
  const [replyTargetId, setReplyTargetId] = React.useState<string | null>(null);
  const [replyBody, setReplyBody] = React.useState("");
  const [nestedBody, setNestedBody] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [helpfulBusyId, setHelpfulBusyId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const { post, isPostAuthor } = initialDetail;

  const topLevelComments = React.useMemo(
    () => comments.filter((c) => c.parentId === null),
    [comments]
  );

  const childMap = React.useMemo(() => {
    const map = new Map<string, HelpCommentView[]>();
    for (const comment of comments) {
      if (!comment.parentId) continue;
      const list = map.get(comment.parentId) ?? [];
      list.push(comment);
      map.set(comment.parentId, list);
    }
    return map;
  }, [comments]);

  async function submitComment(body: string, parentId: string | null) {
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/help/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          helpPostId: post.id,
          body: body.trim(),
          parentId: parentId ?? undefined,
        }),
      });
      const json = (await res.json()) as {
        comment?: HelpCommentView;
        error?: string;
      };
      if (!res.ok || !json.comment) {
        setError(json.error ?? "Failed to post reply.");
        return;
      }

      setComments((prev) => [...prev, json.comment!]);
      if (parentId) {
        setNestedBody("");
        setReplyTargetId(null);
      } else {
        setReplyBody("");
      }
      router.refresh();
    } catch {
      setError("Network error while posting reply.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleMarkHelpful(commentId: string) {
    setError(null);
    setNotice(null);
    setHelpfulBusyId(commentId);
    try {
      const res = await fetch("/api/help/helpful", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ commentId }),
      });
      const json = (await res.json()) as {
        helpfulCount?: number;
        rewardGranted?: boolean;
        error?: string;
      };
      if (!res.ok) {
        setError(json.error ?? "Could not mark reply as helpful.");
        return;
      }

      setComments((prev) =>
        prev.map((c) =>
          c.id === commentId
            ? {
                ...c,
                isHelpful: true,
                helpfulCount: json.helpfulCount ?? c.helpfulCount + 1,
              }
            : c
        )
      );
      if (json.rewardGranted) {
        setNotice(
          `Marked helpful. Contributor awarded +${REWARD_RULES.HELPFUL_ANSWER_XP} XP and +${REWARD_RULES.HELPFUL_ANSWER_COINS} hint coins.`
        );
      } else {
        setNotice("Marked as helpful.");
      }
      router.refresh();
    } catch {
      setError("Network error while recording helpful rating.");
    } finally {
      setHelpfulBusyId(null);
    }
  }

  function renderAuthor(author: HelpCommentView["author"]) {
    return (
      <div className="flex items-center gap-2 min-w-0">
        {author.isAnonymous && (
          <Shield className="h-3.5 w-3.5 shrink-0 text-accent-emerald" />
        )}
        {author.profileHref ? (
          <Link
            href={author.profileHref}
            className="truncate text-xs font-semibold text-ink hover:text-accent"
          >
            {author.displayName}
          </Link>
        ) : (
          <span className="truncate text-xs font-semibold text-ink">
            {author.displayName}
          </span>
        )}
        <span className="rounded border border-accent-emerald/35 bg-accent-emerald/10 px-1.5 py-0.5 font-mono text-[10px] text-accent-emerald">
          {author.level}
        </span>
      </div>
    );
  }

  function renderCommentCard(comment: HelpCommentView, isNested = false) {
    const replies = childMap.get(comment.id) ?? [];

    return (
      <div key={comment.id} className={isNested ? "ml-5 sm:ml-8" : ""}>
        <div
          className={`rounded-2xl border p-4 space-y-3 ${
            comment.isHelpful
              ? "border-accent-emerald/45 bg-accent-emerald/5"
              : "border-border bg-surface-subtle"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {isNested && (
                <CornerDownRight className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
              )}
              {renderAuthor(comment.author)}
              {formatUtcDate(comment.createdAt) && (
                <span className="font-mono text-[10px] text-ink-muted">
                  · {formatUtcDate(comment.createdAt)}
                </span>
              )}
            </div>

            {comment.isHelpful && (
              <span className="inline-flex items-center gap-1 rounded-md border border-accent-emerald/45 bg-accent-emerald/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-accent-emerald">
                <CheckCircle2 className="h-3 w-3" />
                Helpful Answer
              </span>
            )}
          </div>

          <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink-secondary break-words">
            {comment.body}
          </p>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-3">
              {isAuthenticated && !isNested && (
                <button
                  type="button"
                  onClick={() =>
                    setReplyTargetId((cur) =>
                      cur === comment.id ? null : comment.id
                    )
                  }
                  className="inline-flex cursor-pointer items-center gap-1 font-mono text-[11px] text-ink-muted hover:text-ink"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Reply
                </button>
              )}

              {isPostAuthor &&
                !comment.isOwnComment &&
                !comment.isHelpful && (
                  <button
                    type="button"
                    disabled={helpfulBusyId === comment.id}
                    onClick={() => handleMarkHelpful(comment.id)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-accent-emerald/45 bg-accent-emerald/12 px-2.5 py-1 font-mono text-[11px] font-semibold text-accent-emerald transition-colors hover:bg-accent-emerald/22 disabled:opacity-60"
                  >
                    {helpfulBusyId === comment.id ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Award className="h-3.5 w-3.5" />
                    )}
                    Mark Helpful (+{REWARD_RULES.HELPFUL_ANSWER_XP} XP / +
                    {REWARD_RULES.HELPFUL_ANSWER_COINS} Coins)
                  </button>
                )}
            </div>

            {comment.helpfulCount > 0 && (
              <span className="font-mono text-[10px] text-accent-emerald">
                {comment.helpfulCount} helpful vote
                {comment.helpfulCount === 1 ? "" : "s"}
              </span>
            )}
          </div>
        </div>

        {replyTargetId === comment.id && isAuthenticated && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitComment(nestedBody, comment.id);
            }}
            className="mt-2 ml-5 sm:ml-8 rounded-xl border border-border-strong bg-bg p-3.5 space-y-2.5"
          >
            <textarea
              rows={2}
              required
              minLength={5}
              value={nestedBody}
              onChange={(e) => setNestedBody(e.target.value)}
              placeholder={`Reply to ${comment.author.displayName}...`}
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReplyTargetId(null)}
                className="cursor-pointer rounded-lg border border-border px-3 py-1 text-[11px] text-ink-muted hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-accent px-3 py-1 text-[11px] font-semibold text-[#06110e] disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-3 w-3 animate-spin" />}
                Post Reply
              </button>
            </div>
          </form>
        )}

        {replies.length > 0 && (
          <div className="mt-2.5 space-y-2.5">
            {replies.map((child) => renderCommentCard(child, true))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/help"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Help Forum
        </Link>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`/issues/${post.repoFullName}/${post.issueNumber}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-accent/40 bg-accent/10 px-3 py-1.5 font-mono text-xs font-semibold text-accent hover:bg-accent/20"
          >
            Issue Workspace
          </Link>
          <a
            href={post.issueUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-xl border border-border-strong bg-surface-subtle px-3 py-1.5 font-mono text-xs text-ink-secondary hover:text-ink"
          >
            GitHub Issue #{post.issueNumber}
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {/* Main Help Request Card */}
      <article className="bento-card p-6 space-y-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-[#4f8ef7]/35 bg-[#4f8ef7]/12 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#8cb8ff]">
              {post.repoFullName} #{post.issueNumber}
            </span>
            <span className="rounded-md border border-border-strong bg-surface-subtle px-2.5 py-0.5 font-mono text-[11px] text-ink-secondary">
              {post.helpType}
            </span>
          </div>

          <h1 className="font-display text-2xl font-bold text-ink break-words">
            {post.title}
          </h1>

          {post.issueTitle && (
            <p className="text-xs text-ink-muted break-words">
              Linked Issue: {post.issueTitle}
            </p>
          )}
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-border bg-surface-subtle p-4 space-y-2">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-accent-warm">
              What Is Blocking Progress
            </p>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink-secondary break-words">
              {post.problemDescription}
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-surface-subtle p-4 space-y-2">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-accent-emerald">
              Already Tried
            </p>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink-secondary break-words">
              {post.alreadyTried}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-xs text-ink-muted">
          {renderAuthor(post.author)}
          {formatUtcDate(post.createdAt) && (
            <span className="font-mono text-[11px]">
              Posted {formatUtcDate(post.createdAt)}
            </span>
          )}
        </div>
      </article>

      {error && (
        <div className="rounded-xl border border-accent-rose/40 bg-accent-rose/10 px-4 py-3 text-xs text-ink">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-xl border border-accent-emerald/40 bg-accent-emerald/10 px-4 py-3 text-xs text-accent-emerald">
          {notice}
        </div>
      )}

      {/* Replies Section */}
      <section className="bento-card p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-ink">
            Peer Replies ({comments.length})
          </h2>
          {isPostAuthor && (
            <span className="font-mono text-[11px] text-accent-emerald">
              Mark helpful answers to reward peers
            </span>
          )}
        </div>

        {topLevelComments.length === 0 ? (
          <p className="text-xs text-ink-muted">
            No replies yet. Share code navigation tips, reproduction ideas, or
            test commands below.
          </p>
        ) : (
          <div className="space-y-3">
            {topLevelComments.map((comment) => renderCommentCard(comment))}
          </div>
        )}

        {isAuthenticated ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitComment(replyBody, null);
            }}
            className="border-t border-border pt-5 space-y-3"
          >
            <label className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Add a Troubleshooting Reply
            </label>
            <textarea
              rows={3}
              required
              minLength={5}
              maxLength={3000}
              value={replyBody}
              onChange={(e) => setReplyBody(e.target.value)}
              placeholder="Point out relevant files, explain test setup, or suggest a debugging check..."
              className="w-full rounded-xl border border-border-strong bg-bg px-3.5 py-2.5 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-[#06110e] disabled:opacity-60"
              >
                {submitting && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                Post Reply
              </button>
            </div>
          </form>
        ) : (
          <div className="border-t border-border pt-4 flex items-center justify-between gap-3">
            <p className="text-xs text-ink-secondary">
              Sign in to reply and earn XP + coins when your answer helps.
            </p>
            <Link
              href={`/login?next=/help/${post.id}`}
              className="rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-[#06110e]"
            >
              Sign In
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
