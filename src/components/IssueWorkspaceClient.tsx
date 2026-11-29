"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  Check,
  Coins,
  Copy,
  FileCode2,
  GitPullRequest,
  Lightbulb,
  Loader2,
  Lock,
  MessageSquare,
  Sparkles,
  Terminal,
  Users,
} from "lucide-react";
import type { IssueDetailData } from "@/lib/github/discovery";
import type {
  IssueAssessmentResult,
  SkillMatchBreakdown,
} from "@/lib/ai/intelligence";
import type { UnlockedHintItem } from "@/lib/ai/hints";
import type { BootDevRecommendation } from "@/lib/learning/bootdev";
import type { DailyChallengeRecommendation } from "@/lib/learning/codecrafters";
import type { HelpPostView } from "@/lib/help-types";
import type { TrackedPullRequestDoc } from "@/lib/github/verify-pr";
import { PrVerifierPanel } from "@/components/PrVerifierPanel";
import { calculatePrRewards, REWARD_RULES } from "@/lib/gamification";

interface IssueWorkspaceClientProps {
  issue: IssueDetailData;
  isAuthenticated: boolean;
  initialAssessment: IssueAssessmentResult;
  initialSkillMatch: SkillMatchBreakdown;
  initialBootdev: BootDevRecommendation[];
  initialCodeCrafters?: DailyChallengeRecommendation[];
  communityRationale: string | null;
  initialHints: UnlockedHintItem[];
  initialCoins: number | null;
  initialHelpPosts?: HelpPostView[];
  initialTrackedPrs?: TrackedPullRequestDoc[];
  githubUsername?: string | null;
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

function formatProviderLabel(provider: IssueAssessmentResult["provider"]): string {
  if (provider === "backboard") return "Backboard.io AI";
  if (provider === "openai") return "OpenAI Fallback";
  return "Grounded Analyzer";
}

export function IssueWorkspaceClient({
  issue,
  isAuthenticated,
  initialAssessment,
  initialSkillMatch,
  initialBootdev,
  initialCodeCrafters = [],
  communityRationale,
  initialHints,
  initialCoins,
  initialHelpPosts = [],
  initialTrackedPrs = [],
  githubUsername = null,
}: IssueWorkspaceClientProps) {
  const router = useRouter();
  const [checkedSteps, setCheckedSteps] = React.useState<number[]>([]);
  const [hints, setHints] = React.useState<UnlockedHintItem[]>(initialHints);
  const [coins, setCoins] = React.useState<number | null>(initialCoins);
  const [unlockingIndex, setUnlockingIndex] = React.useState<2 | 3 | null>(null);
  const [hintError, setHintError] = React.useState<string | null>(null);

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

  async function handleUnlockHint(hintIndex: 2 | 3) {
    if (!isAuthenticated) {
      router.push(
        `/login?next=/issues/${issue.owner}/${issue.repo}/${issue.number}`
      );
      return;
    }

    setHintError(null);
    setUnlockingIndex(hintIndex);

    try {
      const res = await fetch("/api/issues/hints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          owner: issue.owner,
          repo: issue.repo,
          number: issue.number,
          hintIndex,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        hint?: UnlockedHintItem;
        remainingCoins?: number;
        error?: string;
      };

      if (!res.ok || !data.hint) {
        setHintError(data.error ?? "Could not unlock hint.");
        return;
      }

      setHints((prev) => {
        const filtered = prev.filter((h) => h.hintIndex !== data.hint!.hintIndex);
        return [...filtered, data.hint!].sort((a, b) => a.hintIndex - b.hintIndex);
      });
      if (typeof data.remainingCoins === "number") {
        setCoins(data.remainingCoins);
      }
      router.refresh();
    } finally {
      setUnlockingIndex(null);
    }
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

  const isOwnRepo = Boolean(
    githubUsername &&
      issue.owner.toLowerCase() === githubUsername.replace(/^@+/, "").toLowerCase()
  );
  const repoStars = issue.repoContext?.stars ?? 0;
  const prRewards = calculatePrRewards({ isOwnRepo, repoStars });
  const potentialTotalXp = prRewards.submittedXp + prRewards.mergedXp;
  const potentialTotalCoins = prRewards.mergedCoins;

  const hasHint2 = hints.some((h) => h.hintIndex === 2);
  const hasHint3 = hints.some((h) => h.hintIndex === 3);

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

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-accent-emerald/35 bg-accent-emerald/10 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Coins className="h-4 w-4 shrink-0 text-accent-emerald" />
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-accent-emerald">
                {isOwnRepo
                  ? `Own Repository · +${potentialTotalXp} XP · 0 Coins`
                  : `Solve & Merge Reward: Up to +${potentialTotalXp} XP & +${potentialTotalCoins} Coins`}
              </p>
              <p className="text-[11px] text-ink-secondary">
                {isOwnRepo
                  ? "Full XP, Hint Coins, and star bonuses apply when contributing to external repositories."
                  : `+${prRewards.submittedXp} XP on PR open · +${REWARD_RULES.PR_MERGED_XP} XP & +${potentialTotalCoins} coins on merge${
                      prRewards.starBonusXp > 0
                        ? ` · +${prRewards.starBonusXp} star XP (${repoStars.toLocaleString()} stars)`
                        : ""
                    }`}
              </p>
            </div>
          </div>
          {repoStars > 0 && !isOwnRepo && (
            <span className="shrink-0 rounded-lg border border-accent-emerald/35 bg-bg/70 px-2.5 py-1 font-mono text-[10px] font-semibold text-accent-emerald">
              {repoStars.toLocaleString()} GitHub Stars
            </span>
          )}
        </div>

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

      {/* AI Assessment & Skill Match Bento Row */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Difficulty Score & Faithful Explanation */}
        <section className="bento-card bento-tone-lime p-6 lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-accent" />
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-accent">
                AI Issue Assessment · {formatProviderLabel(initialAssessment.provider)}
              </span>
            </div>
            <span className="rounded-lg border border-accent/40 bg-bg/75 px-3 py-1 font-mono text-xs font-bold tabular-nums text-accent">
              {initialAssessment.difficultyScore.toFixed(1)} / 10 ·{" "}
              {initialAssessment.difficultyBand}
            </span>
          </div>

          <p className="text-xs leading-relaxed text-ink-secondary">
            {initialAssessment.difficultyExplanation}
          </p>

          <div className="grid gap-3 sm:grid-cols-3 pt-1">
            <div className="rounded-xl border border-border-strong/70 bg-bg/65 p-3.5">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                What It&apos;s About
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                {initialAssessment.whatItIsAbout}
              </p>
            </div>
            <div className="rounded-xl border border-border-strong/70 bg-bg/65 p-3.5">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                Why It Matters
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                {initialAssessment.whyItMatters}
              </p>
            </div>
            <div className="rounded-xl border border-border-strong/70 bg-bg/65 p-3.5">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                Expected Outcome
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                {initialAssessment.expectedOutcome}
              </p>
            </div>
          </div>
        </section>

        {/* Skill Match + Community Match Rationale */}
        <section className="bento-card p-6 lg:col-span-5 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Skill Match Breakdown
            </span>

            {!isAuthenticated ? (
              <p className="text-xs text-ink-secondary">
                <Link
                  href={`/login?next=/issues/${issue.owner}/${issue.repo}/${issue.number}`}
                  className="text-accent hover:underline"
                >
                  Log in
                </Link>{" "}
                to compare this issue&apos;s requirements against your profile
                skills. Required concepts:{" "}
                <span className="text-ink">
                  {initialAssessment.requiredConcepts.join(", ")}
                </span>
                .
              </p>
            ) : (
              <div className="space-y-3 text-xs">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-accent-emerald">
                    Already Present
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {initialSkillMatch.alreadyPresent.length > 0 ? (
                      initialSkillMatch.alreadyPresent.map((s) => (
                        <span
                          key={s}
                          className="rounded-md border border-accent-emerald/40 bg-accent-emerald/15 px-2.5 py-0.5 font-mono text-[11px] text-accent-emerald"
                        >
                          {s}
                        </span>
                      ))
                    ) : (
                      <span className="text-ink-muted">None matched directly</span>
                    )}
                  </div>
                </div>

                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-accent-warm">
                    Partially Familiar
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {initialSkillMatch.partiallyFamiliar.length > 0 ? (
                      initialSkillMatch.partiallyFamiliar.map((s) => (
                        <span
                          key={s}
                          className="rounded-md border border-accent-warm/40 bg-accent-warm/15 px-2.5 py-0.5 font-mono text-[11px] text-accent-warm"
                        >
                          {s}
                        </span>
                      ))
                    ) : (
                      <span className="text-ink-muted">None identified</span>
                    )}
                  </div>
                </div>

                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-accent-rose">
                    Potentially Missing
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {initialSkillMatch.potentiallyMissing.length > 0 ? (
                      initialSkillMatch.potentiallyMissing.map((s) => (
                        <span
                          key={s}
                          className="rounded-md border border-accent-rose/40 bg-accent-rose/10 px-2.5 py-0.5 font-mono text-[11px] text-ink"
                        >
                          {s}
                        </span>
                      ))
                    ) : (
                      <span className="text-ink-muted">No missing gaps flagged</span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {communityRationale && (
            <div className="rounded-xl border border-border bg-surface-subtle p-3.5 text-xs text-ink-secondary">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8cb8ff]">
                Why This Fits You
              </span>
              <p className="mt-1">{communityRationale}</p>
            </div>
          )}
        </section>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left 8 Cols */}
        <div className="lg:col-span-8 space-y-6">
          {/* Progressive AI Hint System */}
          <section className="bento-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Lightbulb className="h-4 w-4 text-accent" />
                <h2 className="font-display text-lg font-semibold text-ink">
                  Progressive AI Hints
                </h2>
              </div>
              {coins !== null && (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-accent-warm/40 bg-accent-warm/10 px-3 py-1 font-mono text-xs font-semibold text-accent-warm">
                  <Coins className="h-3.5 w-3.5" />
                  {coins} coins available
                </span>
              )}
            </div>

            <p className="text-xs text-ink-secondary">
              Hint #1 is always free and calibrated to your experience level.
              Extra hints unlock with coins without spoiling the full solution.
            </p>

            {hintError && (
              <div className="rounded-xl border border-accent-rose/40 bg-accent-rose/10 px-4 py-3 text-xs text-ink">
                {hintError}
              </div>
            )}

            {!isAuthenticated ? (
              <div className="rounded-xl border border-border bg-surface-subtle p-4 text-xs text-ink-secondary">
                <Link
                  href={`/login?next=/issues/${issue.owner}/${issue.repo}/${issue.number}`}
                  className="font-semibold text-accent hover:underline"
                >
                  Log in
                </Link>{" "}
                to receive your free level-adapted Hint #1 grounded in this
                repository&apos;s files.
              </div>
            ) : (
              <div className="space-y-3">
                {hints.map((hint) => (
                  <div
                    key={hint.id}
                    className="rounded-xl border border-border-strong bg-surface-subtle p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-accent">
                        Hint #{hint.hintIndex} · {hint.levelAtGeneration} Guidance
                      </span>
                      <span className="font-mono text-[10px] text-ink-muted">
                        {hint.coinsSpent === 0
                          ? "Free"
                          : `${hint.coinsSpent} coins`}
                      </span>
                    </div>
                    <div className="prose prose-invert prose-sm max-w-none text-xs text-ink">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {hint.content}
                      </ReactMarkdown>
                    </div>
                  </div>
                ))}

                <div className="flex flex-wrap gap-3 pt-1">
                  {!hasHint2 && (
                    <button
                      type="button"
                      onClick={() => handleUnlockHint(2)}
                      disabled={unlockingIndex !== null}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-accent-warm/45 bg-accent-warm/15 px-4 py-2 font-mono text-xs font-semibold text-accent-warm transition-colors hover:bg-accent-warm/25 disabled:opacity-60"
                    >
                      {unlockingIndex === 2 ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Lock className="h-3.5 w-3.5" />
                      )}
                      Unlock Hint #2 ({REWARD_RULES.EXTRA_HINT_COST_COINS} coins)
                    </button>
                  )}

                  {hasHint2 && !hasHint3 && (
                    <button
                      type="button"
                      onClick={() => handleUnlockHint(3)}
                      disabled={unlockingIndex !== null}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-accent-warm/45 bg-accent-warm/15 px-4 py-2 font-mono text-xs font-semibold text-accent-warm transition-colors hover:bg-accent-warm/25 disabled:opacity-60"
                    >
                      {unlockingIndex === 3 ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Lock className="h-3.5 w-3.5" />
                      )}
                      Unlock Hint #3 ({REWARD_RULES.EXTRA_HINT_COST_COINS} coins)
                    </button>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* Boot.dev & CodeCrafters Skill-Gap Learning */}
          {(initialBootdev.length > 0 ||
            initialCodeCrafters.length > 0 ||
            initialSkillMatch.potentiallyMissing.length > 0) && (
            <section className="bento-card bento-tone-emerald p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-accent-emerald" />
                  <h2 className="font-display text-lg font-semibold text-ink">
                    Skill-Gap Learning
                  </h2>
                </div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-accent-emerald">
                  Gap-Targeted
                </span>
              </div>

              {initialBootdev.length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {initialBootdev.map((course) => (
                    <a
                      key={course.id}
                      href={course.url}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-xl border border-border-strong/70 bg-bg/65 p-4 transition-colors hover:border-accent-emerald flex flex-col justify-between gap-2"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-sm font-semibold text-ink">
                            {course.title}
                          </span>
                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-accent-emerald" />
                        </div>
                        <p className="mt-1 text-xs text-ink-secondary">
                          {course.summary}
                        </p>
                      </div>
                      <p className="font-mono text-[10px] text-accent-emerald">
                        {course.gapReason}
                      </p>
                    </a>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-border-strong/70 bg-bg/65 p-4 space-y-2.5">
                  <p className="text-xs leading-relaxed text-ink-secondary">
                    No Boot.dev course directly matches your missing{" "}
                    <span className="font-semibold text-ink">
                      {issue.repoContext?.language ?? "issue"}
                    </span>{" "}
                    gaps (
                    {initialSkillMatch.potentiallyMissing
                      .slice(0, 4)
                      .join(", ")}
                    ), so DevWeave won&apos;t pad with an unrelated language
                    course.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {initialSkillMatch.potentiallyMissing.some((g) =>
                      /\brust\b/i.test(g)
                    ) && (
                      <>
                        <a
                          href="https://doc.rust-lang.org/book/"
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-accent-emerald/40 bg-accent-emerald/12 px-3 py-1.5 font-mono text-[11px] font-semibold text-accent-emerald hover:bg-accent-emerald/20"
                        >
                          The Rust Book
                          <ArrowUpRight className="h-3 w-3" />
                        </a>
                        <a
                          href="https://doc.rust-lang.org/rust-by-example/"
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-border-strong bg-surface-subtle px-3 py-1.5 font-mono text-[11px] font-semibold text-ink-secondary hover:text-ink"
                        >
                          Rust by Example
                          <ArrowUpRight className="h-3 w-3" />
                        </a>
                      </>
                    )}
                    <a
                      href="https://www.boot.dev/tracks"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-border-strong bg-surface-subtle px-3 py-1.5 font-mono text-[11px] text-ink-secondary hover:text-ink"
                    >
                      Browse Boot.dev Catalog
                      <ArrowUpRight className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              )}

              {initialCodeCrafters.length > 0 && (
                <div className="border-t border-border-strong/50 pt-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Terminal className="h-4 w-4 text-[#8cb8ff]" />
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8cb8ff]">
                        Hands-On CodeCrafters Practice
                      </span>
                    </div>
                    <span className="font-mono text-[10px] text-ink-muted">
                      Skill-Gap Challenge
                    </span>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {initialCodeCrafters.map((challenge) => (
                      <a
                        key={challenge.id}
                        href={challenge.url}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-xl border border-[#4f8ef7]/35 bg-bg/65 p-4 transition-colors hover:border-[#4f8ef7] flex flex-col justify-between gap-2"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-sm font-semibold text-ink">
                              {challenge.title}
                            </span>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <span className="rounded border border-border-strong bg-surface-subtle px-1.5 py-0.5 font-mono text-[9px] font-semibold text-ink-secondary">
                                {challenge.targetLanguage}
                              </span>
                              <ArrowUpRight className="h-3.5 w-3.5 text-[#8cb8ff]" />
                            </div>
                          </div>
                          <p className="mt-1 text-xs text-ink-secondary">
                            {challenge.summary}
                          </p>
                        </div>
                        <p className="font-mono text-[10px] text-[#8cb8ff]">
                          {challenge.matchReason}
                        </p>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Issue Body */}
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
            <div className="flex items-center gap-2">
              <GitPullRequest className="h-4 w-4 text-accent-emerald" />
              <h2 className="font-display text-lg font-semibold text-ink">
                Linked Pull Requests ({issue.linkedPullRequests.length})
              </h2>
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

          {/* Issue-Specific Peer Help Forum */}
          <section className="bento-card bento-tone-cobalt p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8cb8ff]">
                  Peer Help Forum · {issue.repoFullName} #{issue.number}
                </span>
                <h2 className="mt-1 font-display text-lg font-semibold text-ink">
                  Issue Troubleshooting Threads ({initialHelpPosts.length})
                </h2>
              </div>
              <Link
                href={`/help?repo=${encodeURIComponent(issue.repoFullName)}&issue=${issue.number}&title=${encodeURIComponent(issue.title)}&url=${encodeURIComponent(issue.htmlUrl)}&new=1`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-semibold text-[#06110e] transition-opacity hover:opacity-90"
              >
                Ask Peers for Help
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {initialHelpPosts.length === 0 ? (
              <p className="text-xs text-ink-secondary">
                No troubleshooting threads opened for this issue yet. If you hit
                a test, build, or navigation blocker, post what you&apos;ve
                tried so fellow contributors can help.
              </p>
            ) : (
              <div className="space-y-2.5">
                {initialHelpPosts.map((thread) => (
                  <Link
                    key={thread.id}
                    href={`/help/${thread.id}`}
                    className="block rounded-xl border border-border-strong/70 bg-bg/65 p-3.5 transition-colors hover:border-[#4f8ef7]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-semibold text-[#8cb8ff]">
                        {thread.helpType}
                      </span>
                      <span className="font-mono text-[10px] text-ink-muted">
                        {thread.commentCount}{" "}
                        {thread.commentCount === 1 ? "reply" : "replies"}
                        {thread.hasHelpfulAnswer ? " · Helpful Answer" : ""}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-ink line-clamp-2 break-words">
                      {thread.title}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* PR Verification for This Issue */}
          {isAuthenticated ? (
            <PrVerifierPanel
              initialPullRequests={initialTrackedPrs.filter(
                (pr) =>
                  pr.repoFullName.toLowerCase() ===
                  issue.repoFullName.toLowerCase()
              )}
              githubUsername={githubUsername}
              defaultIssueUrl={issue.htmlUrl}
              title={`Submit & Verify PR for ${issue.repoFullName}`}
            />
          ) : (
            <div className="bento-card p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-ink">
                  PR Verification &amp; Rewards
                </h2>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  Sign in and link GitHub to verify your PR against this issue
                  and earn XP + coins.
                </p>
              </div>
              <Link
                href={`/login?next=/issues/${issue.repoFullName}/${issue.number}`}
                className="rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-[#06110e]"
              >
                Sign In
              </Link>
            </div>
          )}
        </div>

        {/* Right 4 Cols */}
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
                {assistantLoading && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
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
