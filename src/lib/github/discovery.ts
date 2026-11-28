import "server-only";
import { createGithubClient, getRepoContext, type RepoContextData } from "./client";
import { INTEREST_AREAS } from "@/lib/catalog";

export interface IssueSearchFilters {
  query?: string;
  searchComments?: boolean;
  language?: string;
  repoOrOrg?: string;
  communitySlug?: string;
  difficulty?: "any" | "beginner" | "intermediate" | "advanced";
  label?: string;
  assignment?: "any" | "unassigned" | "assigned";
  sort?: "updated" | "comments" | "created";
  page?: number;
}

export interface DiscoveredIssueItem {
  id: number;
  number: number;
  title: string;
  bodyExcerpt: string;
  repoFullName: string;
  owner: string;
  repo: string;
  state: string;
  labels: Array<{ name: string; color: string }>;
  assignees: string[];
  commentsCount: number;
  matchedCommentSnippet: string | null;
  htmlUrl: string;
  createdAt: string;
  updatedAt: string;
  difficultySignal: "Beginner Signal" | "Intermediate Signal" | "Advanced Signal" | "Needs Review";
  uncertaintyNote: string;
  associatedCommunitySlug: string | null;
}

export interface DiscoveredOrgRepoItem {
  fullName: string;
  owner: string;
  name: string;
  description: string;
  language: string | null;
  stars: number;
  openIssuesCount: number;
  topics: string[];
  htmlUrl: string;
  programHighlight: string | null;
  associatedCommunitySlug: string | null;
}

export interface DiscoveredOrganizationItem {
  login: string;
  name: string;
  description: string;
  avatarUrl: string | null;
  publicRepos: number;
  blog: string | null;
  location: string | null;
  htmlUrl: string;
  matchTag: string;
}

export interface IssueCommentItem {
  id: number;
  authorLogin: string;
  authorAssociation: string;
  body: string;
  createdAt: string;
  htmlUrl: string;
}

export interface LinkedPullRequestItem {
  number: number;
  title: string;
  state: string;
  merged: boolean;
  url: string;
  authorLogin: string | null;
}

export interface IssueDetailData {
  owner: string;
  repo: string;
  repoFullName: string;
  number: number;
  title: string;
  body: string;
  state: string;
  authorLogin: string;
  labels: Array<{ name: string; color: string }>;
  assignees: string[];
  commentsCount: number;
  comments: IssueCommentItem[];
  linkedPullRequests: LinkedPullRequestItem[];
  htmlUrl: string;
  createdAt: string;
  updatedAt: string;
  associatedCommunity: { slug: string; name: string } | null;
  uncertaintyNote: string;
  repoContext: RepoContextData | null;
}

const COMMUNITY_QUERY_MAP: Record<string, { lang?: string; topic?: string }> = {
  python: { lang: "Python" },
  "ai-ml": { lang: "Python", topic: "machine-learning" },
  dsa: { topic: "algorithms" },
  "web-dev": { lang: "TypeScript", topic: "web" },
  "js-ts": { lang: "TypeScript" },
  cpp: { lang: "C++" },
  java: { lang: "Java" },
  cybersecurity: { topic: "security" },
  "data-science": { lang: "Python", topic: "data-science" },
  "cloud-devops": { topic: "devops" },
  mobile: { topic: "mobile" },
  "game-dev": { topic: "game-engine" },
  "ui-ux": { topic: "accessibility" },
  "open-source-beginners": { topic: "first-contributions" },
};

