import { Suspense } from "react";
import { connection } from "next/server";
import { AppShell } from "@/components/AppShell";
import { Navbar } from "@/components/Navbar";
import { HelpForumClient } from "@/components/HelpForumClient";
import { getSessionUser } from "@/lib/auth/session";
import { ensureProfileForAuthUser } from "@/lib/profile";
import { listHelpPosts } from "@/lib/help";

interface HelpPageProps {
  searchParams: Promise<{
    repo?: string;
    issue?: string;
    title?: string;
    url?: string;
    type?: string;
    q?: string;
    new?: string;
  }>;
}

async function HelpForumContent({ searchParams }: HelpPageProps) {
  await connection();
  const params = await searchParams;
  const repoParam = params.repo?.trim() ?? "";
  const issueNumParsed = params.issue
    ? Number.parseInt(params.issue, 10)
    : undefined;
  const issueNumberParam =
    issueNumParsed && Number.isFinite(issueNumParsed) && issueNumParsed > 0
      ? issueNumParsed
      : undefined;

  const [sessionUser, posts] = await Promise.all([
    getSessionUser(),
    listHelpPosts({
      repoFullName: repoParam || undefined,
      issueNumber: issueNumberParam,
      helpType: params.type?.trim() || undefined,
      query: params.q?.trim() || undefined,
    }),
  ]);

  const profile = sessionUser
    ? await ensureProfileForAuthUser(sessionUser)
    : null;

  const shouldOpenComposer =
    params.new === "1" || Boolean(repoParam && issueNumberParam);

  const client = (
    <HelpForumClient
      initialPosts={posts}
      isAuthenticated={Boolean(profile)}
      defaultRepoFullName={repoParam}
      defaultIssueNumber={issueNumberParam}
      defaultIssueTitle={params.title?.trim() ?? ""}
      defaultIssueUrl={params.url?.trim() ?? ""}
      defaultHelpType={params.type?.trim() ?? ""}
      defaultQuery={params.q?.trim() ?? ""}
      defaultOpenComposer={shouldOpenComposer}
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
        heading="Issue-Specific Help Forum"
        subheading="Collaborate on concrete repository issues, share what you've tried, and reward helpful peers."
      >
        {client}
      </AppShell>
    );
  }

  return (
    <div className="min-h-screen bg-bg text-ink flex flex-col">
      <Navbar activePath="/help" />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10 sm:px-8 space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
            Issue-Specific Help Forum
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Peer troubleshooting threads linked directly to real GitHub issues.
          </p>
        </div>
        {client}
      </main>
    </div>
  );
}

export default function HelpPage({ searchParams }: HelpPageProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-bg p-8 animate-pulse">
          <div className="mx-auto max-w-6xl space-y-5">
            <div className="bento-card h-28" />
            <div className="bento-card h-40" />
            <div className="bento-card h-40" />
          </div>
        </div>
      }
    >
      <HelpForumContent searchParams={searchParams} />
    </Suspense>
  );
}
