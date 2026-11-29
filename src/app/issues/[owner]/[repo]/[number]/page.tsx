import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Navbar } from "@/components/Navbar";
import { IssueWorkspaceClient } from "@/components/IssueWorkspaceClient";
import { getSessionUser } from "@/lib/auth/session";
import { ensureProfileForAuthUser } from "@/lib/profile";
import { getGitHubIssueDetail } from "@/lib/github/discovery";
import {
  assessGitHubIssue,
  buildCommunityMatchRationale,
  computeSkillMatch,
} from "@/lib/ai/intelligence";
import { ensureFirstFreeHint } from "@/lib/ai/hints";
import { matchBootDevCourses } from "@/lib/learning/bootdev";
import { matchCodeCraftersForSkillGap } from "@/lib/learning/codecrafters";
import { listHelpPosts } from "@/lib/help";
import { listUserTrackedPullRequests } from "@/lib/github/verify-pr";

interface IssuePageProps {
  params: Promise<{
    owner: string;
    repo: string;
    number: string;
  }>;
}

async function IssueDetailContent({ params }: IssuePageProps) {
  await connection();
  const { owner, repo, number } = await params;
  const issueNum = Number.parseInt(number, 10);
  if (!Number.isFinite(issueNum) || issueNum <= 0) {
    notFound();
  }

  const [sessionUser, issueData] = await Promise.all([
    getSessionUser(),
    getGitHubIssueDetail(owner, repo, issueNum),
  ]);

  if (!issueData) {
    notFound();
  }

  const profile = sessionUser
    ? await ensureProfileForAuthUser(sessionUser)
    : null;

  const assessment = await assessGitHubIssue(issueData);

  const skillMatch = computeSkillMatch({
    requiredConcepts: assessment.requiredConcepts,
    repoLanguage: issueData.repoContext?.language ?? null,
    userSkills: profile?.skills ?? [],
    userInterests: profile?.interests ?? [],
  });

  const bootdevRecommendations = matchBootDevCourses({
    potentiallyMissing: skillMatch.potentiallyMissing,
    partiallyFamiliar: skillMatch.partiallyFamiliar,
    requiredConcepts: assessment.requiredConcepts,
    repoLanguage: issueData.repoContext?.language ?? null,
  });

  const codecraftersChallenges = matchCodeCraftersForSkillGap({
    potentiallyMissing: skillMatch.potentiallyMissing,
    partiallyFamiliar: skillMatch.partiallyFamiliar,
    requiredConcepts: assessment.requiredConcepts,
    repoLanguage: issueData.repoContext?.language ?? null,
  });

  const communityRationale = profile
    ? buildCommunityMatchRationale({
        communityName: issueData.associatedCommunity?.name ?? null,
        repoFullName: issueData.repoFullName,
        repoLanguage: issueData.repoContext?.language ?? null,
        userSkills: profile.skills,
        userInterests: profile.interests,
      })
    : null;

  const [unlockedHints, initialHelpPosts, initialTrackedPrs] = await Promise.all([
    profile ? ensureFirstFreeHint(profile, issueData) : Promise.resolve([]),
    listHelpPosts({
      repoFullName: issueData.repoFullName,
      issueNumber: issueData.number,
    }),
    profile ? listUserTrackedPullRequests(profile.id) : Promise.resolve([]),
  ]);

  const content = (
    <div className="space-y-5">
      <Link
        href="/discover"
        className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-muted hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Issue Discovery
      </Link>
      <IssueWorkspaceClient
        issue={issueData}
        isAuthenticated={Boolean(profile)}
        initialAssessment={assessment}
        initialSkillMatch={skillMatch}
        initialBootdev={bootdevRecommendations}
        initialCodeCrafters={codecraftersChallenges}
        communityRationale={communityRationale}
        initialHints={unlockedHints}
        initialCoins={profile?.coins ?? null}
        initialHelpPosts={initialHelpPosts}
        initialTrackedPrs={initialTrackedPrs}
        githubUsername={profile?.githubUsername ?? null}
      />
    </div>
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
        heading={`${issueData.repoFullName} #${issueData.number}`}
        subheading="AI issue assessment, skill match, progressive hints, and contribution guidance."
      >
        {content}
      </AppShell>
    );
  }

  return (
    <div className="min-h-screen bg-bg text-ink flex flex-col">
      <Navbar activePath="/discover" />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10 sm:px-8">
        {content}
      </main>
    </div>
  );
}

export default function IssueDetailPage({ params }: IssuePageProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-bg p-8 animate-pulse">
          <div className="mx-auto max-w-6xl space-y-6">
            <div className="bento-card h-48" />
            <div className="bento-card h-96" />
          </div>
        </div>
      }
    >
      <IssueDetailContent params={params} />
    </Suspense>
  );
}