function inferCommunitySlug(
  text: string,
  labels: string[],
  explicitSlug?: string
): string | null {
  if (explicitSlug && INTEREST_AREAS.some((c) => c.slug === explicitSlug)) {
    return explicitSlug;
  }
  const haystack = `${text} ${labels.join(" ")}`.toLowerCase();
  if (haystack.includes("pytorch") || haystack.includes("machine learning") || haystack.includes("scikit")) {
    return "ai-ml";
  }
  if (haystack.includes("security") || haystack.includes("owasp") || haystack.includes("auth")) {
    return "cybersecurity";
  }
  if (haystack.includes("next.js") || haystack.includes("react") || haystack.includes("css")) {
    return "web-dev";
  }
  if (haystack.includes("typescript") || haystack.includes("javascript") || haystack.includes("node")) {
    return "js-ts";
  }
  if (haystack.includes("python") || haystack.includes("fastapi") || haystack.includes("pytest")) {
    return "python";
  }
  if (haystack.includes("c++") || haystack.includes("godot")) {
    return "cpp";
  }
  if (haystack.includes("algorithm")) {
    return "dsa";
  }
  return "open-source-beginners";
}

function classifyDifficultySignal(
  labels: string[]
): DiscoveredIssueItem["difficultySignal"] {
  const lower = labels.map((l) => l.toLowerCase());
  if (
    lower.some(
      (l) =>
        l.includes("good first issue") ||
        l.includes("beginner") ||
        l.includes("starter") ||
        l.includes("documentation") ||
        l.includes("docs")
    )
  ) {
    return "Beginner Signal";
  }
  if (lower.some((l) => l.includes("help wanted") || l.includes("enhancement"))) {
    return "Intermediate Signal";
  }
  if (
    lower.some(
      (l) =>
        l.includes("architecture") ||
        l.includes("breaking") ||
        l.includes("performance") ||
        l.includes("security")
    )
  ) {
    return "Advanced Signal";
  }
  return "Needs Review";
}

function buildUncertaintyNote(
  assignees: string[],
  commentsCount: number
): string {
  if (assignees.length > 0) {
    return `Assigned on GitHub (${assignees.map((a) => `@${a}`).join(", ")}). Check recent comments before starting duplicate work.`;
  }
  if (commentsCount > 0) {
    return `Unassigned, with ${commentsCount} comment${commentsCount === 1 ? "" : "s"}. Unassigned does not guarantee unclaimed—read comments and linked PRs first.`;
  }
  return "Unassigned with 0 comments. Open the workspace to inspect linked PRs before claiming or coding.";
}

