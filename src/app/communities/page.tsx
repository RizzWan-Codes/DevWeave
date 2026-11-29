import { Suspense } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { Navbar } from "@/components/Navbar";
import { CommunitiesBrowser } from "@/components/CommunitiesBrowser";
import { getSessionUser } from "@/lib/auth/session";
import { ensureProfileForAuthUser } from "@/lib/profile";
import { listCommunitiesWithStats } from "@/lib/communities";

async function CommunitiesContent() {
  const user = await getSessionUser();
  const [profile, communities] = await Promise.all([
    user ? ensureProfileForAuthUser(user) : Promise.resolve(null),
    listCommunitiesWithStats(user?.uid ?? null),
  ]);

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
        heading="Developer Communities"
        subheading="Browse interest-based communities, join multiple guilds, and support fellow contributors."
      >
        <CommunitiesBrowser communities={communities} isAuthenticated />
      </AppShell>
    );
  }

  return (
    <div className="min-h-screen bg-bg text-ink flex flex-col">
      <Navbar activePath="/communities" />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10 sm:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-accent">
              Public Community Preview
            </p>
            <h1 className="mt-1.5 font-display text-3xl font-semibold text-ink">
              Developer Communities
            </h1>
            <p className="mt-1 text-sm text-ink-secondary">
              Explore feeds, Q&amp;A, and member directories before joining.
            </p>
          </div>
          <Link
            href="/login?mode=signup"
            className="brutal-btn inline-flex items-center bg-accent px-5 py-2.5 text-sm font-semibold text-accent-ink"
          >
            Join DevWeave
          </Link>
        </div>
        <CommunitiesBrowser communities={communities} isAuthenticated={false} />
      </main>
    </div>
  );
}

export default function CommunitiesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-bg p-8 animate-pulse">
          <div className="mx-auto max-w-6xl space-y-6">
            <div className="h-12 w-72 rounded-xl bg-surface" />
            <div className="grid gap-4 md:grid-cols-3">
              <div className="bento-card h-56" />
              <div className="bento-card h-56" />
              <div className="bento-card h-56" />
            </div>
          </div>
        </div>
      }
    >
      <CommunitiesContent />
    </Suspense>
  );
}
