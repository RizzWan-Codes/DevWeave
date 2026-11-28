"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Building2,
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
  DiscoveredOrganizationItem,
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
  const [tab, setTab] = React.useState<"issues" | "orgs" | "repos">("issues");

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
  const [orgs, setOrgs] = React.useState<DiscoveredOrganizationItem[]>([]);
  const [repos, setRepos] = React.useState<DiscoveredOrgRepoItem[]>([]);
  const [programFilter, setProgramFilter] = React.useState<
    "all" | "programs" | "beginner"
  >("all");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(initialError ?? null);
  const [orgsLoaded, setOrgsLoaded] = React.useState(false);
  const [reposLoaded, setReposLoaded] = React.useState(false);

  async function runIssueSearch(override?: {
    query?: string;
    language?: string;
    repoOrOrg?: string;
    community?: string;
    difficulty?: "any" | "beginner" | "intermediate" | "advanced";
    label?: string;
  }) {
    setLoading(true);
    setError(null);

    const effectiveDifficulty =
      override?.difficulty !== undefined ? override.difficulty : difficulty;
    const effectiveRepoOrOrg =
      override?.repoOrOrg !== undefined ? override.repoOrOrg : repoOrOrg;
    const effectiveLang =
      override?.language !== undefined ? override.language : language;
    const effectiveComm =
      override?.community !== undefined ? override.community : community;
    const effectiveQuery = override?.query !== undefined ? override.query : query;
    const effectiveLabel = override?.label !== undefined ? override.label : label;

    const params = new URLSearchParams({
      tab: "issues",
      searchComments: String(searchComments),
      sort,
      assignment,
      difficulty: effectiveDifficulty,
    });

    if (effectiveQuery.trim()) params.set("q", effectiveQuery.trim());
    if (effectiveLang.trim()) params.set("language", effectiveLang.trim());
    if (effectiveRepoOrOrg.trim()) params.set("repoOrOrg", effectiveRepoOrOrg.trim());
    if (effectiveComm.trim()) params.set("community", effectiveComm.trim());
    if (effectiveLabel.trim()) params.set("label", effectiveLabel.trim());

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

  async function runOrgSearch(override?: {
    query?: string;
    language?: string;
    program?: "all" | "programs" | "beginner";
  }) {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({
      tab: "orgs",
      program: override?.program ?? programFilter,
    });
    const qVal = override?.query !== undefined ? override.query : query;
    const langVal =
      override?.language !== undefined ? override.language : language;
    if (qVal.trim()) params.set("q", qVal.trim());
    if (langVal.trim()) params.set("language", langVal.trim());

    try {
      const res = await fetch(`/api/github/discover?${params.toString()}`);
      const data = (await res.json()) as {
        items?: DiscoveredOrganizationItem[];
        error?: string;
      };
      if (!res.ok || data.error) {
        setError(data.error ?? "Failed to discover GitHub organizations.");
        return;
      }
      setOrgs(data.items ?? []);
      setOrgsLoaded(true);
    } catch {
      setError("Network error while querying organizations.");
    } finally {
      setLoading(false);
    }
  }

  async function runRepoSearch(override?: {
    query?: string;
    language?: string;
    program?: "all" | "programs" | "beginner";
  }) {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({
      tab: "repos",
      program: override?.program ?? programFilter,
    });
    const qVal = override?.query !== undefined ? override.query : query;
    const langVal =
      override?.language !== undefined ? override.language : language;
    if (qVal.trim()) params.set("q", qVal.trim());
    if (langVal.trim()) params.set("language", langVal.trim());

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

    if (tab === "issues") {
      setDifficulty("beginner");
      void runIssueSearch({
        language: nextLang,
        community: nextComm,
        difficulty: "beginner",
      });
    } else if (tab === "orgs") {
      void runOrgSearch({ language: nextLang });
    } else {
      void runRepoSearch({ language: nextLang });
    }
  }

  function handleTabSwitch(nextTab: "issues" | "orgs" | "repos") {
    setTab(nextTab);
    setError(null);
    if (nextTab === "orgs" && !orgsLoaded) {
      void runOrgSearch();
    } else if (nextTab === "repos" && !reposLoaded) {
      void runRepoSearch();
    }
  }

  function handleInspectIssuesForTarget(targetRepoOrOrg: string) {
    setTab("issues");
    setQuery("");
    setLanguage("");
    setCommunity("");
    setDifficulty("any");
    setLabel("");
    setRepoOrOrg(targetRepoOrOrg);
    void runIssueSearch({
      query: "",
      language: "",
      community: "",
      difficulty: "any",
      label: "",
      repoOrOrg: targetRepoOrOrg,
    });
  }

  return (
    <div className="space-y-6">
      {/* Top 3-Tab Switch + Match My Stack */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="inline-grid grid-cols-3 rounded-xl border border-border-strong bg-surface p-1 self-start">
          <button
            type="button"
            onClick={() => handleTabSwitch("issues")}
            className={`cursor-pointer rounded-lg px-3.5 py-2 font-mono text-xs font-semibold transition-colors ${
              tab === "issues"
                ? "bg-accent text-accent-ink"
                : "text-ink-secondary hover:text-ink"
            }`}
          >
            Issues &amp; Comments
          </button>
          <button
            type="button"
            onClick={() => handleTabSwitch("orgs")}
            className={`cursor-pointer rounded-lg px-3.5 py-2 font-mono text-xs font-semibold transition-colors ${
              tab === "orgs"
                ? "bg-accent-emerald text-accent-ink"
                : "text-ink-secondary hover:text-ink"
            }`}
          >
            Organizations
          </button>
          <button
            type="button"
            onClick={() => handleTabSwitch("repos")}
            className={`cursor-pointer rounded-lg px-3.5 py-2 font-mono text-xs font-semibold transition-colors ${
              tab === "repos"
                ? "bg-[#4f8ef7] text-white"
                : "text-ink-secondary hover:text-ink"
            }`}
          >
            Repositories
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
          } else if (tab === "orgs") {
            void runOrgSearch();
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
                  : tab === "orgs"
                    ? "Search open-source organizations (e.g. python, owasp, apache, mlh)..."
                    : "Search repositories (e.g. fastapi, next.js, security)..."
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
                  { id: "all", label: tab === "orgs" ? "All Active Orgs" : "All Active Repos" },
                  { id: "programs", label: "GSoC / Foundations / MLH" },
                  { id: "beginner", label: "Beginner-Friendly" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setProgramFilter(opt.id);
                    if (tab === "orgs") {
                      void runOrgSearch({ program: opt.id });
                    } else {
                      void runRepoSearch({ program: opt.id });
                    }
                  }}
                  className={`cursor-pointer rounded-lg border px-3 py-1.5 font-mono text-xs font-medium transition-colors ${
                    programFilter === opt.id
                      ? "border-accent-emerald bg-accent-emerald/15 text-accent-emerald"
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
              aria-label="Filter language"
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
      {tab === "issues" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
            <span className="font-mono">
              {repoOrOrg.trim()
                ? `Filtered to ${repoOrOrg.trim()} · ${totalCount.toLocaleString()} open issue(s)`
                : totalCount > 0
                  ? `Showing ${issues.length} of ${totalCount.toLocaleString()} matching GitHub issues`
                  : "Live GitHub Issues"}
            </span>
            {repoOrOrg.trim() && (
              <button
                type="button"
                onClick={() => {
                  setRepoOrOrg("");
                  void runIssueSearch({ repoOrOrg: "" });
                }}
                className="cursor-pointer font-mono text-[11px] text-accent hover:underline"
              >
                Clear repo/org filter ×
              </button>
            )}
          </div>

          {issues.length === 0 && !loading ? (
            <div className="bento-card p-10 text-center text-sm text-ink-secondary">
              No open issues matched those filters. Try broadening your query or
              clearing the repo/org filter.
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {issues.map((issue) => (
                <div
                  key={issue.id}
                  className="bento-card min-w-0 overflow-hidden p-6 flex flex-col justify-between gap-4"
                >
                  <div className="min-w-0 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="min-w-0 truncate font-mono text-xs font-semibold text-[#8cb8ff]">
                        {issue.repoFullName} #{issue.number}
                      </span>
                      <span className="shrink-0 rounded-md border border-border-strong bg-surface-subtle px-2.5 py-0.5 font-mono text-[10px] font-semibold text-accent-warm">
                        {issue.difficultySignal}
                      </span>
                    </div>

                    <Link
                      href={`/issues/${issue.owner}/${issue.repo}/${issue.number}`}
                      className="block group min-w-0"
                    >
                      <h3 className="line-clamp-2 break-words font-display text-lg font-semibold leading-snug text-ink transition-colors group-hover:text-accent">
                        {issue.title}
                      </h3>
                    </Link>

                    <p className="line-clamp-3 break-words text-xs leading-relaxed text-ink-secondary">
                      {issue.bodyExcerpt}
                    </p>

                    {issue.matchedCommentSnippet && (
                      <div className="rounded-xl border border-accent-warm/30 bg-accent-warm/10 p-3 text-xs text-ink-secondary">
                        <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-accent-warm">
                          Comment Signal
                        </p>
                        <p className="mt-1 line-clamp-2 break-words">
                          {issue.matchedCommentSnippet}
                        </p>
                      </div>
                    )}

                    {issue.labels.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {issue.labels.map((lbl) => (
                          <span
                            key={lbl.name}
                            className="max-w-full truncate rounded-md border border-border bg-bg px-2 py-0.5 font-mono text-[10px] text-ink-secondary"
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
                      <span className="break-words">{issue.uncertaintyNote}</span>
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
      )}

      {tab === "orgs" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
            <span className="font-mono">
              Showing {orgs.length} open-source organizations from GitHub
            </span>
            <span className="font-mono text-[11px]">
              Public GitHub organizations — no implied official endorsement
            </span>
          </div>

          {orgs.length === 0 && !loading ? (
            <div className="bento-card p-10 text-center text-sm text-ink-secondary">
              No organizations matched that query. Try another keyword or
              language.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {orgs.map((org) => (
                <div
                  key={org.login}
                  className="bento-card min-w-0 overflow-hidden p-6 flex flex-col justify-between gap-4"
                >
                  <div className="min-w-0 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        {org.avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={org.avatarUrl}
                            alt={org.name}
                            className="h-8 w-8 shrink-0 rounded-lg border border-border-strong object-cover"
                          />
                        ) : (
                          <Building2 className="h-6 w-6 shrink-0 text-accent-emerald" />
                        )}
                        <span className="truncate font-mono text-xs text-ink-muted">
                          @{org.login}
                        </span>
                      </div>
                      <span className="shrink-0 rounded-md border border-accent-emerald/40 bg-accent-emerald/10 px-2 py-0.5 font-mono text-[10px] text-accent-emerald">
                        {org.matchTag}
                      </span>
                    </div>

                    <h3 className="truncate font-display text-lg font-semibold text-ink">
                      {org.name}
                    </h3>
                    <p className="line-clamp-3 break-words text-xs leading-relaxed text-ink-secondary">
                      {org.description}
                    </p>
                  </div>

                  <div className="space-y-3 border-t border-border pt-4">
                    <div className="flex items-center justify-between text-xs text-ink-muted">
                      <span>{org.publicRepos} public repos</span>
                      <a
                        href={org.htmlUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-[11px] text-ink-secondary hover:text-ink"
                      >
                        GitHub
                        <ArrowUpRight className="h-3 w-3" />
                      </a>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleInspectIssuesForTarget(org.login)}
                      className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-accent/40 bg-accent/10 py-2 font-mono text-xs font-semibold text-accent transition-colors hover:bg-accent hover:text-accent-ink"
                    >
                      Browse Org Issues
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "repos" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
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
                className="bento-card min-w-0 overflow-hidden p-6 flex flex-col justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex min-w-0 items-center gap-1.5 font-mono text-xs text-ink-muted">
                      <Compass className="h-3.5 w-3.5 shrink-0 text-[#4f8ef7]" />
                      <span className="truncate">{repo.owner}</span>
                    </span>
                    {repo.programHighlight && (
                      <span className="shrink-0 rounded-md border border-accent-emerald/40 bg-accent-emerald/10 px-2 py-0.5 font-mono text-[10px] text-accent-emerald">
                        {repo.programHighlight}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2 truncate font-display text-lg font-semibold text-ink">
                    {repo.fullName}
                  </h3>
                  <p className="mt-1.5 line-clamp-3 break-words text-xs leading-relaxed text-ink-secondary">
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
                        className="max-w-full truncate rounded-md border border-border bg-bg px-2 py-0.5 font-mono text-[10px] text-ink-muted"
                      >
                        {topic}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-3 border-t border-border pt-4 text-xs">
                  <div className="flex items-center justify-between">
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

                  <button
                    type="button"
                    onClick={() => handleInspectIssuesForTarget(repo.fullName)}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-accent/40 bg-accent/10 py-2 font-mono text-xs font-semibold text-accent transition-colors hover:bg-accent hover:text-accent-ink"
                  >
                    Contribute to Issues
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