export async function searchGitHubIssues(filters: IssueSearchFilters): Promise<{
  items: DiscoveredIssueItem[];
  totalCount: number;
  error?: string;
}> {
  const octokit = createGithubClient();
  const tokens: string[] = ["is:issue", "is:open"];

  const trimmedQuery = filters.query?.trim();
  if (trimmedQuery) {
    tokens.push(
      filters.searchComments
        ? `${trimmedQuery} in:title,body,comments`
        : trimmedQuery
    );
  }

  const communityPreset = filters.communitySlug
    ? COMMUNITY_QUERY_MAP[filters.communitySlug]
    : undefined;

  const effectiveLang = filters.language?.trim() || communityPreset?.lang;
  if (effectiveLang) {
    tokens.push(`language:"${effectiveLang}"`);
  }

  if (communityPreset?.topic && !trimmedQuery) {
    tokens.push(communityPreset.topic);
  }

  const repoOrOrg = filters.repoOrOrg?.trim();
  if (repoOrOrg) {
    tokens.push(repoOrOrg.includes("/") ? `repo:${repoOrOrg}` : `org:${repoOrOrg}`);
  }

  if (filters.label?.trim()) {
    tokens.push(`label:"${filters.label.trim()}"`);
  } else if (filters.difficulty === "beginner") {
    tokens.push(`label:"good first issue"`);
  } else if (filters.difficulty === "intermediate") {
    tokens.push(`label:"help wanted"`);
  }

  if (filters.assignment === "unassigned") {
    tokens.push("no:assignee");
  } else if (filters.assignment === "assigned") {
    tokens.push("assigned:*");
  }

  if (
    !trimmedQuery &&
    !repoOrOrg &&
    !filters.label &&
    (!filters.difficulty || filters.difficulty === "any")
  ) {
    tokens.push(`label:"good first issue","help wanted"`);
  }

  const q = tokens.join(" ");

  try {
    const { data } = await octokit.rest.search.issuesAndPullRequests({
      q,
      sort: filters.sort ?? "updated",
      order: "desc",
      per_page: 12,
      page: filters.page ?? 1,
    });

    const rawItems = data.items.filter((item) => !item.pull_request);

    const items: DiscoveredIssueItem[] = await Promise.all(
      rawItems.map(async (item, index) => {
        const repoUrlParts = item.repository_url.split("/");
        const owner = repoUrlParts[repoUrlParts.length - 2] ?? "";
        const repo = repoUrlParts[repoUrlParts.length - 1] ?? "";
        const repoFullName = `${owner}/${repo}`;
        const labelObjs = (item.labels ?? [])
          .map((l) =>
            typeof l === "string"
              ? { name: l, color: "666666" }
              : { name: l.name ?? "", color: l.color ?? "666666" }
          )
          .filter((l) => l.name.length > 0);
        const labelNames = labelObjs.map((l) => l.name);
        const assignees = (item.assignees ?? []).map((a) => a.login);

        let matchedCommentSnippet: string | null = null;
        if (
          item.comments > 0 &&
          index < 6 &&
          (filters.searchComments || trimmedQuery)
        ) {
          try {
            const { data: comments } = await octokit.rest.issues.listComments({
              owner,
              repo,
              issue_number: item.number,
              per_page: 10,
            });
            const lowerQ = trimmedQuery?.toLowerCase();
            const matched = lowerQ
              ? comments.find((c) => c.body?.toLowerCase().includes(lowerQ))
              : comments[comments.length - 1];
            const chosen = matched ?? comments[comments.length - 1];
            if (chosen?.body) {
              const cleanBody = chosen.body.replace(/\s+/g, " ").trim();
              matchedCommentSnippet = `@${chosen.user?.login ?? "user"}: ${cleanBody.slice(0, 160)}${cleanBody.length > 160 ? "..." : ""}`;
            }
          } catch {
            // Skip comment preview on per-item fetch error
          }
        }

        const bodyClean = (item.body ?? "").replace(/\s+/g, " ").trim();

        return {
          id: item.id,
          number: item.number,
          title: item.title,
          bodyExcerpt:
            bodyClean.length > 180
              ? `${bodyClean.slice(0, 180)}...`
              : bodyClean || "No description provided on GitHub.",
          repoFullName,
          owner,
          repo,
          state: item.state,
          labels: labelObjs.slice(0, 4),
          assignees,
          commentsCount: item.comments,
          matchedCommentSnippet,
          htmlUrl: item.html_url,
          createdAt: item.created_at,
          updatedAt: item.updated_at,
          difficultySignal: classifyDifficultySignal(labelNames),
          uncertaintyNote: buildUncertaintyNote(assignees, item.comments),
          associatedCommunitySlug: inferCommunitySlug(
            `${item.title} ${repoFullName}`,
            labelNames,
            filters.communitySlug
          ),
        };
      })
    );

    return {
      items,
      totalCount: data.total_count,
    };
  } catch (err) {
    return {
      items: [],
      totalCount: 0,
      error:
        err instanceof Error
          ? err.message
          : "GitHub search is temporarily rate-limited or unavailable.",
    };
  }
}

