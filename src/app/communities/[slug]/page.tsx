import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Navbar } from "@/components/Navbar";
import { CommunityWorkspaceClient } from "@/components/CommunityWorkspaceClient";
import { getSessionUser } from "@/lib/auth/session";
import { ensureProfileForAuthUser } from "@/lib/profile";
import { getCommunityWorkspace } from "@/lib/communities";

interface CommunityDetailPageProps {
  params: Promise<{ slug: string }>;
}

async function CommunityDetailContent({ params }: CommunityDetailPageProps) {
  const { slug } = await params;
  const user = await getSessionUser();
  const profile = user ? await ensureProfileForAuthUser(user) : null;

  const workspace = await getCommunityWorkspace(slug, profile?.id ?? null);
  if (!workspace) {
    notFound();
  }

  const content = (
    <div className="space-y-5">
      <Link
        href="/communities"
        className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-muted hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to all communities
      </Link>
      <CommunityWorkspaceClient
        data={workspace}
        isAuthenticated={Boolean(profile)}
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
        heading={workspace.community.name}
        subheading={workspace.community.tagline}
      >
        {content}
      </AppShell>
    );
  }

  return (
    <div className="min-h-screen bg-bg text-ink flex flex-col">
      <Navbar activePath="/communities" />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10 sm:px-8">
        {content}
      </main>
    </div>
  );
}

export default function CommunityDetailPage({
  params,
}: CommunityDetailPageProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-bg p-8 animate-pulse">
          <div className="mx-auto max-w-6xl space-y-6">
            <div className="bento-card h-44" />
            <div className="bento-card h-80" />
          </div>
        </div>
      }
    >
      <CommunityDetailContent params={params} />
    </Suspense>
  );
}
