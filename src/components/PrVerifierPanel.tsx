"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  CheckCircle2,
  GitMerge,
  GitPullRequest,
  Loader2,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import type {
  PullRequestReviewState,
  PullRequestStatus,
  TrackedPullRequestDoc,
} from "@/lib/github/verify-pr";

interface PrVerifierPanelProps {
  initialPullRequests: TrackedPullRequestDoc[];
  githubUsername: string | null;
  defaultIssueUrl?: string;
  canEdit?: boolean;
  title?: string;
}

function getStatusBadge(status: PullRequestStatus) {
  if (status === "MERGED") {
    return {
      label: "Merged",
      icon: GitMerge,
      className:
        "border-accent-emerald/45 bg-accent-emerald/15 text-accent-emerald",
    };
  }
  if (status === "CLOSED_UNMERGED") {
    return {
      label: "Closed (Unmerged)",
      icon: XCircle,
      className: "border-accent-rose/40 bg-accent-rose/10 text-accent-rose",
    };
  }
  return {
    label: "Open PR",
    icon: GitPullRequest,
    className: "border-[#4f8ef7]/45 bg-[#4f8ef7]/15 text-[#8cb8ff]",
  };
}

function getReviewBadge(
  status: PullRequestStatus,
  reviewState?: PullRequestReviewState
) {
  if (status === "MERGED") {
    return {
      label: "DevWeave Verified",
      className:
        "border-accent-emerald/35 bg-accent-emerald/10 text-accent-emerald",
    };
  }
  if (status === "CLOSED_UNMERGED") return null;
  if (reviewState === "APPROVED") {
    return {
      label: "Maintainer Approved",
      className:
        "border-accent-emerald/35 bg-accent-emerald/10 text-accent-emerald",
    };
  }
  if (reviewState === "CHANGES_REQUESTED") {
    return {
      label: "Changes Requested",
      className: "border-accent-warm/40 bg-accent-warm/10 text-accent-warm",
    };
  }
  if (reviewState === "REVIEWED") {
    return {
      label: "Maintainer Reviewed",
      className: "border-[#4f8ef7]/35 bg-[#4f8ef7]/10 text-[#8cb8ff]",
    };
  }
  return {
    label: "Awaiting Review",
    className: "border-border bg-bg text-ink-muted",
  };
}