export async function discoverGitHubOrgsAndRepos(params: {
  query?: string;
  language?: string;
  program?: "all" | "programs" | "beginner";
}): Promise<{ items: DiscoveredOrgRepoItem[]; error?: string }> {
  const octokit = createGithubClient();
  const tokens: string[] = [];

  if (params.query?.trim()) {
    tokens.push(params.query.trim());
  } else if (params.program === "programs") {
    tokens.push("gsoc OR hacktoberfest OR good-first-issues");
  } else if (params.program === "beginner") {
    tokens.push("good-first-issues:>10");
  } else {
    tokens.push("good-first-issues:>5");
  }

  if (params.language?.trim()) {
    tokens.push(`language:"${params.language.trim()}"`);
  }

  tokens.push("archived:false");

  try {
    const { data } = await octokit.rest.search.repos({
      q: tokens.join(" "),
      sort: "updated",
      order: "desc",
      per_page: 12,
    });

    const items: DiscoveredOrgRepoItem[] = data.items.map((r) => {
      const topics = r.topics ?? [];
      const programHighlight = topics.some((t) =>
        ["gsoc", "google-summer-of-code", "mlh", "hacktoberfest"].includes(
          t.toLowerCase()
        )
      )
        ? "Program / Community Tag"
        : r.open_issues_count > 10
          ? "Active Open Issues"
          : null;

      return {
        fullName: r.full_name,
        owner: r.owner?.login ?? r.full_name.split("/")[0] ?? "",
        name: r.name,
        description:
          r.description ?? "Public open-source repository on GitHub.",
        language: r.language ?? null,
        stars: r.stargazers_count,
        openIssuesCount: r.open_issues_count,
        topics: topics.slice(0, 4),
        htmlUrl: r.html_url,
        programHighlight,
        associatedCommunitySlug: inferCommunitySlug(
          `${r.full_name} ${r.description ?? ""} ${r.language ?? ""}`,
          topics
        ),
      };
    });

    return { items };
  } catch (err) {
    return {
      items: [],
      error:
        err instanceof Error
          ? err.message
          : "Unable to query GitHub repositories right now.",
    };
  }
}

export async function discoverGitHubOrganizations(params: {
  query?: string;
  language?: string;
  program?: "all" | "programs" | "beginner";
}): Promise<{ items: DiscoveredOrganizationItem[]; error?: string }> {
  const octokit = createGithubClient();
  const qParts: string[] = ["type:org"];

  if (params.query?.trim()) {
    qParts.push(params.query.trim());
  } else if (params.program === "programs") {
    qParts.push("open source foundation OR gsoc OR mlh");
  } else if (params.language?.trim()) {
    qParts.push(params.language.trim());
  } else {
    qParts.push("open source");
  }

  if (params.language?.trim() && params.query?.trim()) {
    qParts.push(params.language.trim());
  }

  try {
    const { data } = await octokit.rest.search.users({
      q: qParts.join(" "),
      sort: "repositories",
      order: "desc",
      per_page: 9,
    });

    const orgDetails = await Promise.all(
      data.items.map(async (item) => {
        try {
          const { data: org } = await octokit.rest.orgs.get({
            org: item.login,
          });
          return {
            login: org.login,
            name: org.name?.trim() || org.login,
            description:
              org.description?.trim() ||
              "Public open-source organization on GitHub.",
            avatarUrl: org.avatar_url ?? item.avatar_url ?? null,
            publicRepos: org.public_repos ?? 0,
            blog: org.blog?.trim() || null,
            location: org.location?.trim() || null,
            htmlUrl: org.html_url,
            matchTag: params.language?.trim()
              ? `${params.language.trim()} Ecosystem`
              : params.program === "programs"
                ? "OSS Foundation / Program"
                : "GitHub Organization",
          } satisfies DiscoveredOrganizationItem;
        } catch {
          return {
            login: item.login,
            name: item.login,
            description: "Public open-source organization on GitHub.",
            avatarUrl: item.avatar_url ?? null,
            publicRepos: 0,
            blog: null,
            location: null,
            htmlUrl: item.html_url,
            matchTag: "GitHub Organization",
          } satisfies DiscoveredOrganizationItem;
        }
      })
    );

    return { items: orgDetails };
  } catch (err) {
    return {
      items: [],
      error:
        err instanceof Error
          ? err.message
          : "Unable to query GitHub organizations right now.",
    };
  }
}

