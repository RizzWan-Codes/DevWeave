"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  createUserWithEmailAndPassword,
  getAdditionalUserInfo,
  GithubAuthProvider,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
} from "firebase/auth";
import { Loader2, Lock, Mail } from "lucide-react";
import { GitHubIcon } from "@/components/GitHubIcon";
import { GoogleIcon } from "@/components/GoogleIcon";
import { getFirebaseClientAuth } from "@/lib/firebase/client";
import type { FirebaseWebConfig } from "@/lib/firebase/env";

interface AuthPanelProps {
  initialMode: "login" | "signup";
  nextPath?: string;
  initialError?: string;
  firebaseConfig: FirebaseWebConfig | null;
}

export function AuthPanel({
  initialMode,
  nextPath,
  initialError,
  firebaseConfig,
}: AuthPanelProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<"google" | "github" | null>(
    null
  );
  const [error, setError] = useState<string | null>(initialError ?? null);

  async function exchangeServerSession(
    idToken: string,
    githubUsername?: string | null
  ) {
    const res = await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        idToken,
        githubUsername: githubUsername || undefined,
      }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      error?: string;
      onboardingCompleted?: boolean;
    };

    if (!res.ok) {
      throw new Error(data.error ?? "Failed to create session.");
    }

    const fallbackDest = data.onboardingCompleted ? "/dashboard" : "/onboarding";
    const destination =
      nextPath && nextPath.startsWith("/") && data.onboardingCompleted
        ? nextPath
        : fallbackDest;

    router.push(destination);
    router.refresh();
  }

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!firebaseConfig) {
      setError("Authentication service is currently unavailable.");
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const auth = getFirebaseClientAuth(firebaseConfig);
      const credential =
        mode === "signup"
          ? await createUserWithEmailAndPassword(auth, email.trim(), password)
          : await signInWithEmailAndPassword(auth, email.trim(), password);

      const idToken = await credential.user.getIdToken();
      await exchangeServerSession(idToken);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Authentication failed. Try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleOAuthSignIn(providerName: "google" | "github") {
    if (!firebaseConfig) {
      setError("Social sign-in is currently unavailable.");
      return;
    }

    setError(null);
    setOauthLoading(providerName);

    try {
      const auth = getFirebaseClientAuth(firebaseConfig);
      const provider =
        providerName === "google"
          ? new GoogleAuthProvider()
          : new GithubAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const info = getAdditionalUserInfo(result);
      const idToken = await result.user.getIdToken();
      const githubUsername =
        providerName === "github" ? (info?.username ?? null) : null;

      await exchangeServerSession(idToken, githubUsername);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : `${providerName === "google" ? "Google" : "GitHub"} authentication failed.`
      );
      setOauthLoading(null);
    }
  }

  const isBusy = loading || oauthLoading !== null;

  return (
    <div className="brutal-card-accent p-6 sm:p-8">
      {/* Mode Switch */}
      <div className="grid grid-cols-2 rounded-xl border border-border-strong bg-surface-subtle p-1">
        <button
          type="button"
          onClick={() => {
            setMode("login");
            setError(null);
          }}
          className={`cursor-pointer rounded-lg py-2 font-mono text-xs font-semibold uppercase tracking-wider transition-colors ${
            mode === "login"
              ? "bg-surface-elevated text-ink border border-border-strong"
              : "text-ink-muted hover:text-ink"
          }`}
        >
          Log in
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("signup");
            setError(null);
          }}
          className={`cursor-pointer rounded-lg py-2 font-mono text-xs font-semibold uppercase tracking-wider transition-colors ${
            mode === "signup"
              ? "bg-surface-elevated text-ink border border-border-strong"
              : "text-ink-muted hover:text-ink"
          }`}
        >
          Sign up
        </button>
      </div>

      <div className="mt-6">
        <h1 className="font-display text-2xl font-semibold text-ink">
          {mode === "login" ? "Welcome back" : "Create your account"}
        </h1>
        <p className="mt-1.5 text-sm text-ink-secondary">
          {mode === "login"
            ? "Sign in to rejoin your communities and active issues."
            : "Start with email, Google, or GitHub. GitHub can also be linked later."}
        </p>
      </div>

      {error && (
        <div className="mt-5 rounded-xl border border-accent-rose/50 bg-accent-rose/10 px-4 py-3 text-xs text-ink">
          {error}
        </div>
      )}

      <form onSubmit={handleEmailSubmit} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="email"
            className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted"
          >
            Email Address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-border-strong bg-bg py-2.5 pl-10 pr-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="password"
            className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted"
          >
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              id="password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full rounded-lg border border-border-strong bg-bg py-2.5 pl-10 pr-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isBusy}
          className="brutal-btn flex w-full cursor-pointer items-center justify-center gap-2 bg-accent py-2.5 text-sm font-semibold text-accent-ink disabled:opacity-60"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {mode === "login" ? "Log in with Email" : "Create Account"}
        </button>
      </form>

      <div className="my-6 flex items-center gap-3">
        <div className="h-px flex-1 bg-border" />
        <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-ink-muted">
          Or Continue With
        </span>
        <div className="h-px flex-1 bg-border" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => handleOAuthSignIn("google")}
          disabled={isBusy}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-border-strong bg-surface-elevated py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink-muted disabled:opacity-60"
        >
          {oauthLoading === "google" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <GoogleIcon className="h-4 w-4" />
          )}
          Google
        </button>

        <button
          type="button"
          onClick={() => handleOAuthSignIn("github")}
          disabled={isBusy}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-border-strong bg-surface-elevated py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink-muted disabled:opacity-60"
        >
          {oauthLoading === "github" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <GitHubIcon className="h-4 w-4" />
          )}
          GitHub
        </button>
      </div>
    </div>
  );
}
