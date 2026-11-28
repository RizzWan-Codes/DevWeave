"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Compass,
  GitBranch,
  Loader2,
  MessageSquare,
  Search,
  Sparkles,
  Star,
  UserCheck,
} from "lucide-react";
import type {
  DiscoveredIssueItem,
  DiscoveredOrgRepoItem,
} from "@/lib/github/discovery";
import { INTEREST_AREAS, PROGRAMMING_SKILLS } from "@/lib/catalog";

interface DiscoverClientProps {
  initialIssues: DiscoveredIssueItem[];
  initialTotalCount: number;
  initialError?: string;
  userSkills: string[];
  userInterests: string[];
}

export function DiscoverClient({
  initialIssues,
  initialTotalCount,
  initialError,
  userSkills,
  userInterests,
}: DiscoverClientProps) {
  const [tab, setTab] = React.useState<"issues" | "repos">("issues");

  // Issue filter state
  const [query, setQuery] = React.useState("");
  const [searchComments, setSearchComments] = React.useState(true);
  const [language, setLanguage] = React.useState("");
  const [repoOrOrg, setRepoOrOrg] = React.useState("");
  const [community, setCommunity] = React.useState("");
  const [difficulty, setDifficulty] = React.useState<
    "any" | "beginner" | "intermediate" | "advanced"
  >("any");
  const [label, setLabel] = React.useState("");
  const [assignment, setAssignment] = React.useState<
    "any" | "unassigned" | "assigned"
  >("any");
  const [sort, setSort] = React.useState<"updated" | "comments" | "created">(
    "updated"
  );

  // Results state
  const [issues, setIssues] = React.useState<DiscoveredIssueItem[]>(initialIssues);
  const [totalCount, setTotalCount] = React.useState<number>(initialTotalCount);
  const [repos, setRepos] = React.useState<DiscoveredOrgRepoItem[]>([]);
  const [programFilter, setProgramFilter] = React.useState<
    "all" | "programs" | "beginner"
  >("all");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(initialError ?? null);
  const [reposLoaded, setReposLoaded] = React.useState(false);

  async function runIssueSearch(override?: {
    language?: string;
    community?: string;
    difficulty?: "any" | "beginner" | "intermediate" | "advanced";
  }) {
    setLoading(true);
    setError(null);

    const params = new URLSearchParams({
      tab: "issues",
      searchComments: String(searchComments),
      sort,
      assignment,
      difficulty: override?.difficulty ?? difficulty,
    });

    if (query.trim()) params.set("q", query.trim());
    const langVal = override?.language !== undefined ? override.language : language;
    if (langVal.trim()) params.set("language", langVal.trim());
    if (repoOrOrg.trim()) params.set("repoOrOrg", repoOrOrg.trim());
    const commVal =
      override?.community !== undefined ? override.community : community;
    if (commVal.trim()) params.set("community", commVal.trim());
    if (label.trim()) params.set("label", label.trim());

    try {
      const res = await fetch(`/api/github/discover?${params.toString()}`);
      const data = (await res.json()) as {
        items?: DiscoveredIssueItem[];
        totalCount?: number;
        error?: string;
      };
      if (!res.ok || data.error) {
        setError(data.error ?? "Failed to search GitHub issues.");
        return;
      }
      setIssues(data.items ?? []);
      setTotalCount(data.totalCount ?? 0);
    } catch {
      setError("Network error while querying GitHub.");
    } finally {
      setLoading(false);
    }
  }

  async function runRepoSearch(nextProgram?: "all" | "programs" | "beginner") {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({
      tab: "repos",
      program: nextProgram ?? programFilter,
    });
    if (query.trim()) params.set("q", query.trim());
    if (language.trim()) params.set("language", language.trim());

    try {
      const res = await fetch(`/api/github/discover?${params.toString()}`);
      const data = (await res.json()) as {
        items?: DiscoveredOrgRepoItem[];
        error?: string;
      };
      if (!res.ok || data.error) {
        setError(data.error ?? "Failed to discover GitHub repositories.");
        return;
      }
      setRepos(data.items ?? []);
      setReposLoaded(true);
    } catch {
      setError("Network error while querying repositories.");
    } finally {
      setLoading(false);
    }
  }

  function handleMatchMyStack() {
    const firstSkill = userSkills.find((s) =>
      ["Python", "TypeScript", "JavaScript", "C++", "Java", "Go", "Rust"].includes(s)
    );
    const matchedComm = INTEREST_AREAS.find((a) =>
      userInterests.some((i) => i.toLowerCase() === a.name.toLowerCase())
    );
    const nextLang = firstSkill ?? "";
    const nextComm = matchedComm?.slug ?? "";
    setLanguage(nextLang);
    setCommunity(nextComm);
    setDifficulty("beginner");
    if (tab === "issues") {
      void runIssueSearch({
        language: nextLang,
        community: nextComm,
        difficulty: "beginner",
      });
    } else {
      void runRepoSearch();
    }
  }

  function handleTabSwitch(nextTab: "issues" | "repos") {
    setTab(nextTab);
    if (nextTab === "repos" && !reposLoaded) {
      void runRepoSearch();
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Mode Bar + Match Stack */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="inline-grid grid-cols-2 rounded-xl border border-border-strong bg-surface p-1 self-start">
          <button
            type="button"
            onClick={() => handleTabSwitch("issues")}
            className={`cursor-pointer rounded-lg px-4 py-2 font-mono text-xs font-semibold transition-colors ${
              tab === "issues"
                ? "bg-accent text-accent-ink"
                : "text-ink-secondary hover:text-ink"
            }`}
          >
            Issues &amp; Comment Search
          </button>
          <button
            type="button"
            onClick={() => handleTabSwitch("repos")}
            className={`cursor-pointer rounded-lg px-4 py-2 font-mono text-xs font-semibold transition-colors ${
              tab === "repos"
                ? "bg-[#4f8ef7] text-white"
                : "text-ink-secondary hover:text-ink"
            }`}
          >
            Organizations &amp; Repos
          </button>
        </div>

        {(userSkills.length > 0 || userInterests.length > 0) && (
          <button
            type="button"
            onClick={handleMatchMyStack}
            className="inline-flex cursor-pointer items-center gap-2 self-start rounded-xl border border-accent/40 bg-accent/10 px-4 py-2 font-mono text-xs font-semibold text-accent transition-colors hover:bg-accent/20"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Match My Stack
          </button>
        )}
      </div>

      {/* Filter Panel */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (tab === "issues") {
            void runIssueSearch();
          } else {
            void runRepoSearch();
          }
        }}
        className="bento-card p-5 space-y-4"
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                tab === "issues"
                  ? "Search issues, keywords, or maintainer comment clues..."
                  : "Search organizations, repositories, or GSoC/MLH topics..."
              }
              className="w-full rounded-xl border border-border-strong bg-bg py-2.5 pl-10 pr-4 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="brutal-btn inline-flex cursor-pointer items-center justify-center gap-2 bg-accent px-6 py-2.5 text-sm font-semibold text-accent-ink disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Search GitHub
          </button>
        </div>

        {tab === "issues" ? (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                aria-label="Programming language"
                className="rounded-xl border border-border-strong bg-bg px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
              >
                <option value="">All Languages</option>
                {PROGRAMMING_SKILLS.slice(0, 12).map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>

              <select
                value={community}
                onChange={(e) => setCommunity(e.target.value)}
                aria-label="Community or technical domain"
                className="rounded-xl border border-border-strong bg-bg px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
              >
                <option value="">All Domains / Communities</option>
                {INTEREST_AREAS.map((area) => (
                  <option key={area.slug} value={area.slug}>
                    {area.name}
                  </option>
                ))}
              </select>

              <select
                value={difficulty}
                onChange={(e) =>
                  setDifficulty(
                    e.target.value as
                      | "any"
                      | "beginner"
                      | "intermediate"
                      | "advanced"
                  )
                }
                aria-label="Difficulty signal"
                className="rounded-xl border border-border-strong bg-bg px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
              >
                <option value="any">Any Difficulty Signal</option>
                <option value="beginner">Beginner Signal (good first issue)</option>
                <option value="intermediate">Intermediate Signal (help wanted)</option>
                <option value="advanced">Advanced</option>
              </select>

              <select
                value={assignment}
                onChange={(e) =>
                  setAssignment(
                    e.target.value as "any" | "unassigned" | "assigned"
                  )
                }
                aria-label="Assignment status"
                className="rounded-xl border border-border-strong bg-bg px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
              >
                <option value="any">Any Assignment Status</option>
                <option value="unassigned">Unassigned Only</option>
                <option value="assigned">Assigned</option>
              </select>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 items-center">
              <input
                type="text"
                value={repoOrOrg}
                onChange={(e) => setRepoOrOrg(e.target.value)}
                placeholder="Filter repo or org (e.g. fastapi/fastapi or vercel)"
                className="rounded-xl border border-border-strong bg-bg px-3 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
              />

              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Label filter (e.g. documentation, bug)"
                className="rounded-xl border border-border-strong bg-bg px-3 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
              />

              <select
                value={sort}
                onChange={(e) =>
                  setSort(e.target.value as "updated" | "comments" | "created")
                }
                aria-label="Sort by activity"
                className="rounded-xl border border-border-strong bg-bg px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
              >
                <option value="updated">Sort: Recently Active</option>
                <option value="comments">Sort: Most Discussed</option>
                <option value="created">Sort: Newly Opened</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 text-xs">
              <label className="inline-flex cursor-pointer items-center gap-2.5 text-ink-secondary">
                <input
                  type="checkbox"
                  checked={searchComments}
                  onChange={(e) => setSearchComments(e.target.checked)}
                  className="h-4 w-4 accent-[#b8e62e]"
                />
                <span>
                  Search inside issue comments (surfaces maintainer clarifications
                  &amp; WIP notes)
                </span>
              </label>

              <span className="font-mono text-[11px] text-ink-muted">
                Note: Beginner labels are signals, not guarantees of difficulty.
              </span>
            </div>
          </>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "all", label: "All Active Repos" },
                  { id: "programs", label: "GSoC / Foundations / Programs" },
                  { id: "beginner", label: "Beginner-Friendly Repos" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setProgramFilter(opt.id);
                    void runRepoSearch(opt.id);
                  }}
                  className={`cursor-pointer rounded-lg border px-3 py-1.5 font-mono text-xs font-medium transition-colors ${
                    programFilter === opt.id
                      ? "border-[#4f8ef7] bg-[#4f8ef7]/15 text-[#8cb8ff]"
                      : "border-border bg-surface-subtle text-ink-secondary hover:text-ink"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              aria-label="Filter repository language"
              className="rounded-xl border border-border-strong bg-bg px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
            >
              <option value="">All Languages</option>
              {PROGRAMMING_SKILLS.slice(0, 10).map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>
        )}
      </form>

      {error && (
        <div className="rounded-xl border border-accent-rose/40 bg-accent-rose/10 px-4 py-3 text-xs text-ink">
          {error}
        </div>
      )}

      {/* Results Area */}
      {tab === "issues" ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span className="font-mono">
              {totalCount > 0
                ? `Showing ${issues.length} of ${totalCount.toLocaleString()} matching GitHub issues`
                : "Live GitHub Issues"}
            </span>
            <span className="font-mono text-[11px]">
              Unassigned does not guarantee unclaimed
            </span>
          </div>

          {issues.length === 0 && !loading ? (
            <div className="bento-card p-10 text-center text-sm text-ink-secondary">
              No open issues matched those filters. Try broadening your query or
              removing a label filter.
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {issues.map((issue) => (
                <div
                  key={issue.id}
                  className="bento-card p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[#8cb8ff]">
                        {issue.repoFullName} #{issue.number}
                      </span>
                      <span className="rounded-md border border-border-strong bg-surface-subtle px-2.5 py-0.5 font-mono text-[10px] font-semibold text-accent-warm">
                        {issue.difficultySignal}
                      </span>
                    </div>

                    <Link
                      href={`/issues/${issue.owner}/${issue.repo}/${issue.number}`}
                      className="block group"
                    >
                      <h3 className="font-display text-lg font-semibold leading-snug text-ink transition-colors group-hover:text-accent">
                        {issue.title}
                      </h3>
                    </Link>

                    <p className="text-xs leading-relaxed text-ink-secondary">
                      {issue.bodyExcerpt}
                    </p>

                    {issue.matchedCommentSnippet && (
                      <div className="rounded-xl border border-accent-warm/30 bg-accent-warm/10 p-3 text-xs text-ink-secondary">
                        <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-accent-warm">
                          Comment Signal
                        </p>
                        <p className="mt-1">{issue.matchedCommentSnippet}</p>
                      </div>
                    )}

                    {issue.labels.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {issue.labels.map((lbl) => (
                          <span
                            key={lbl.name}
                            className="rounded-md border border-border bg-bg px-2 py-0.5 font-mono text-[10px] text-ink-secondary"
                          >
                            {lbl.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-3 border-t border-border pt-4">
                    <div className="flex items-start gap-2 text-[11px] text-ink-muted">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-warm" />
                      <span>{issue.uncertaintyNote}</span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-4 text-xs text-ink-muted">
                        <span className="inline-flex items-center gap-1">
                          <MessageSquare className="h-3.5 w-3.5" />
                          {issue.commentsCount}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <UserCheck className="h-3.5 w-3.5" />
                          {issue.assignees.length > 0
                            ? issue.assignees.join(", ")
                            : "Unassigned"}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <a
                          href={issue.htmlUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-[11px] text-ink-muted hover:text-ink"
                        >
                          GitHub
                          <ArrowUpRight className="h-3 w-3" />
                        </a>
                        <Link
                          href={`/issues/${issue.owner}/${issue.repo}/${issue.number}`}
                          className="rounded-lg border border-accent/40 bg-accent/15 px-3 py-1.5 font-mono text-xs font-semibold text-accent transition-colors hover:bg-accent hover:text-accent-ink"
                        >
                          Open Workspace →
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span className="font-mono">
              Showing {repos.length} repositories from public GitHub discovery
            </span>
            <span className="font-mono text-[11px]">
              Public sources only — no implied official endorsement
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {repos.map((repo) => (
              <div
                key={repo.fullName}
                className="bento-card p-6 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-muted">
                      <Compass className="h-3.5 w-3.5 text-[#4f8ef7]" />
                      {repo.owner}
                    </span>
                    {repo.programHighlight && (
                      <span className="rounded-md border border-accent-emerald/40 bg-accent-emerald/10 px-2 py-0.5 font-mono text-[10px] text-accent-emerald">
                        {repo.programHighlight}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2 font-display text-lg font-semibold text-ink">
                    {repo.fullName}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary line-clamp-3">
                    {repo.description}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {repo.language && (
                      <span className="rounded-md border border-accent/40 bg-accent/10 px-2 py-0.5 font-mono text-[10px] text-accent">
                        {repo.language}
                      </span>
                    )}
                    {repo.topics.map((topic) => (
                      <span
                        key={topic}
                        className="rounded-md border border-border bg-bg px-2 py-0.5 font-mono text-[10px] text-ink-muted"
                      >
                        {topic}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-border pt-4 text-xs">
                  <div className="flex items-center gap-3 text-ink-muted">
                    <span className="inline-flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 text-accent-warm" />
                      {repo.stars.toLocaleString()}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <GitBranch className="h-3.5 w-3.5" />
                      {repo.openIssuesCount} open
                    </span>
                  </div>

                  <a
                    href={repo.htmlUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#8cb8ff] hover:underline"
                  >
                    GitHub
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
