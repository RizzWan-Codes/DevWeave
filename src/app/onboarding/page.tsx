import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { SessionNavbar } from "@/components/SessionNavbar";
import { OnboardingWizard } from "@/components/OnboardingWizard";
import { getSessionUser } from "@/lib/auth/session";
import { getFirebaseWebConfig } from "@/lib/firebase/env";
import { ensureProfileForAuthUser } from "@/lib/profile";

interface OnboardingPageProps {
  searchParams: Promise<{ edit?: string }>;
}

async function OnboardingContent({ searchParams }: OnboardingPageProps) {
  const params = await searchParams;
  const isEditMode = params.edit === "1";

  const user = await getSessionUser();
  if (!user) {
    redirect("/login?next=/onboarding");
  }

  const profile = await ensureProfileForAuthUser(user);
  if (!profile) {
    redirect("/login");
  }

  if (profile.onboardingCompleted && !isEditMode) {
    redirect("/dashboard");
  }

  const firebaseConfig = getFirebaseWebConfig();

  return (
    <OnboardingWizard
      isEditMode={isEditMode}
      firebaseConfig={firebaseConfig}
      initialData={{
        displayName: profile.displayName,
        bio: profile.bio ?? "",
        skills: profile.skills,
        interests: profile.interests,
        experienceLevel: profile.experienceLevel,
        hideIdentity: profile.hideIdentity,
        githubUsername: profile.githubUsername,
      }}
    />
  );
}

export default function OnboardingPage({ searchParams }: OnboardingPageProps) {
  return (
    <div className="min-h-screen bg-bg text-ink flex flex-col">
      <Suspense fallback={<Navbar activePath="/onboarding" />}>
        <SessionNavbar activePath="/onboarding" />
      </Suspense>
      <main className="flex-1 swiss-grid-bg px-5 py-12 sm:px-8">
        <div className="mx-auto max-w-3xl">
          <Suspense
            fallback={
              <div className="bento-card p-8 animate-pulse space-y-6">
                <div className="h-8 w-64 rounded bg-surface-elevated" />
                <div className="h-32 rounded-xl bg-surface-elevated" />
                <div className="h-24 rounded-xl bg-surface-elevated" />
              </div>
            }
          >
            <OnboardingContent searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
