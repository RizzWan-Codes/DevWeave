import "server-only";
import { Octokit } from "octokit";
import { getAdminDb } from "@/lib/firebase/admin";

export function isGithubTokenConfigured(): boolean {
  const token = process.env.GITHUB_TOKEN ?? "";
  return token.length > 10 && !token.includes("YOUR_GITHUB_PERSONAL_ACCESS_TOKEN");
}

export function createGithubClient(): Octokit {
  return new Octokit({
    auth: isGithubTokenConfigured() ? process.env.GITHUB_TOKEN : undefined,
    userAgent: "DevWeave/1.0",
  });
}

export interface RepoContextData {
  repoFullName: string;
  description: string | null;
  language: string | null;
  defaultBranch: string;
  stars: number;
  openIssuesCount: number;
  topics: string[];
  readmeExcerpt: string | null;
  contributingExcerpt: string | null;
  treePaths: string[];
  htmlUrl: string;
  fetchedAt: string;
}

const CACHE_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

function decodeBase64Content(encoded: string): string {
  return Buffer.from(encoded, "base64").toString("utf-8");
}

function truncateText(text: string, maxChars: number): string {
  const clean = text.trim();
  if (clean.length <= maxChars) return clean;
  return `${clean.slice(0, maxChars)}\n\n... (truncated)`;
}

export async function getRepoContext(
  owner: string,
  repo: string
): Promise<RepoContextData | null> {
  const docId = `${owner}__${repo}`.toLowerCase();
  const db = getAdminDb();

  if (db) {
    const cachedSnap = await db.collection("cachedRepoContexts").doc(docId).get();
    if (cachedSnap.exists) {
      const cached = cachedSnap.data() as RepoContextData;
      const ageMs = Date.now() - Date.parse(cached.fetchedAt);
      if (!Number.isNaN(ageMs) && ageMs < CACHE_TTL_MS) {
        return cached;
      }
    }
  }

  const octokit = createGithubClient();

  try {
    const { data: repoData } = await octokit.rest.repos.get({ owner, repo });
    const defaultBranch = repoData.default_branch || "main";

    const [readmeRes, contributingRes, treeRes] = await Promise.allSettled([
      octokit.rest.repos.getReadme({ owner, repo }),
      octokit.rest.repos.getContent({ owner, repo, path: "CONTRIBUTING.md" }),
      octokit.rest.git.getTree({
        owner,
        repo,
        tree_sha: defaultBranch,
        recursive: "1",
      }),
    ]);

    let readmeExcerpt: string | null = null;
    if (
      readmeRes.status === "fulfilled" &&
      "content" in readmeRes.value.data &&
      typeof readmeRes.value.data.content === "string"
    ) {
      readmeExcerpt = truncateText(
        decodeBase64Content(readmeRes.value.data.content),
        2200
      );
    }

    let contributingExcerpt: string | null = null;
    if (
      contributingRes.status === "fulfilled" &&
      !Array.isArray(contributingRes.value.data) &&
      "content" in contributingRes.value.data &&
      typeof contributingRes.value.data.content === "string"
    ) {
      contributingExcerpt = truncateText(
        decodeBase64Content(contributingRes.value.data.content),
        2400
      );
    }

    let treePaths: string[] = [];
    if (treeRes.status === "fulfilled") {
      treePaths = (treeRes.value.data.tree ?? [])
        .filter((item) => item.path && !item.path.startsWith(".git/"))
        .slice(0, 60)
        .map((item) => `${item.type === "tree" ? "[dir] " : ""}${item.path}`);
    }

    const context: RepoContextData = {
      repoFullName: repoData.full_name,
      description: repoData.description ?? null,
      language: repoData.language ?? null,
      defaultBranch,
      stars: repoData.stargazers_count,
      openIssuesCount: repoData.open_issues_count,
      topics: repoData.topics ?? [],
      readmeExcerpt,
      contributingExcerpt,
      treePaths,
      htmlUrl: repoData.html_url,
      fetchedAt: new Date().toISOString(),
    };

    if (db) {
      await db
        .collection("cachedRepoContexts")
        .doc(docId)
        .set(context, { merge: true });
    }

    return context;
  } catch {
    return null;
  }
}
