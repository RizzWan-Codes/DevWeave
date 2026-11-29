import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowUpRight, BookOpen, Compass, Terminal, Users } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  CoinEmblem,
  GrowthSparkEmblem,
  GuildOrbitEmblem,
  PrivacyShieldEmblem,
} from "@/components/AppIcons";
import { TickMeter } from "@/components/TickMeter";
import { JoinCommunityButton } from "@/components/JoinCommunityButton";
import { FollowButton } from "@/components/FollowButton";
import { PrVerifierPanel } from "@/components/PrVerifierPanel";
import { getSessionUser } from "@/lib/auth/session";
import { ensureProfileForAuthUser } from "@/lib/profile";
import { buildPersonalizedRecommendations } from "@/lib/catalog";
import { getDailyCodeCraftersChallenges } from "@/lib/learning/codecrafters";
import { getNextLevelProgress } from "@/lib/gamification";
import {
  autoSyncUserGithubPullRequests,
  listUserTrackedPullRequests,
} from "@/lib/github/verify-pr";
import {
  listCommunitiesWithStats,
  listDiscoverableContributors,
} from "@/lib/communities";

async function DashboardWorkspace() {
  await connection();
  const user = await getSessionUser();
  if (!user) {
    redirect("/login?next=/dashboard");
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

  const [communities, discoverableContributors, trackedPullRequests] =
    await Promise.all([
      listCommunitiesWithStats(profile.id),
      listDiscoverableContributors(profile.id),
      listUserTrackedPullRequests(profile.id),
    ]);

  const joinedCommunities = communities.filter((c) => c.isJoined);
  const recommendations = buildPersonalizedRecommendations({
    skills: profile.skills,
    interests: profile.interests,
    experienceLevel: profile.experienceLevel,
  });

  const dailyChallenges = getDailyCodeCraftersChallenges({
    userId: profile.id,
    skills: profile.skills,
    interests: profile.interests,
    bootdevTracks: recommendations.learningResources,
  });

  const recommendedSlugs = new Set(
    recommendations.communities.map((c) => c.slug)
  );
  const suggestedCommunities = communities
    .filter((c) => recommendedSlugs.has(c.slug) || !c.isJoined)
    .slice(0, 4);

  const levelProgress = getNextLevelProgress(profile.xp);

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
      subheading="Your communities, active skills, and contributor network in one workspace."
    >
      {/* Top 4 Vibrant Bento Metric Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="bento-card bento-tone-lime p-5 flex flex-col justify-between min-h-[168px]">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
              Progression
            </span>
            <GrowthSparkEmblem className="h-7 w-7" />
          </div>
          <div>
            <p className="font-display text-3xl font-bold tabular-nums text-ink">
              {profile.xp} <span className="text-sm font-medium text-ink-secondary">XP</span>
            </p>
            <p className="mt-1 text-xs text-ink-secondary">
              {levelProgress.current.name}
              {levelProgress.next ? ` · Next: ${levelProgress.next.name}` : ""}
            </p>
          </div>
        </div>

        <div className="bento-card bento-tone-warm p-5 flex flex-col justify-between min-h-[168px]">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
              Hint Runway
            </span>
            <CoinEmblem className="h-7 w-7" />
          </div>
          <div>
            <div className="flex items-baseline justify-between">
              <p className="font-display text-3xl font-bold tabular-nums text-ink">
                {profile.coins}
              </p>
              <span className="font-mono text-[11px] text-accent-warm">
                1st hint free
              </span>
            </div>
            <TickMeter
              total={22}
              filled={Math.max(5, Math.round((levelProgress.progressPercent / 100) * 22))}
              tone="warm"
              className="mt-3"
            />
          </div>
        </div>

        <Link
          href="/contributions"
          className="bento-card bento-tone-emerald p-5 flex flex-col justify-between min-h-[168px] transition-colors hover:border-accent-emerald group"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
              Contributions
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="font-mono text-[10px] font-semibold text-accent-emerald opacity-80 group-hover:opacity-100">
                View PRs →
              </span>
              <PrivacyShieldEmblem className="h-7 w-7" />
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 pt-2">
            <div>
              <p className="font-display text-2xl font-bold tabular-nums text-ink">
                {profile.prsRaisedCount}
              </p>
              <p className="font-mono text-[10px] text-ink-muted">Raised</p>
            </div>
            <div>
              <p className="font-display text-2xl font-bold tabular-nums text-accent-emerald">
                {profile.prsMergedCount}
              </p>
              <p className="font-mono text-[10px] text-ink-muted">Merged</p>
            </div>
            <div>
              <p className="font-display text-2xl font-bold tabular-nums text-ink">
                {profile.successfulContributionsCount}
              </p>
              <p className="font-mono text-[10px] text-ink-muted">Verified</p>
            </div>
          </div>
        </Link>

        <div className="bento-card bento-tone-cobalt p-5 flex flex-col justify-between min-h-[168px]">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
              Guilds Joined
            </span>
            <GuildOrbitEmblem className="h-7 w-7" />
          </div>
          <div>
            <div className="flex items-baseline justify-between">
              <p className="font-display text-3xl font-bold tabular-nums text-ink">
                {joinedCommunities.length}
              </p>
              <Link
                href="/communities"
                className="font-mono text-[11px] font-semibold text-[#8cb8ff] hover:underline"
              >
                Browse all →
              </Link>
            </div>
            <p className="mt-1 text-xs text-ink-secondary">
              {profile.skills.slice(0, 3).join(" · ")}
            </p>
          </div>
        </div>
      </div>

      {/* Main Bento Grid */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Left 7 Columns: Joined Communities + Recommended Communities + Repos */}
        <div className="lg:col-span-7 space-y-6">
          {/* Your Communities */}
          <section className="bento-card p-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Users className="h-4 w-4 text-[#4f8ef7]" />
                <h2 className="font-display text-lg font-semibold text-ink">
                  Your Communities
                </h2>
              </div>
              <Link
                href="/communities"
                className="font-mono text-xs font-semibold text-accent hover:underline"
              >
                Explore all 14 →
              </Link>
            </div>

            {joinedCommunities.length === 0 ? (
              <p className="mt-3 text-xs text-ink-secondary">
                You haven&apos;t joined any communities yet. Join one below to
                explore feeds, Q&amp;A, and member directories.
              </p>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {joinedCommunities.map((comm) => (
                  <Link
                    key={comm.id}
                    href={`/communities/${comm.slug}`}
                    className="rounded-xl border border-border-strong bg-surface-subtle p-4 transition-colors hover:border-accent"
                    style={{
                      background: `radial-gradient(120% 90% at 90% 0%, color-mix(in srgb, ${comm.accentHex} 14%, transparent), var(--theme-surface-subtle) 65%)`,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-semibold text-ink">
                        {comm.name}
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-ink-muted" />
                    </div>
                    <p className="mt-1 text-[11px] text-ink-secondary line-clamp-2">
                      {comm.tagline}
                    </p>
                    <p className="mt-2 font-mono text-[10px] text-ink-muted">
                      {comm.memberCount} members · {comm.postCount} posts
                    </p>
                  </Link>
                ))}
              </div>
            )}

            {/* Recommended to Join */}
            <div className="mt-6 border-t border-border pt-5">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Recommended For Your Stack
              </p>
              <div className="mt-3 space-y-2.5">
                {suggestedCommunities.map((comm) => (
                  <div
                    key={comm.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-subtle px-4 py-3"
                  >
                    <Link
                      href={`/communities/${comm.slug}`}
                      className="min-w-0 flex-1"
                    >
                      <p className="font-display text-sm font-semibold text-ink hover:text-accent">
                        {comm.name}
                      </p>
                      <p className="truncate text-[11px] text-ink-muted">
                        {comm.tagline}
                      </p>
                    </Link>
                    <JoinCommunityButton
                      communityId={comm.id}
                      initialJoined={comm.isJoined}
                      isAuthenticated
                      compact
                    />
                  </div>
                ))}
              </div>
            </div>
          </section>

          <PrVerifierPanel
            initialPullRequests={trackedPullRequests}
            githubUsername={profile.githubUsername}
          />

          {/* Starter Repositories */}
          <section className="bento-card p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Compass className="h-4 w-4 text-accent-warm" />
                <h2 className="font-display text-lg font-semibold text-ink">
                  Matched Repositories
                </h2>
              </div>
              <Link
                href="/discover"
                className="font-mono text-xs font-semibold text-accent-warm hover:underline"
              >
                Live Issue Search →
              </Link>
            </div>

            <div className="mt-4 space-y-3">
              {recommendations.repositories.map((repo) => (
                <a
                  key={repo.fullName}
                  href={`https://github.com/${repo.fullName}`}
                  target="_blank"
                  rel="noreferrer"
                  className="block rounded-xl border border-border bg-surface-subtle p-4 transition-colors hover:border-accent-warm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-ink">
                      {repo.fullName}
                    </span>
                    <span className="rounded-md bg-accent-warm/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-accent-warm">
                      {repo.language}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-ink-secondary">
                    {repo.summary}
                  </p>
                  <p className="mt-1.5 font-mono text-[10px] text-ink-muted">
                    {repo.matchReason}
                  </p>
                </a>
              ))}
            </div>
          </section>
        </div>

        {/* Right 5 Columns: Contributors to Follow + Boot.dev */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bento-card p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-ink">
                Contributors to Follow
              </h2>
              <span className="font-mono text-[10px] uppercase tracking-wider text-accent-emerald">
                Active Mentors
              </span>
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              Connect with real builders sharing guides and helping peers.
            </p>

            <div className="mt-4 space-y-3">
              {discoverableContributors.length === 0 ? (
                <div className="rounded-xl border border-border bg-surface-subtle p-4 text-xs text-ink-secondary">
                  No other public contributors yet. Once fellow developers sign
                  up with public profiles, they will appear here to follow.
                </div>
              ) : (
                discoverableContributors.map((person) => (
                  <div
                    key={person.id}
                    className="rounded-xl border border-border bg-surface-subtle p-4 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <Link
                        href={person.author.profileHref ?? "#"}
                        className="font-display text-sm font-semibold text-ink hover:text-accent"
                      >
                        {person.author.displayName}
                      </Link>
                      <p className="mt-0.5 font-mono text-[10px] text-accent-emerald">
                        {person.author.level} · {person.prsMergedCount} merged PRs
                      </p>
                      {person.bio && (
                        <p className="mt-1.5 text-xs text-ink-secondary line-clamp-2">
                          {person.bio}
                        </p>
                      )}
                      <div className="mt-2 flex flex-wrap gap-1">
                        {person.skills.map((skill) => (
                          <span
                            key={skill}
                            className="rounded border border-border bg-bg px-2 py-0.5 font-mono text-[10px] text-ink-muted"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                    <FollowButton
                      targetUserId={person.id}
                      initialFollowing={person.isFollowing}
                      isAuthenticated
                      compact
                    />
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="bento-card bento-tone-emerald p-6">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                Boot.dev Starter Tracks
              </span>
              <BookOpen className="h-4 w-4 text-accent-emerald" />
            </div>

            <div className="mt-4 space-y-2.5">
              {recommendations.learningResources.map((res) => (
                <a
                  key={res.title}
                  href={res.url}
                  target="_blank"
                  rel="noreferrer"
                  className="block rounded-xl border border-border-strong/70 bg-bg/65 p-3.5 transition-colors hover:border-accent-emerald"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink">
                      {res.title}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-accent-emerald" />
                  </div>
                  <p className="mt-1 text-[11px] text-ink-secondary">
                    {res.focus}
                  </p>
                </a>
              ))}
            </div>
          </section>

          {/* Daily CodeCrafters Challenges (70% Stack / 30% Boot.dev) */}
          <section className="bento-card bento-tone-cobalt p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Terminal className="h-4 w-4 text-[#8cb8ff]" />
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                  Daily CodeCrafters Challenges
                </span>
              </div>
              <span className="rounded-md border border-[#4f8ef7]/35 bg-[#4f8ef7]/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#8cb8ff]">
                70% Stack · 30% Boot.dev
              </span>
            </div>
            <p className="mt-1.5 text-xs text-ink-secondary">
              Fresh daily builds rotating around your profile stack and new
              Boot.dev learning concepts.
            </p>

            <div className="mt-4 space-y-2.5">
              {dailyChallenges.map((challenge) => (
                <a
                  key={challenge.id}
                  href={challenge.url}
                  target="_blank"
                  rel="noreferrer"
                  className="block rounded-xl border border-border-strong/70 bg-bg/65 p-3.5 transition-colors hover:border-[#4f8ef7]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink">
                      {challenge.title}
                    </span>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="rounded border border-border-strong bg-surface-subtle px-1.5 py-0.5 font-mono text-[9px] font-semibold text-ink-secondary">
                        {challenge.targetLanguage}
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-[#8cb8ff]" />
                    </div>
                  </div>
                  <p className="mt-1 text-[11px] text-ink-secondary">
                    {challenge.summary}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 font-mono text-[10px]">
                    <span
                      className={
                        challenge.source === "bootdev"
                          ? "text-accent-emerald"
                          : "text-[#8cb8ff]"
                      }
                    >
                      {challenge.sourceLabel}
                    </span>
                    <span className="text-ink-muted truncate">
                      {challenge.matchReason}
                    </span>
                  </div>
                </a>
              ))}
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-bg p-8 animate-pulse">
          <div className="mx-auto max-w-6xl space-y-6">
            <div className="h-12 w-64 rounded-xl bg-surface" />
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="bento-card h-40" />
              <div className="bento-card h-40" />
              <div className="bento-card h-40" />
              <div className="bento-card h-40" />
            </div>
          </div>
        </div>
      }
    >
      <DashboardWorkspace />
    </Suspense>
  );
}
