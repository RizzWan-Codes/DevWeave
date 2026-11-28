import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { AppShell } from "@/components/AppShell";
import { Navbar } from "@/components/Navbar";
import { HelpThreadClient } from "@/components/HelpThreadClient";
import { getSessionUser } from "@/lib/auth/session";
import { ensureProfileForAuthUser } from "@/lib/profile";
import { getHelpThreadDetail } from "@/lib/help";

interface HelpThreadPageProps {
  params: Promise<{ id: string }>;
}

async function HelpThreadContent({ params }: HelpThreadPageProps) {
  await connection();
  const { id } = await params;

  const sessionUser = await getSessionUser();
  const profile = sessionUser
    ? await ensureProfileForAuthUser(sessionUser)
    : null;

  const detail = await getHelpThreadDetail(id, profile?.id ?? null);
  if (!detail) {
    notFound();
  }

  const client = (
    <HelpThreadClient
      initialDetail={detail}
      isAuthenticated={Boolean(profile)}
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
        heading={`${detail.post.repoFullName} #${detail.post.issueNumber}`}
        subheading="Issue troubleshooting thread and verified peer support."
      >
        {client}
      </AppShell>
    );
  }

  return (
    <div className="min-h-screen bg-bg text-ink flex flex-col">
      <Navbar activePath="/help" />
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-10 sm:px-8">
        {client}
      </main>
    </div>
  );
}

export default function HelpThreadPage({ params }: HelpThreadPageProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-bg p-8 animate-pulse">
          <div className="mx-auto max-w-5xl space-y-5">
            <div className="bento-card h-56" />
            <div className="bento-card h-72" />
          </div>
        </div>
      }
    >
      <HelpThreadContent params={params} />
    </Suspense>
  );
}
