import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import {
  ArrowUpRight,
  Coins,
  GitPullRequest,
  Settings,
  Shield,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Navbar } from "@/components/Navbar";
import { GitHubIcon } from "@/components/GitHubIcon";
import { FollowButton } from "@/components/FollowButton";
import { PrVerifierPanel } from "@/components/PrVerifierPanel";
import { TickMeter } from "@/components/TickMeter";
import {
  GrowthSparkEmblem,
  PrivacyShieldEmblem,
} from "@/components/AppIcons";
import { getSessionUser } from "@/lib/auth/session";
import { ensureProfileForAuthUser } from "@/lib/profile";
import { getContributorProfileView } from "@/lib/communities";
import { getNextLevelProgress } from "@/lib/gamification";
import {
  autoSyncUserGithubPullRequests,
  listUserTrackedPullRequests,
} from "@/lib/github/verify-pr";

interface ProfilePageProps {
  params: Promise<{ id: string }>;
}

async function ProfileContent({ params }: ProfilePageProps) {
  await connection();
  const { id } = await params;
  const sessionUser = await getSessionUser();
  let viewerProfile = sessionUser
    ? await ensureProfileForAuthUser(sessionUser)
    : null;

  if (viewerProfile?.id === id && viewerProfile.githubUsername) {
    const synced = await autoSyncUserGithubPullRequests(viewerProfile.id);
    if (synced && sessionUser) {
      viewerProfile = (await ensureProfileForAuthUser(sessionUser)) ?? viewerProfile;
    }
  }

  const data = await getContributorProfileView(id, viewerProfile?.id ?? null);
  if (!data) {
    notFound();
  }

  const trackedPullRequests = !data.isHiddenToViewer
    ? await listUserTrackedPullRequests(id)
    : [];

  const levelProgress = getNextLevelProgress(data.xp);
  const initials = data.displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  const body = (
    <div className="space-y-6">
      {data.isOwnProfile && viewerProfile?.hideIdentity && (
        <div className="rounded-2xl border border-accent-emerald/40 bg-accent-emerald/10 px-5 py-3.5 text-xs text-ink flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2">
            <Shield className="h-4 w-4 text-accent-emerald" />
            Public identity hiding is ON. Other contributors see you as{" "}
            <strong>Anonymous Contributor</strong> across feeds, Q&amp;A, and
            directories.
          </span>
          <Link
            href="/settings"
            className="font-mono font-semibold text-accent-emerald hover:underline"
          >
            Manage Privacy →
          </Link>
        </div>
      )}

      {/* Profile Header */}
      <section className="bento-card p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
          <div className="flex items-start gap-4">
            {data.avatarUrl && !data.isHiddenToViewer ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={data.avatarUrl}
                alt={data.displayName}
                className="h-16 w-16 rounded-2xl border border-border-strong object-cover"
              />
            ) : (
              <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl border border-accent-emerald/40 bg-accent-emerald/15 font-display text-xl font-bold text-accent-emerald">
                {data.isHiddenToViewer ? "AN" : initials || "DW"}
              </div>
            )}

            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-2xl font-semibold text-ink sm:text-3xl">
                  {data.displayName}
                </h1>
                <span className="rounded-lg border border-accent/40 bg-accent/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-accent">
                  {data.level}
                </span>
              </div>

              {data.githubUsername && (
                <a
                  href={`https://github.com/${data.githubUsername}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-flex items-center gap-1.5 font-mono text-xs text-ink-muted hover:text-ink"
                >
                  <GitHubIcon className="h-3.5 w-3.5" />
                  @{data.githubUsername}
                </a>
              )}

              {data.bio && (
                <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-ink-secondary">
                  {data.bio}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-ink-muted">
                <span>
                  <strong className="text-ink">{data.followersCount}</strong>{" "}
                  Followers
                </span>
                <span>
                  <strong className="text-ink">{data.followingCount}</strong>{" "}
                  Following
                </span>
                <span>Experience: {data.experienceLevel}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {data.isOwnProfile ? (
              <Link
                href="/settings"
                className="inline-flex items-center gap-2 rounded-xl border border-border-strong bg-surface-elevated px-4 py-2 font-mono text-xs font-semibold text-ink transition-colors hover:border-accent"
              >
                <Settings className="h-3.5 w-3.5" />
                Edit Profile &amp; Privacy
              </Link>
            ) : (
              !data.isHiddenToViewer && (
                <FollowButton
                  targetUserId={data.id}
                  initialFollowing={data.isFollowing}
                  isAuthenticated={Boolean(viewerProfile)}
                />
              )
            )}
          </div>
        </div>
      </section>

      {/* Verified Stats vs Progression Bento Row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="bento-card bento-tone-lime p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
              Platform XP
            </span>
            <GrowthSparkEmblem className="h-6 w-6" />
          </div>
          <div className="mt-4">
            <p className="font-display text-3xl font-bold tabular-nums text-ink">
              {data.xp}
            </p>
            <TickMeter
              total={20}
              filled={Math.max(4, Math.round((levelProgress.progressPercent / 100) * 20))}
              tone="accent"
              className="mt-3"
            />
          </div>
        </div>

        <div className="bento-card p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              PRs Raised
            </span>
            <GitPullRequest className="h-4 w-4 text-[#4f8ef7]" />
          </div>
          <div className="mt-4">
            <p className="font-display text-3xl font-bold tabular-nums text-ink">
              {data.prsRaisedCount}
            </p>
            <p className="mt-1 text-[11px] text-ink-muted">
              Submitted pull requests
            </p>
          </div>
        </div>

        <div className="bento-card bento-tone-emerald p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
              PRs Merged
            </span>
            <PrivacyShieldEmblem className="h-6 w-6" />
          </div>
          <div className="mt-4">
            <p className="font-display text-3xl font-bold tabular-nums text-accent-emerald">
              {data.prsMergedCount}
            </p>
            <p className="mt-1 text-[11px] text-ink-secondary">
              Verified successful: {data.successfulContributionsCount}
            </p>
          </div>
        </div>

        <div className="bento-card bento-tone-warm p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
              Hint Coins
            </span>
            <Coins className="h-4 w-4 text-accent-warm" />
          </div>
          <div className="mt-4">
            <p className="font-display text-3xl font-bold tabular-nums text-ink">
              {data.coins !== null ? data.coins : "Private"}
            </p>
            <p className="mt-1 text-[11px] text-ink-secondary">
              {data.coins !== null
                ? "Spendable for extra AI hints"
                : "Hidden by contributor"}
            </p>
          </div>
        </div>
      </div>

      {!data.isHiddenToViewer && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Skills + Communities */}
          <div className="lg:col-span-7 space-y-6">
            <section className="bento-card p-6">
              <h2 className="font-display text-lg font-semibold text-ink">
                Skills &amp; Interests
              </h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {data.skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-lg border border-accent/40 bg-accent/10 px-3 py-1 font-mono text-xs text-accent"
                  >
                    {skill}
                  </span>
                ))}
                {data.interests.map((interest) => (
                  <span
                    key={interest}
                    className="rounded-lg border border-border-strong bg-surface-subtle px-3 py-1 text-xs text-ink-secondary"
                  >
                    {interest}
                  </span>
                ))}
              </div>
            </section>

            <section className="bento-card p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold text-ink">
                  Communities Joined
                </h2>
                <Users className="h-4 w-4 text-[#4f8ef7]" />
              </div>

              {data.joinedCommunities.length === 0 ? (
                <p className="mt-3 text-xs text-ink-muted">
                  No communities joined yet.
                </p>
              ) : (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {data.joinedCommunities.map((comm) => (
                    <Link
                      key={comm.slug}
                      href={`/communities/${comm.slug}`}
                      className="flex items-center justify-between rounded-xl border border-border bg-surface-subtle px-4 py-3 transition-colors hover:border-accent"
                    >
                      <div>
                        <p className="font-display text-sm font-semibold text-ink">
                          {comm.name}
                        </p>
                        <p className="font-mono text-[10px] text-ink-muted">
                          {comm.topic}
                        </p>
                      </div>
                      <ArrowUpRight className="h-3.5 w-3.5 text-ink-muted" />
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <PrVerifierPanel
              initialPullRequests={trackedPullRequests}
              githubUsername={
                viewerProfile?.id === id
                  ? viewerProfile.githubUsername
                  : data.githubUsername
              }
              canEdit={data.isOwnProfile}
              title={
                data.isOwnProfile
                  ? "Verified Pull Requests & Rewards"
                  : "Verified Pull Requests"
              }
            />
          </div>

          {/* Followers / Following + Recent Community Posts */}
          <div className="lg:col-span-5 space-y-6">
            <section className="bento-card p-6">
              <h2 className="font-display text-lg font-semibold text-ink">
                Network
              </h2>

              <div className="mt-4 space-y-4">
                <div>
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    Followers ({data.followers.length})
                  </p>
                  {data.followers.length === 0 ? (
                    <p className="mt-1.5 text-xs text-ink-muted">
                      No followers yet.
                    </p>
                  ) : (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {data.followers.map((person, i) =>
                        person.profileHref ? (
                          <Link
                            key={`${person.displayName}_${i}`}
                            href={person.profileHref}
                            className="rounded-lg border border-border-strong bg-surface-subtle px-3 py-1 text-xs font-medium text-ink hover:border-accent"
                          >
                            {person.displayName}
                          </Link>
                        ) : (
                          <span
                            key={`anon_follower_${i}`}
                            className="rounded-lg border border-border bg-surface-subtle px-3 py-1 text-xs text-ink-muted"
                          >
                            {person.displayName}
                          </span>
                        )
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    Following ({data.following.length})
                  </p>
                  {data.following.length === 0 ? (
                    <p className="mt-1.5 text-xs text-ink-muted">
                      Not following anyone yet.
                    </p>
                  ) : (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {data.following.map((person, i) =>
                        person.profileHref ? (
                          <Link
                            key={`${person.displayName}_${i}`}
                            href={person.profileHref}
                            className="rounded-lg border border-border-strong bg-surface-subtle px-3 py-1 text-xs font-medium text-ink hover:border-accent"
                          >
                            {person.displayName}
                          </Link>
                        ) : (
                          <span
                            key={`anon_following_${i}`}
                            className="rounded-lg border border-border bg-surface-subtle px-3 py-1 text-xs text-ink-muted"
                          >
                            {person.displayName}
                          </span>
                        )
                      )}
                    </div>
                  )}
                </div>
              </div>
            </section>

            <section className="bento-card p-6">
              <h2 className="font-display text-lg font-semibold text-ink">
                Recent Community Activity
              </h2>
              {data.recentPosts.length === 0 ? (
                <p className="mt-3 text-xs text-ink-muted">
                  No community posts yet.
                </p>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {data.recentPosts.map((post) => (
                    <Link
                      key={post.id}
                      href={`/communities/${post.communitySlug}`}
                      className="block rounded-xl border border-border bg-surface-subtle p-3.5 transition-colors hover:border-border-strong"
                    >
                      <span className="font-mono text-[10px] font-semibold uppercase text-accent-warm">
                        {post.type} · {post.communitySlug}
                      </span>
                      <p className="mt-1 text-xs font-medium text-ink">
                        {post.title}
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );

  if (viewerProfile) {
    return (
      <AppShell
        user={{
          id: viewerProfile.id,
          displayName: viewerProfile.displayName,
          email: viewerProfile.email,
          avatarUrl: viewerProfile.avatarUrl,
          level: viewerProfile.level,
          xp: viewerProfile.xp,
          coins: viewerProfile.coins,
          hideIdentity: viewerProfile.hideIdentity,
          githubUsername: viewerProfile.githubUsername,
        }}
        heading={data.isOwnProfile ? "My Contributor Profile" : data.displayName}
        subheading="Verified open-source stats, community participation, and skills."
      >
        {body}
      </AppShell>
    );
  }

  return (
    <div className="min-h-screen bg-bg text-ink flex flex-col">
      <Navbar activePath={`/u/${id}`} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10 sm:px-8">
        {body}
      </main>
    </div>
  );
}

export default function ProfilePage({ params }: ProfilePageProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-bg p-8 animate-pulse">
          <div className="mx-auto max-w-6xl space-y-6">
            <div className="bento-card h-44" />
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="bento-card h-36" />
              <div className="bento-card h-36" />
              <div className="bento-card h-36" />
              <div className="bento-card h-36" />
            </div>
          </div>
        </div>
      }
    >
      <ProfileContent params={params} />
    </Suspense>
  );
}
