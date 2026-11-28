import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { SettingsForm } from "@/components/SettingsForm";
import { getSessionUser } from "@/lib/auth/session";
import { ensureProfileForAuthUser } from "@/lib/profile";

async function SettingsContent() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login?next=/settings");
  }

  const profile = await ensureProfileForAuthUser(user);
  if (!profile) {
    redirect("/login");
  }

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
      heading="Privacy & Profile Settings"
      subheading="Control how your identity appears across communities, Q&A, and member directories."
    >
      <SettingsForm
        initialData={{
          displayName: profile.displayName,
          bio: profile.bio ?? "",
          hideIdentity: profile.hideIdentity,
          showGithub: profile.showGithub,
          showCoins: profile.showCoins,
          githubUsername: profile.githubUsername,
        }}
      />
    </AppShell>
  );
}

export default function SettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-bg p-8 animate-pulse">
          <div className="mx-auto max-w-3xl space-y-6">
            <div className="bento-card h-56" />
            <div className="bento-card h-64" />
          </div>
        </div>
      }
    >
      <SettingsContent />
    </Suspense>
  );
}
