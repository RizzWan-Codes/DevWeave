import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { AuthPanel } from "@/components/AuthPanel";
import { getSessionUser } from "@/lib/auth/session";
import { getFirebaseWebConfig } from "@/lib/firebase/env";

interface LoginPageProps {
  searchParams: Promise<{
    mode?: string;
    next?: string;
    error?: string;
  }>;
}

async function LoginContent({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const user = await getSessionUser();

  if (user) {
    redirect("/dashboard");
  }

  const firebaseConfig = getFirebaseWebConfig();
  const initialMode = params.mode === "signup" ? "signup" : "login";
  const errorText =
    params.error === "auth_callback_failed"
      ? "Authentication could not be completed. Please try again."
      : undefined;

  return (
    <AuthPanel
      initialMode={initialMode}
      nextPath={params.next}
      initialError={errorText}
      firebaseConfig={firebaseConfig}
    />
  );
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <div className="min-h-screen bg-bg text-ink flex flex-col">
      <Navbar activePath="/login" />
      <main className="flex-1 swiss-grid-bg flex items-center justify-center px-5 py-14">
        <div className="w-full max-w-md">
          <div className="mb-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
              DevWeave Access
            </p>
            <p className="mt-1 text-xs text-ink-secondary">
              Sign in or create an account to personalize your communities and
              issue recommendations.
            </p>
          </div>

          <Suspense
            fallback={
              <div className="bento-card p-8 animate-pulse">
                <div className="h-10 rounded-xl bg-surface-elevated" />
                <div className="mt-6 h-7 w-48 rounded bg-surface-elevated" />
                <div className="mt-6 space-y-4">
                  <div className="h-10 rounded-lg bg-surface-elevated" />
                  <div className="h-10 rounded-lg bg-surface-elevated" />
                  <div className="h-10 rounded-lg bg-surface-elevated" />
                </div>
              </div>
            }
          >
            <LoginContent searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
