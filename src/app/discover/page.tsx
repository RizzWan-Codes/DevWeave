import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { AppShell } from "@/components/AppShell";
import { Navbar } from "@/components/Navbar";
import { DiscoverClient } from "@/components/DiscoverClient";
import { getSessionUser } from "@/lib/auth/session";
import { ensureProfileForAuthUser } from "@/lib/profile";
import { searchGitHubIssues } from "@/lib/github/discovery";

async function DiscoverContent() {
  await connection();
  const [user, initialSearch] = await Promise.all([
    getSessionUser(),
    searchGitHubIssues({
      difficulty: "beginner",
      sort: "updated",
    }),
  ]);
  const profile = user ? await ensureProfileForAuthUser(user) : null;

  const client = (
    <DiscoverClient
      initialIssues={initialSearch.items}
      initialTotalCount={initialSearch.totalCount}
      initialError={initialSearch.error}
      userSkills={profile?.skills ?? []}
      userInterests={profile?.interests ?? []}
    />
  );

  if (profile) {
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
        heading="GitHub Discovery Engine"
        subheading="Search open-source issues, maintainer comments, repositories, and organizations."
      >
        {client}
      </AppShell>
    );
  }

  return (
    <div className="min-h-screen bg-bg text-ink flex flex-col">
      <Navbar activePath="/discover" />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10 sm:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-accent">
              Live GitHub Discovery
            </p>
            <h1 className="mt-1.5 font-display text-3xl font-semibold text-ink">
              Explore Open-Source Issues &amp; Repos
            </h1>
          </div>
          <Link
            href="/login?mode=signup"
            className="brutal-btn inline-flex items-center bg-accent px-5 py-2.5 text-sm font-semibold text-accent-ink"
          >
            Sign up to match your stack
          </Link>
        </div>
        {client}
      </main>
    </div>
  );
}

export default function DiscoverPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-bg p-8 animate-pulse">
          <div className="mx-auto max-w-6xl space-y-6">
            <div className="bento-card h-36" />
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="bento-card h-56" />
              <div className="bento-card h-56" />
            </div>
          </div>
        </div>
      }
    >
      <DiscoverContent />
    </Suspense>
  );
}
