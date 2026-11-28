"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  CheckCircle2,
  Loader2,
  MessageSquareText,
  Plus,
  Search,
  Shield,
} from "lucide-react";
import { HELP_TYPES, type HelpPostView } from "@/lib/help-types";

interface HelpForumClientProps {
  initialPosts: HelpPostView[];
  isAuthenticated: boolean;
  defaultRepoFullName?: string;
  defaultIssueNumber?: number;
  defaultIssueTitle?: string;
  defaultIssueUrl?: string;
  defaultHelpType?: string;
  defaultQuery?: string;
  defaultOpenComposer?: boolean;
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

export function HelpForumClient({
  initialPosts,
  isAuthenticated,
  defaultRepoFullName = "",
  defaultIssueNumber,
  defaultIssueTitle = "",
  defaultIssueUrl = "",
  defaultHelpType = "",
  defaultQuery = "",
  defaultOpenComposer = false,
}: HelpForumClientProps) {
  const router = useRouter();
  const [posts, setPosts] = React.useState<HelpPostView[]>(initialPosts);
  const [query, setQuery] = React.useState(defaultQuery);
  const [selectedType, setSelectedType] = React.useState(defaultHelpType);
  const [showComposer, setShowComposer] = React.useState(defaultOpenComposer);

  const [repoFullName, setRepoFullName] = React.useState(defaultRepoFullName);
  const [issueNumber, setIssueNumber] = React.useState(
    defaultIssueNumber ? String(defaultIssueNumber) : ""
  );
  const [issueTitle, setIssueTitle] = React.useState(defaultIssueTitle);
  const [issueUrl, setIssueUrl] = React.useState(defaultIssueUrl);
  const [helpType, setHelpType] = React.useState<string>(HELP_TYPES[0]);
  const [title, setTitle] = React.useState("");
  const [problemDescription, setProblemDescription] = React.useState("");
  const [alreadyTried, setAlreadyTried] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const filteredPosts = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((post) => {
      if (selectedType && post.helpType !== selectedType) {
        return false;
      }
      if (!q) return true;
      return `${post.repoFullName} #${post.issueNumber} ${post.title} ${post.issueTitle} ${post.problemDescription} ${post.helpType}`
        .toLowerCase()
        .includes(q);
    });
  }, [posts, query, selectedType]);

  async function handleCreatePost(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const parsedNum = Number.parseInt(issueNumber.trim(), 10);
    if (!Number.isFinite(parsedNum) || parsedNum <= 0) {
      setError("Enter a valid positive GitHub issue number.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/help", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          repoFullName: repoFullName.trim(),
          issueNumber: parsedNum,
          issueTitle: issueTitle.trim() || undefined,
          issueUrl: issueUrl.trim() || undefined,
          helpType,
          title: title.trim(),
          problemDescription: problemDescription.trim(),
          alreadyTried: alreadyTried.trim(),
        }),
      });
      const json = (await res.json()) as { post?: HelpPostView; error?: string };
      if (!res.ok || !json.post) {
        setError(json.error ?? "Could not publish help request.");
        return;
      }

      setPosts((prev) => [json.post!, ...prev]);
      setTitle("");
      setProblemDescription("");
      setAlreadyTried("");
      setShowComposer(false);
      router.push(`/help/${json.post.id}`);
      router.refresh();
    } catch {
      setError("Network error while creating help thread.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Scope Boundary Banner */}
      <div className="bento-card bento-tone-cobalt p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8cb8ff]">
            Structured Issue Troubleshooting
          </span>
          <h2 className="font-display text-lg font-semibold text-ink">
            Issue-Specific Help Forum
          </h2>
          <p className="text-xs text-ink-secondary max-w-2xl">
            Every thread here is tied to a specific repository and GitHub issue,
            including what you already tried. General language discussions live
            in{" "}
            <Link href="/communities" className="text-[#8cb8ff] hover:underline">
              Communities
            </Link>
            .
          </p>
        </div>

        <div className="shrink-0">
          {isAuthenticated ? (
            <button
              type="button"
              onClick={() => setShowComposer((v) => !v)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-semibold text-[#06110e] transition-opacity hover:opacity-90"
            >
              <Plus className="h-4 w-4" />
              {showComposer ? "Close Request Form" : "Ask Peers for Help"}
            </button>
          ) : (
            <Link
              href="/login?next=/help"
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-semibold text-[#06110e]"
            >
              Sign In to Ask Help
            </Link>
          )}
        </div>
      </div>

      {/* Composer */}
      {showComposer && isAuthenticated && (
        <form
          onSubmit={handleCreatePost}
          className="bento-card p-6 space-y-4 border-accent/40"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold text-ink">
                New Issue Troubleshooting Thread
              </h3>
              <p className="text-xs text-ink-muted">
                Share the exact blocker and your prior debugging attempts so
                peers can give targeted help.
              </p>
            </div>
            <span className="rounded-lg border border-border bg-surface-subtle px-2.5 py-1 font-mono text-[10px] text-ink-muted">
              Respects privacy mode
            </span>
          </div>

          {error && (
            <div className="rounded-xl border border-accent-rose/40 bg-accent-rose/10 px-4 py-2.5 text-xs text-ink">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Repository (owner/repo)
              </label>
              <input
                type="text"
                required
                value={repoFullName}
                onChange={(e) => setRepoFullName(e.target.value)}
                placeholder="e.g. pallets/flask"
                className="mt-1.5 w-full rounded-xl border border-border-strong bg-bg px-3.5 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Issue Number
              </label>
              <input
                type="number"
                min={1}
                required
                value={issueNumber}
                onChange={(e) => setIssueNumber(e.target.value)}
                placeholder="e.g. 5421"
                className="mt-1.5 w-full rounded-xl border border-border-strong bg-bg px-3.5 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Help Category
              </label>
              <select
                value={helpType}
                onChange={(e) => setHelpType(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border-strong bg-bg px-3.5 py-2 text-xs text-ink focus:border-accent focus:outline-none"
              >
                {HELP_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                GitHub Issue Title (optional)
              </label>
              <input
                type="text"
                value={issueTitle}
                onChange={(e) => setIssueTitle(e.target.value)}
                placeholder="Original issue title for quick context"
                className="mt-1.5 w-full rounded-xl border border-border-strong bg-bg px-3.5 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                GitHub Issue URL (optional)
              </label>
              <input
                type="url"
                value={issueUrl}
                onChange={(e) => setIssueUrl(e.target.value)}
                placeholder="https://github.com/owner/repo/issues/123"
                className="mt-1.5 w-full rounded-xl border border-border-strong bg-bg px-3.5 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Thread Title
            </label>
            <input
              type="text"
              required
              minLength={6}
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Summarize where you are stuck (e.g. Pytest fixture fails in async test suite)"
              className="mt-1.5 w-full rounded-xl border border-border-strong bg-bg px-3.5 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div>
              <label className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                What is blocking you?
              </label>
              <textarea
                rows={4}
                required
                minLength={20}
                maxLength={4000}
                value={problemDescription}
                onChange={(e) => setProblemDescription(e.target.value)}
                placeholder="Describe the error, failing file/symbol, or environment behavior..."
                className="mt-1.5 w-full rounded-xl border border-border-strong bg-bg px-3.5 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                What have you already tried?
              </label>
              <textarea
                rows={4}
                required
                minLength={10}
                maxLength={2500}
                value={alreadyTried}
                onChange={(e) => setAlreadyTried(e.target.value)}
                placeholder="Commands run, docs read, hypotheses tested..."
                className="mt-1.5 w-full rounded-xl border border-border-strong bg-bg px-3.5 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowComposer(false)}
              className="cursor-pointer rounded-xl border border-border-strong px-4 py-2 text-xs font-medium text-ink-secondary hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-accent px-5 py-2 text-xs font-semibold text-[#06110e] disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Publish Help Request (+XP on helpful replies)
            </button>
          </div>
        </form>
      )}

      {/* Search & Category Filter */}
      <div className="bento-card p-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 min-w-0">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by repo (owner/repo), issue #, or keyword..."
            className="w-full rounded-xl border border-border-strong bg-bg py-2 pl-10 pr-3.5 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedType("")}
            className={`cursor-pointer rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors ${
              selectedType === ""
                ? "border-accent bg-accent/15 text-accent"
                : "border-border bg-surface-subtle text-ink-secondary hover:text-ink"
            }`}
          >
            All Types
          </button>
          {HELP_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setSelectedType(type)}
              className={`cursor-pointer rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors ${
                selectedType === type
                  ? "border-[#4f8ef7] bg-[#4f8ef7]/15 text-[#8cb8ff]"
                  : "border-border bg-surface-subtle text-ink-secondary hover:text-ink"
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Help Threads List */}
      {filteredPosts.length === 0 ? (
        <div className="bento-card p-10 text-center space-y-2">
          <MessageSquareText className="mx-auto h-7 w-7 text-ink-muted" />
          <p className="font-display text-base font-semibold text-ink">
            No matching issue help threads yet
          </p>
          <p className="text-xs text-ink-secondary max-w-md mx-auto">
            {defaultRepoFullName
              ? `Be the first contributor to ask a peer question about ${defaultRepoFullName}.`
              : "Start a structured thread from any Issue Workspace or click Ask Peers for Help above."}
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredPosts.map((post) => (
            <article
              key={post.id}
              className="bento-card p-5 transition-colors hover:border-border-strong overflow-hidden"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="max-w-full truncate rounded-md border border-[#4f8ef7]/35 bg-[#4f8ef7]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#8cb8ff]">
                      {post.repoFullName} #{post.issueNumber}
                    </span>
                    <span className="rounded-md border border-border-strong bg-surface-subtle px-2 py-0.5 font-mono text-[10px] text-ink-secondary">
                      {post.helpType}
                    </span>
                    {post.hasHelpfulAnswer && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-accent-emerald/40 bg-accent-emerald/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-accent-emerald">
                        <CheckCircle2 className="h-3 w-3" />
                        Helpful Answer
                      </span>
                    )}
                  </div>

                  <Link
                    href={`/help/${post.id}`}
                    className="block font-display text-base font-semibold text-ink hover:text-accent line-clamp-2 break-words"
                  >
                    {post.title}
                  </Link>

                  <p className="text-xs text-ink-secondary line-clamp-2 break-words">
                    {post.problemDescription}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
                  <Link
                    href={`/help/${post.id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border-strong bg-surface-subtle px-3 py-1.5 font-mono text-[11px] font-semibold text-ink hover:border-accent hover:text-accent"
                  >
                    {post.commentCount}{" "}
                    {post.commentCount === 1 ? "Reply" : "Replies"}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-[11px] text-ink-muted">
                <div className="flex items-center gap-2 min-w-0">
                  {post.author.isAnonymous && (
                    <Shield className="h-3.5 w-3.5 shrink-0 text-accent-emerald" />
                  )}
                  {post.author.profileHref ? (
                    <Link
                      href={post.author.profileHref}
                      className="truncate font-medium text-ink-secondary hover:text-accent"
                    >
                      {post.author.displayName}
                    </Link>
                  ) : (
                    <span className="truncate font-medium text-ink-secondary">
                      {post.author.displayName}
                    </span>
                  )}
                  <span className="font-mono text-[10px] text-accent-emerald">
                    {post.author.level}
                  </span>
                  {formatUtcDate(post.createdAt) && (
                    <span>· {formatUtcDate(post.createdAt)}</span>
                  )}
                </div>

                <Link
                  href={`/issues/${post.repoFullName}/${post.issueNumber}`}
                  className="font-mono text-[10px] text-accent-warm hover:underline"
                >
                  Open Issue Workspace →
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