export function PrVerifierPanel({
  initialPullRequests,
  githubUsername: initialGithubUsername,
  defaultIssueUrl,
  canEdit = true,
  title = "Live GitHub PR Tracker & Verification",
}: PrVerifierPanelProps) {
  const router = useRouter();
  const [linkedGithub, setLinkedGithub] = React.useState<string | null>(
    initialGithubUsername
  );
  const [githubInput, setGithubInput] = React.useState("");
  const [linkingGithub, setLinkingGithub] = React.useState(false);

  const [prUrl, setPrUrl] = React.useState("");
  const [issueUrl, setIssueUrl] = React.useState(defaultIssueUrl ?? "");
  const [localPrs, setLocalPrs] = React.useState<
    Record<string, TrackedPullRequestDoc>
  >({});
  const [submitting, setSubmitting] = React.useState(false);
  const [syncing, setSyncing] = React.useState(false);
  const [recheckingId, setRecheckingId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const lastFocusSyncRef = React.useRef<number>(0);
  const effectiveGithub = initialGithubUsername ?? linkedGithub;

  // Automatically refresh PR states when returning focus to this tab
  React.useEffect(() => {
    if (!canEdit || !effectiveGithub) return;

    function handleFocus() {
      const now = Date.now();
      if (now - lastFocusSyncRef.current < 45_000) return;
      lastFocusSyncRef.current = now;

      void fetch("/api/prs/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "sync", auto: true }),
      })
        .then((res) => res.json())
        .then((json: { syncedCount?: number; skippedByCooldown?: boolean }) => {
          if (!json.skippedByCooldown && (json.syncedCount ?? 0) > 0) {
            router.refresh();
          }
        })
        .catch(() => {});
    }

    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [canEdit, effectiveGithub, router]);

  const pullRequests = React.useMemo(() => {
    const mergedMap = new Map<string, TrackedPullRequestDoc>();
    for (const pr of initialPullRequests) {
      mergedMap.set(pr.id, pr);
    }
    for (const pr of Object.values(localPrs)) {
      mergedMap.set(pr.id, pr);
    }
    return Array.from(mergedMap.values()).sort((a, b) =>
      b.lastVerifiedAt.localeCompare(a.lastVerifiedAt)
    );
  }, [initialPullRequests, localPrs]);

  async function verifySingleUrl(targetPrUrl: string, targetIssueUrl?: string) {
    setFeedback(null);
    const res = await fetch("/api/prs/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "verify_url",
        prUrl: targetPrUrl.trim(),
        issueUrl: targetIssueUrl?.trim() || undefined,
      }),
    });
    const json = (await res.json()) as {
      pullRequest?: TrackedPullRequestDoc;
      xpAwarded?: number;
      coinsAwarded?: number;
      note?: string;
      error?: string;
    };
    if (!res.ok || !json.pullRequest) {
      setFeedback({
        tone: "error",
        text: json.error ?? "Pull request verification failed.",
      });
      return false;
    }

    setLocalPrs((prev) => ({
      ...prev,
      [json.pullRequest!.id]: json.pullRequest!,
    }));

    const rewardSummary =
      (json.xpAwarded ?? 0) > 0 || (json.coinsAwarded ?? 0) > 0
        ? ` (+${json.xpAwarded ?? 0} XP, +${json.coinsAwarded ?? 0} Coins)`
        : "";

    setFeedback({
      tone: "success",
      text: `${json.note ?? "PR verified."}${rewardSummary}`,
    });
    router.refresh();
    return true;
  }

  async function handleLinkGithub(e: React.FormEvent) {
    e.preventDefault();
    if (!githubInput.trim()) return;
    setFeedback(null);
    setLinkingGithub(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ githubUsername: githubInput.trim() }),
      });
      const json = (await res.json()) as {
        profile?: { githubUsername?: string | null };
        error?: string;
      };
      if (!res.ok || !json.profile?.githubUsername) {
        setFeedback({
          tone: "error",
          text: json.error ?? "Could not link GitHub username.",
        });
        return;
      }

      const savedHandle = json.profile.githubUsername;
      setLinkedGithub(savedHandle);
      setGithubInput("");

      // Immediately sync live GitHub PRs once linked
      const syncRes = await fetch("/api/prs/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "sync" }),
      });
      const syncJson = (await syncRes.json().catch(() => ({}))) as {
        syncedCount?: number;
        totalXpAwarded?: number;
        totalCoinsAwarded?: number;
      };
      setFeedback({
        tone: "success",
        text: `Connected @${savedHandle} and synced ${syncJson.syncedCount ?? 0} GitHub PR(s).`,
      });
      router.refresh();
    } catch {
      setFeedback({
        tone: "error",
        text: "Network error while linking GitHub handle.",
      });
    } finally {
      setLinkingGithub(false);
    }
  }

  async function handleVerifySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!prUrl.trim()) return;
    setSubmitting(true);
    try {
      const ok = await verifySingleUrl(prUrl, issueUrl);
      if (ok) {
        setPrUrl("");
      }
    } catch {
      setFeedback({
        tone: "error",
        text: "Network error while verifying pull request.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSyncAll() {
    setFeedback(null);
    setSyncing(true);
    try {
      const res = await fetch("/api/prs/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "sync" }),
      });
      const json = (await res.json()) as {
        syncedCount?: number;
        totalXpAwarded?: number;
        totalCoinsAwarded?: number;
        error?: string;
      };
      if (!res.ok) {
        setFeedback({
          tone: "error",
          text: json.error ?? "Could not sync GitHub PRs.",
        });
        return;
      }

      const rewards =
        (json.totalXpAwarded ?? 0) > 0 || (json.totalCoinsAwarded ?? 0) > 0
          ? ` Awarded +${json.totalXpAwarded ?? 0} XP and +${json.totalCoinsAwarded ?? 0} Coins.`
          : "";
      setFeedback({
        tone: "success",
        text: `Synced ${json.syncedCount ?? 0} pull requests for @${effectiveGithub}.${rewards}`,
      });
      router.refresh();
    } catch {
      setFeedback({
        tone: "error",
        text: "Network error while syncing pull requests.",
      });
    } finally {
      setSyncing(false);
    }
  }

  async function handleRecheck(pr: TrackedPullRequestDoc) {
    setRecheckingId(pr.id);
    try {
      await verifySingleUrl(pr.prUrl, pr.issueUrl ?? undefined);
    } catch {
      setFeedback({
        tone: "error",
        text: "Network error while re-checking pull request.",
      });
    } finally {
      setRecheckingId(null);
    }
  }

  return (
    <section className="bento-card p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-ink">
            {title}
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Automatically tracks PR opens, maintainer approvals, and merges from
            GitHub.
          </p>
        </div>

        {canEdit && effectiveGithub && (
          <button
            type="button"
            onClick={handleSyncAll}
            disabled={syncing}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-accent-emerald/45 bg-accent-emerald/12 px-3 py-1.5 font-mono text-[11px] font-semibold text-accent-emerald hover:bg-accent-emerald/20 disabled:opacity-60"
          >
            {syncing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            Sync @{effectiveGithub} PRs
          </button>
        )}
      </div>

      {canEdit && !effectiveGithub && (
        <form
          onSubmit={handleLinkGithub}
          className="rounded-xl border border-accent-warm/40 bg-accent-warm/10 p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-ink-secondary">
              Connect your GitHub username so DevWeave automatically tracks your
              PRs, maintainer reviews, and merges.
            </p>
            <Link
              href="/settings"
              className="font-mono text-[11px] text-accent-warm hover:underline"
            >
              Or edit in Settings →
            </Link>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              required
              value={githubInput}
              onChange={(e) => setGithubInput(e.target.value)}
              placeholder="Enter GitHub username (e.g. RizzWan-Codes)"
              className="min-w-0 flex-1 rounded-xl border border-border-strong bg-bg px-3.5 py-2 font-mono text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
            <button
              type="submit"
              disabled={linkingGithub}
              className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-accent-warm px-4 py-2 font-mono text-xs font-semibold text-[#06110e] disabled:opacity-60"
            >
              {linkingGithub && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Connect &amp; Sync PRs
            </button>
          </div>
        </form>
      )}

      {canEdit && effectiveGithub && (
        <form onSubmit={handleVerifySubmit} className="space-y-2.5">
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="url"
              required
              value={prUrl}
              onChange={(e) => setPrUrl(e.target.value)}
              placeholder="Paste PR URL (https://github.com/owner/repo/pull/123) for instant verification"
              className="min-w-0 flex-1 rounded-xl border border-border-strong bg-bg px-3.5 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-[#06110e] disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" />
              )}
              Verify PR
            </button>
          </div>
          {!defaultIssueUrl && (
            <input
              type="url"
              value={issueUrl}
              onChange={(e) => setIssueUrl(e.target.value)}
              placeholder="Optional linked GitHub issue URL (https://github.com/owner/repo/issues/45)"
              className="w-full rounded-xl border border-border bg-bg px-3.5 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
          )}
        </form>
      )}

      {feedback && (
        <div
          className={`rounded-xl border px-3.5 py-2.5 text-xs ${
            feedback.tone === "success"
              ? "border-accent-emerald/45 bg-accent-emerald/10 text-accent-emerald"
              : "border-accent-rose/45 bg-accent-rose/10 text-ink"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {pullRequests.length === 0 ? (
        <div className="rounded-xl border border-border bg-surface-subtle p-4 text-xs text-ink-muted">
          {effectiveGithub
            ? `No public PRs found yet for @${effectiveGithub}. Open a PR on GitHub or paste a PR URL above to verify it immediately.`
            : "Connect your GitHub username above to start live PR tracking."}
        </div>
      ) : (
        <div className="space-y-2.5">
          {pullRequests.map((pr) => {
            const badge = getStatusBadge(pr.status);
            const StatusIcon = badge.icon;
            const reviewBadge = getReviewBadge(pr.status, pr.reviewState);
            return (
              <div
                key={pr.id}
                className="rounded-xl border border-border bg-surface-subtle p-3.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${badge.className}`}
                    >
                      <StatusIcon className="h-3 w-3" />
                      {badge.label}
                    </span>
                    {reviewBadge && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${reviewBadge.className}`}
                      >
                        <ShieldCheck className="h-3 w-3" />
                        {reviewBadge.label}
                      </span>
                    )}
                    <span className="truncate font-mono text-[11px] text-ink-muted">
                      {pr.repoFullName} #{pr.prNumber}
                      {pr.mergedBy ? ` · merged by @${pr.mergedBy}` : ""}
                    </span>
                  </div>
                  <a
                    href={pr.prUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="block truncate text-xs font-semibold text-ink hover:text-accent"
                  >
                    {pr.prTitle}
                  </a>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {canEdit && pr.status === "OPEN" && effectiveGithub && (
                    <button
                      type="button"
                      onClick={() => handleRecheck(pr)}
                      disabled={recheckingId === pr.id}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-border-strong bg-bg px-2.5 py-1 font-mono text-[10px] font-semibold text-ink-secondary hover:text-ink disabled:opacity-60"
                    >
                      {recheckingId === pr.id ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <RefreshCw className="h-3 w-3" />
                      )}
                      Refresh
                    </button>
                  )}
                  <a
                    href={pr.prUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-border bg-bg px-2.5 py-1 font-mono text-[10px] text-ink-muted hover:text-ink"
                  >
                    PR
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
