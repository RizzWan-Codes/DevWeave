"use client";

import * as React from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  Copy,
  FileCode2,
  GitPullRequest,
  Loader2,
  MessageSquare,
  Sparkles,
  Users,
} from "lucide-react";
import type { IssueDetailData } from "@/lib/github/discovery";

interface IssueWorkspaceClientProps {
  issue: IssueDetailData;
  isAuthenticated: boolean;
}

const WORKFLOW_STEPS = [
  "Fork the repository to your GitHub account",
  "Clone your fork locally and inspect README / CONTRIBUTING",
  "Create a focused feature/fix branch",
  "Investigate the relevant files and reproduce the issue",
  "Implement changes and add/update tests",
  "Run local tests and linters",
  "Commit with a clear message, push, and open your PR on GitHub",
];

export function IssueWorkspaceClient({
  issue,
  isAuthenticated,
}: IssueWorkspaceClientProps) {
  const [checkedSteps, setCheckedSteps] = React.useState<number[]>([]);
  const [assistantTab, setAssistantTab] = React.useState<"draft" | "review">(
    "draft"
  );
  const [summaryOfChanges, setSummaryOfChanges] = React.useState("");
  const [testsRun, setTestsRun] = React.useState("");
  const [reviewerComment, setReviewerComment] = React.useState("");
  const [assistantLoading, setAssistantLoading] = React.useState(false);
  const [assistantError, setAssistantError] = React.useState<string | null>(null);
  const [draftResult, setDraftResult] = React.useState<{
    prTitle: string;
    prBody: string;
    advisoryNote: string;
  } | null>(null);
  const [reviewResult, setReviewResult] = React.useState<{
    summary: string;
    actionItems: string[];
    suggestedReply: string;
    advisoryNote: string;
  } | null>(null);
  const [copied, setCopied] = React.useState(false);

  function toggleStep(idx: number) {
    setCheckedSteps((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  }

  async function handleAssistantSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isAuthenticated) {
      setAssistantError("Log in to use the advisory PR assistant.");
      return;
    }

    setAssistantLoading(true);
    setAssistantError(null);

    try {
      const payload =
        assistantTab === "draft"
          ? {
              mode: "draft",
              repoFullName: issue.repoFullName,
              issueNumber: issue.number,
              issueTitle: issue.title,
              summaryOfChanges,
              testsRun,
            }
          : {
              mode: "review_feedback",
              repoFullName: issue.repoFullName,
              issueNumber: issue.number,
              reviewerComment,
            };

      const res = await fetch("/api/github/pr-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setAssistantError(data.error ?? "Assistant request failed.");
        return;
      }

      if (assistantTab === "draft") {
        setDraftResult(data);
      } else {
        setReviewResult(data);
      }
    } finally {
      setAssistantLoading(false);
    }
  }

  function handleCopyDraft() {
    if (!draftResult) return;
    void navigator.clipboard.writeText(
      `${draftResult.prTitle}\n\n${draftResult.prBody}`
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="space-y-6">
      {/* Header Bento Card */}
      <section className="bento-card p-6 sm:p-8 space-y-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <span className="font-mono font-semibold text-[#8cb8ff]">
                {issue.repoFullName} #{issue.number}
              </span>
              <span
                className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                  issue.state === "open"
                    ? "border-accent-emerald/40 bg-accent-emerald/15 text-accent-emerald"
                    : "border-border-strong bg-surface-elevated text-ink-muted"
                }`}
              >
                {issue.state}
              </span>
              {issue.repoContext?.language && (
                <span className="rounded-md border border-accent/40 bg-accent/10 px-2 py-0.5 font-mono text-[10px] text-accent">
                  {issue.repoContext.language}
                </span>
              )}
              {issue.associatedCommunity && (
                <Link
                  href={`/communities/${issue.associatedCommunity.slug}`}
                  className="inline-flex items-center gap-1 rounded-md border border-border-strong bg-surface-subtle px-2.5 py-0.5 font-mono text-[10px] text-ink-secondary hover:border-accent hover:text-ink"
                >
                  <Users className="h-3 w-3 text-[#4f8ef7]" />
                  {issue.associatedCommunity.name}
                </Link>
              )}
            </div>

            <h1 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              {issue.title}
            </h1>

            <p className="font-mono text-xs text-ink-muted">
              Opened by @{issue.authorLogin} · Assignees:{" "}
              {issue.assignees.length > 0
                ? issue.assignees.map((a) => `@${a}`).join(", ")
                : "None"}
            </p>
          </div>

          <a
            href={issue.htmlUrl}
            target="_blank"
            rel="noreferrer"
            className="brutal-btn inline-flex shrink-0 items-center gap-2 bg-accent px-4 py-2.5 text-xs font-semibold text-accent-ink"
          >
            View on GitHub
            <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>

        {issue.labels.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {issue.labels.map((lbl) => (
              <span
                key={lbl.name}
                className="rounded-md border border-border-strong bg-bg px-2.5 py-1 font-mono text-[11px] text-ink-secondary"
              >
                {lbl.name}
              </span>
            ))}
          </div>
        )}

        {/* Uncertainty & Status Notice */}
        <div className="flex items-start gap-3 rounded-xl border border-accent-warm/40 bg-accent-warm/10 p-4 text-xs text-ink-secondary">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-accent-warm" />
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-accent-warm">
              Claim Status &amp; GitHub Signal
            </p>
            <p className="mt-1">{issue.uncertaintyNote}</p>
          </div>
        </div>
      </section>

      {/* Main 2-Column Workspace */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left 8 Cols: Description, Linked PRs, Comments, Phase 4/5 Previews */}
        <div className="lg:col-span-8 space-y-6">
          <section className="bento-card p-6">
            <h2 className="font-display text-lg font-semibold text-ink">
              Issue Description
            </h2>
            <div className="prose prose-invert prose-sm mt-4 max-w-none text-ink-secondary break-words">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {issue.body}
              </ReactMarkdown>
            </div>
          </section>

          {/* Linked Pull Requests */}
          <section className="bento-card p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GitPullRequest className="h-4 w-4 text-accent-emerald" />
                <h2 className="font-display text-lg font-semibold text-ink">
                  Linked Pull Requests ({issue.linkedPullRequests.length})
                </h2>
              </div>
            </div>

            {issue.linkedPullRequests.length === 0 ? (
              <p className="mt-3 text-xs text-ink-muted">
                No linked or cross-referenced pull requests detected via GitHub
                timeline. Check comments below for informal claims before
                starting.
              </p>
            ) : (
              <div className="mt-4 space-y-2.5">
                {issue.linkedPullRequests.map((pr) => (
                  <a
                    key={pr.url}
                    href={pr.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-subtle p-3.5 transition-colors hover:border-accent-emerald"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">
                        #{pr.number} · {pr.title}
                      </p>
                      <p className="font-mono text-[11px] text-ink-muted">
                        {pr.authorLogin ? `@${pr.authorLogin}` : "Contributor"} ·{" "}
                        {pr.merged ? "MERGED" : pr.state}
                      </p>
                    </div>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-accent-emerald" />
                  </a>
                ))}
              </div>
            )}
          </section>

          {/* Comments */}
          <section className="bento-card p-6">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-accent-warm" />
              <h2 className="font-display text-lg font-semibold text-ink">
                GitHub Comments ({issue.comments.length})
              </h2>
            </div>

            {issue.comments.length === 0 ? (
              <p className="mt-3 text-xs text-ink-muted">
                No comments on this issue yet.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {issue.comments.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl border border-border bg-surface-subtle p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-ink">
                          @{c.authorLogin}
                        </span>
                        {c.authorAssociation !== "NONE" && (
                          <span className="rounded bg-surface-elevated px-2 py-0.5 font-mono text-[10px] text-accent">
                            {c.authorAssociation}
                          </span>
                        )}
                      </div>
                      <a
                        href={c.htmlUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-mono text-[10px] text-ink-muted hover:text-ink"
                      >
                        View comment →
                      </a>
                    </div>
                    <div className="prose prose-invert prose-sm mt-2 max-w-none text-xs text-ink-secondary break-words">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {c.body}
                      </ReactMarkdown>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Phase 4 & 5 Ready Modules */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="bento-card bento-tone-lime p-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-accent">
                  Phase 4 · Backboard.io + Boot.dev
                </span>
                <Sparkles className="h-4 w-4 text-accent" />
              </div>
              <p className="mt-2 font-display text-base font-semibold text-ink">
                AI Difficulty, Skill Match &amp; Hint #1
              </p>
              <p className="mt-1 text-xs text-ink-secondary">
                Next phase connects repository-grounded 0–10 difficulty scoring,
                free first hint, and Boot.dev gap resources right here.
              </p>
            </div>

            <div className="bento-card bento-tone-cobalt p-5">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8cb8ff]">
                Phase 5 · Peer Support
              </span>
              <p className="mt-2 font-display text-base font-semibold text-ink">
                Issue-Specific Help Thread
              </p>
              <p className="mt-1 text-xs text-ink-secondary">
                Ask peers for help on this exact issue and track verified PR
                progress once Phase 5 is wired.
              </p>
            </div>
          </div>
        </div>

        {/* Right 4 Cols: Contribution Checklist, Repo Context, Advisory PR Assistant */}
        <div className="lg:col-span-4 space-y-6">
          {/* Interactive Contribution Checklist */}
          <section className="bento-card p-6 space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold text-ink">
                Contribution Workflow
              </h2>
              <p className="mt-1 text-xs text-ink-muted">
                Track your local progress before opening a pull request on
                GitHub.
              </p>
            </div>

            <div className="space-y-2">
              {WORKFLOW_STEPS.map((stepText, idx) => {
                const checked = checkedSteps.includes(idx);
                return (
                  <label
                    key={idx}
                    className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-xs transition-colors ${
                      checked
                        ? "border-accent-emerald/40 bg-accent-emerald/10 text-ink"
                        : "border-border bg-surface-subtle text-ink-secondary hover:border-border-strong"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleStep(idx)}
                      className="mt-0.5 h-3.5 w-3.5 accent-[#39b98a]"
                    />
                    <span className={checked ? "line-through opacity-80" : ""}>
                      {stepText}
                    </span>
                  </label>
                );
              })}
            </div>
          </section>

          {/* Cached Repository Context */}
          {issue.repoContext && (
            <section className="bento-card p-6 space-y-4">
              <div className="flex items-center gap-2">
                <FileCode2 className="h-4 w-4 text-[#4f8ef7]" />
                <h2 className="font-display text-base font-semibold text-ink">
                  Repository Context
                </h2>
              </div>

              {issue.repoContext.treePaths.length > 0 && (
                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                    Top Repository Paths
                  </p>
                  <div className="mt-2 max-h-44 overflow-y-auto rounded-xl border border-border bg-bg p-3 font-mono text-[11px] text-ink-secondary space-y-1">
                    {issue.repoContext.treePaths.slice(0, 24).map((path) => (
                      <div key={path} className="truncate">
                        {path}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {issue.repoContext.contributingExcerpt && (
                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-accent-emerald">
                    CONTRIBUTING.md Excerpt
                  </p>
                  <div className="prose prose-invert prose-sm mt-2 max-h-48 overflow-y-auto rounded-xl border border-border bg-bg p-3 text-[11px] text-ink-secondary">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {issue.repoContext.contributingExcerpt}
                    </ReactMarkdown>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Advisory PR Assistant */}
          <section className="bento-card p-6 space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold text-ink">
                Advisory PR Assistant
              </h2>
              <p className="mt-1 text-[11px] text-ink-muted">
                Helps structure your PR description or unpack reviewer feedback.
                Does not perform GitHub actions.
              </p>
            </div>

            <div className="grid grid-cols-2 rounded-xl border border-border-strong bg-surface-subtle p-1">
              <button
                type="button"
                onClick={() => setAssistantTab("draft")}
                className={`cursor-pointer rounded-lg py-1.5 font-mono text-[11px] font-semibold ${
                  assistantTab === "draft"
                    ? "bg-surface-elevated text-ink"
                    : "text-ink-muted"
                }`}
              >
                Draft PR
              </button>
              <button
                type="button"
                onClick={() => setAssistantTab("review")}
                className={`cursor-pointer rounded-lg py-1.5 font-mono text-[11px] font-semibold ${
                  assistantTab === "review"
                    ? "bg-surface-elevated text-ink"
                    : "text-ink-muted"
                }`}
              >
                Review Help
              </button>
            </div>

            {assistantError && (
              <div className="rounded-xl border border-accent-rose/40 bg-accent-rose/10 px-3 py-2 text-xs text-ink">
                {assistantError}
              </div>
            )}

            <form onSubmit={handleAssistantSubmit} className="space-y-3">
              {assistantTab === "draft" ? (
                <>
                  <textarea
                    rows={3}
                    required
                    value={summaryOfChanges}
                    onChange={(e) => setSummaryOfChanges(e.target.value)}
                    placeholder="Briefly summarize the code or docs changes you made..."
                    className="w-full rounded-xl border border-border-strong bg-bg px-3 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
                  />
                  <input
                    type="text"
                    value={testsRun}
                    onChange={(e) => setTestsRun(e.target.value)}
                    placeholder="Tests run (e.g. pytest tests/test_parser.py)"
                    className="w-full rounded-xl border border-border-strong bg-bg px-3 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
                  />
                </>
              ) : (
                <textarea
                  rows={4}
                  required
                  value={reviewerComment}
                  onChange={(e) => setReviewerComment(e.target.value)}
                  placeholder="Paste maintainer or reviewer feedback here..."
                  className="w-full rounded-xl border border-border-strong bg-bg px-3 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
                />
              )}

              <button
                type="submit"
                disabled={assistantLoading}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-border-strong bg-surface-elevated py-2 text-xs font-semibold text-ink hover:border-accent hover:text-accent disabled:opacity-60"
              >
                {assistantLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {assistantTab === "draft"
                  ? "Generate PR Draft"
                  : "Break Down Feedback"}
              </button>
            </form>

            {assistantTab === "draft" && draftResult && (
              <div className="space-y-2 rounded-xl border border-border-strong bg-bg p-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-accent">
                    {draftResult.prTitle}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyDraft}
                    className="inline-flex cursor-pointer items-center gap-1 rounded border border-border px-2 py-1 font-mono text-[10px] text-ink-secondary hover:text-ink"
                  >
                    {copied ? (
                      <Check className="h-3 w-3 text-accent-emerald" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>
                <pre className="whitespace-pre-wrap font-mono text-[11px] text-ink-secondary">
                  {draftResult.prBody}
                </pre>
                <p className="text-[10px] text-ink-muted">
                  {draftResult.advisoryNote}
                </p>
              </div>
            )}

            {assistantTab === "review" && reviewResult && (
              <div className="space-y-2 rounded-xl border border-border-strong bg-bg p-3.5 text-xs">
                <p className="font-semibold text-ink">{reviewResult.summary}</p>
                <ul className="list-disc pl-4 space-y-1 text-ink-secondary">
                  {reviewResult.actionItems.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
                <p className="pt-1 font-mono text-[10px] text-accent-emerald">
                  Suggested reply: &ldquo;{reviewResult.suggestedReply}&rdquo;
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
