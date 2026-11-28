import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import {
  ArrowLeft,
  Building2,
  FolderGit2,
  GitMerge,
  GitPullRequest,
  ShieldCheck,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PrVerifierPanel } from "@/components/PrVerifierPanel";
import { getSessionUser } from "@/lib/auth/session";
import { ensureProfileForAuthUser } from "@/lib/profile";
import {
  autoSyncUserGithubPullRequests,
  listUserTrackedPullRequests,
} from "@/lib/github/verify-pr";

async function ContributionsContent() {
  await connection();
  const user = await getSessionUser();
  if (!user) {
    redirect("/login?next=/contributions");
  }

  let profile = await ensureProfileForAuthUser(user);
  if (!profile || !profile.onboardingCompleted) {
    redirect("/onboarding");
  }

  if (profile.githubUsername) {
    const synced = await autoSyncUserGithubPullRequests(profile.id);
    if (synced) {
      profile = (await ensureProfileForAuthUser(user)) ?? profile;
    }
  }

  const trackedPullRequests = await listUserTrackedPullRequests(profile.id);

  const uniqueOrgs = new Set(
    trackedPullRequests.map(
      (pr) => pr.orgLogin || pr.repoFullName.split("/")[0] || "unknown"
    )
  );
  const uniqueRepos = new Set(trackedPullRequests.map((pr) => pr.repoFullName));
  const mergedCount = trackedPullRequests.filter(
    (pr) => pr.status === "MERGED"
  ).length;
  const openCount = trackedPullRequests.filter(
    (pr) => pr.status === "OPEN"
  ).length;
  const verifiedCount = trackedPullRequests.filter(
    (pr) => pr.status === "MERGED" || pr.reviewState === "APPROVED"
  ).length;

  return (
    <AppShell
      user={{
        id: profile.id,
        displayName: profile.displayName,
        email: profile.email,
        avatarUrl: profile.avatarUrl,
        level: profile.level,
        xp: profile.xp,
        coins: profile.coins,
        hideIdentity: profile.hideIdentity,
        githubUsername: profile.githubUsername,
      }}
      heading="Pull Requests & Contributions"
      subheading="Complete breakdown of every organization, repository, linked issue, verifier, and merged PR."
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-muted hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Overview
          </Link>
          <Link
            href="/discover"
            className="font-mono text-xs font-semibold text-accent hover:underline"
          >
            Find More Open-Source Issues →
          </Link>
        </div>

        {/* Summary Bento Cards */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="bento-card p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Total PRs
              </span>
              <GitPullRequest className="h-4 w-4 text-[#4f8ef7]" />
            </div>
            <div className="mt-4">
              <p className="font-display text-3xl font-bold tabular-nums text-ink">
                {trackedPullRequests.length}
              </p>
              <p className="mt-1 text-[11px] text-ink-muted">
                {openCount} open · {mergedCount} merged
              </p>
            </div>
          </div>

          <div className="bento-card bento-tone-emerald p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                Maintainer Verified
              </span>
              <ShieldCheck className="h-4 w-4 text-accent-emerald" />
            </div>
            <div className="mt-4">
              <p className="font-display text-3xl font-bold tabular-nums text-accent-emerald">
                {verifiedCount}
              </p>
              <p className="mt-1 text-[11px] text-ink-secondary">
                Approved or merged on GitHub
              </p>
            </div>
          </div>

          <div className="bento-card bento-tone-lime p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                Merged PRs
              </span>
              <GitMerge className="h-4 w-4 text-accent" />
            </div>
            <div className="mt-4">
              <p className="font-display text-3xl font-bold tabular-nums text-ink">
                {mergedCount}
              </p>
              <p className="mt-1 text-[11px] text-ink-secondary">
                Profile total: {profile.prsMergedCount}
              </p>
            </div>
          </div>

          <div className="bento-card bento-tone-cobalt p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                Reach
              </span>
              <Building2 className="h-4 w-4 text-[#8cb8ff]" />
            </div>
            <div className="mt-4 flex items-baseline gap-4">
              <div>
                <p className="font-display text-2xl font-bold tabular-nums text-ink">
                  {uniqueOrgs.size}
                </p>
                <p className="font-mono text-[10px] text-ink-muted">Orgs</p>
              </div>
              <div className="flex items-center gap-1.5">
                <FolderGit2 className="h-3.5 w-3.5 text-accent-warm" />
                <div>
                  <p className="font-display text-2xl font-bold tabular-nums text-ink">
                    {uniqueRepos.size}
                  </p>
                  <p className="font-mono text-[10px] text-ink-muted">Repos</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full Detailed PR Tracker */}
        <PrVerifierPanel
          initialPullRequests={trackedPullRequests}
          githubUsername={profile.githubUsername}
          title="All Tracked Pull Requests"
        />
      </div>
    </AppShell>
  );
}

export default function ContributionsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-bg p-8 animate-pulse">
          <div className="mx-auto max-w-6xl space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="bento-card h-36" />
              <div className="bento-card h-36" />
              <div className="bento-card h-36" />
              <div className="bento-card h-36" />
            </div>
            <div className="bento-card h-96" />
          </div>
        </div>
      }
    >
      <ContributionsContent />
    </Suspense>
  );
}