export async function getGitHubIssueDetail(
  owner: string,
  repo: string,
  issueNumber: number
): Promise<IssueDetailData | null> {
  const octokit = createGithubClient();

  try {
    const [issueRes, commentsRes, repoContext] = await Promise.all([
      octokit.rest.issues.get({ owner, repo, issue_number: issueNumber }),
      octokit.rest.issues.listComments({
        owner,
        repo,
        issue_number: issueNumber,
        per_page: 25,
      }),
      getRepoContext(owner, repo),
    ]);

    const issue = issueRes.data;
    if (issue.pull_request) {
      return null;
    }

    let linkedPullRequests: LinkedPullRequestItem[] = [];
    try {
      const gqlRes = await octokit.graphql<{
        repository?: {
          issue?: {
            timelineItems?: {
              nodes?: Array<{
                source?: {
                  __typename?: string;
                  number?: number;
                  title?: string;
                  state?: string;
                  merged?: boolean;
                  url?: string;
                  author?: { login?: string } | null;
                };
                subject?: {
                  __typename?: string;
                  number?: number;
                  title?: string;
                  state?: string;
                  merged?: boolean;
                  url?: string;
                  author?: { login?: string } | null;
                };
              }>;
            };
          };
        };
      }>(
        `
          query($owner: String!, $repo: String!, $number: Int!) {
            repository(owner: $owner, name: $repo) {
              issue(number: $number) {
                timelineItems(first: 20, itemTypes: [CROSS_REFERENCED_EVENT, CONNECTED_EVENT]) {
                  nodes {
                    ... on CrossReferencedEvent {
                      source {
                        __typename
                        ... on PullRequest {
                          number
                          title
                          state
                          merged
                          url
                          author { login }
                        }
                      }
                    }
                    ... on ConnectedEvent {
                      subject {
                        __typename
                        ... on PullRequest {
                          number
                          title
                          state
                          merged
                          url
                          author { login }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        `,
        { owner, repo, number: issueNumber }
      );

      const nodes = gqlRes.repository?.issue?.timelineItems?.nodes ?? [];
      const seenUrls = new Set<string>();
      for (const node of nodes) {
        const pr = node.source ?? node.subject;
        if (
          pr &&
          pr.__typename === "PullRequest" &&
          pr.url &&
          !seenUrls.has(pr.url)
        ) {
          seenUrls.add(pr.url);
          linkedPullRequests.push({
            number: pr.number ?? 0,
            title: pr.title ?? "Linked Pull Request",
            state: pr.state ?? "OPEN",
            merged: Boolean(pr.merged),
            url: pr.url,
            authorLogin: pr.author?.login ?? null,
          });
        }
      }
    } catch {
      linkedPullRequests = [];
    }

    const labelObjs = (issue.labels ?? [])
      .map((l) =>
        typeof l === "string"
          ? { name: l, color: "666666" }
          : { name: l.name ?? "", color: l.color ?? "666666" }
      )
      .filter((l) => l.name.length > 0);
    const labelNames = labelObjs.map((l) => l.name);
    const assignees = (issue.assignees ?? []).map((a) => a.login);

    const commSlug = inferCommunitySlug(
      `${issue.title} ${owner}/${repo} ${repoContext?.language ?? ""}`,
      labelNames
    );
    const commObj = INTEREST_AREAS.find((c) => c.slug === commSlug) ?? null;

    let uncertaintyNote = buildUncertaintyNote(assignees, issue.comments);
    if (linkedPullRequests.length > 0) {
      uncertaintyNote = `Detected ${linkedPullRequests.length} linked or cross-referenced pull request(s). Check their status before duplicating effort.`;
    }

    return {
      owner,
      repo,
      repoFullName: `${owner}/${repo}`,
      number: issue.number,
      title: issue.title,
      body: issue.body ?? "No description provided on GitHub.",
      state: issue.state,
      authorLogin: issue.user?.login ?? "unknown",
      labels: labelObjs,
      assignees,
      commentsCount: issue.comments,
      comments: commentsRes.data.map((c) => ({
        id: c.id,
        authorLogin: c.user?.login ?? "unknown",
        authorAssociation: c.author_association ?? "NONE",
        body: c.body ?? "",
        createdAt: c.created_at,
        htmlUrl: c.html_url,
      })),
      linkedPullRequests,
      htmlUrl: issue.html_url,
      createdAt: issue.created_at,
      updatedAt: issue.updated_at,
      associatedCommunity: commObj
        ? { slug: commObj.slug, name: commObj.name }
        : null,
      uncertaintyNote,
      repoContext,
    };
  } catch {
    return null;
  }
}
