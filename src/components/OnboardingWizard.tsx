"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  getAdditionalUserInfo,
  GithubAuthProvider,
  linkWithPopup,
  signInWithPopup,
} from "firebase/auth";
import { ArrowLeft, ArrowRight, Check, Loader2, Shield } from "lucide-react";
import { INTEREST_AREAS, PROGRAMMING_SKILLS } from "@/lib/catalog";
import { TickMeter } from "@/components/TickMeter";
import { GitHubIcon } from "@/components/GitHubIcon";
import { getFirebaseClientAuth } from "@/lib/firebase/client";
import type { FirebaseWebConfig } from "@/lib/firebase/env";

interface OnboardingWizardProps {
  initialData: {
    displayName: string;
    bio: string;
    skills: string[];
    interests: string[];
    experienceLevel: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
    hideIdentity: boolean;
    githubUsername: string | null;
  };
  isEditMode: boolean;
  firebaseConfig: FirebaseWebConfig | null;
}

const EXPERIENCE_OPTIONS: Array<{
  value: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  label: string;
  desc: string;
}> = [
  {
    value: "BEGINNER",
    label: "Beginner",
    desc: "New to open source—prefer explicit file pointers and welcoming communities.",
  },
  {
    value: "INTERMEDIATE",
    label: "Intermediate",
    desc: "Comfortable with Git/PRs—looking for module-level guidance and peers.",
  },
  {
    value: "ADVANCED",
    label: "Advanced",
    desc: "Experienced contributor—ready for deeper issues and mentoring others.",
  },
];

export function OnboardingWizard({
  initialData,
  isEditMode,
  firebaseConfig,
}: OnboardingWizardProps) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [displayName, setDisplayName] = useState(initialData.displayName);
  const [bio, setBio] = useState(initialData.bio);
  const [experienceLevel, setExperienceLevel] = useState<
    "BEGINNER" | "INTERMEDIATE" | "ADVANCED"
  >(initialData.experienceLevel);
  const [hideIdentity, setHideIdentity] = useState(initialData.hideIdentity);
  const [skills, setSkills] = useState<string[]>(initialData.skills);
  const [interests, setInterests] = useState<string[]>(initialData.interests);
  const [githubUsername, setGithubUsername] = useState<string | null>(
    initialData.githubUsername
  );
  const [saving, setSaving] = useState(false);
  const [linkingGithub, setLinkingGithub] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggleItem(
    list: string[],
    value: string,
    setter: (next: string[]) => void
  ) {
    if (list.includes(value)) {
      setter(list.filter((item) => item !== value));
    } else {
      setter([...list, value]);
    }
  }

  async function handleConnectGithub() {
    if (!firebaseConfig) {
      setError("GitHub connection is currently unavailable.");
      return;
    }

    setError(null);
    setLinkingGithub(true);
    try {
      const auth = getFirebaseClientAuth(firebaseConfig);
      const provider = new GithubAuthProvider();
      const result = auth.currentUser
        ? await linkWithPopup(auth.currentUser, provider)
        : await signInWithPopup(auth, provider);
      const info = getAdditionalUserInfo(result);
      const username = info?.username ?? null;
      const idToken = await result.user.getIdToken(true);

      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idToken,
          githubUsername: username ?? undefined,
        }),
      });

      if (!res.ok) {
        throw new Error("Could not sync linked GitHub account.");
      }

      if (username) {
        setGithubUsername(username);
      }
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not connect GitHub."
      );
    } finally {
      setLinkingGithub(false);
    }
  }

  async function handleFinish() {
    if (skills.length === 0) {
      setError("Pick at least one language or skill so we can match you.");
      setStep(2);
      return;
    }
    if (interests.length === 0) {
      setError("Pick at least one community interest area.");
      setStep(2);
      return;
    }

    setError(null);
    setSaving(true);

    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          bio,
          skills,
          interests,
          experienceLevel,
          hideIdentity,
        }),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!res.ok) {
        setError(payload.error ?? "Failed to save onboarding details.");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error while saving onboarding.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="bento-card p-6 sm:p-9">
      {/* Step Header + Tick Meter */}
      <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
            Step 0{step} / 03 ·{" "}
            {isEditMode ? "Update Preferences" : "Contributor Onboarding"}
          </p>
          <h1 className="mt-1.5 font-display text-2xl font-semibold text-ink">
            {step === 1 && "Tell us who you are"}
            {step === 2 && "Select your skills & communities"}
            {step === 3 && "Connect GitHub (optional)"}
          </h1>
        </div>

        <div className="flex flex-col items-start sm:items-end gap-1.5">
          <span className="font-mono text-[11px] text-ink-muted">
            {Math.round((step / 3) * 100)}% complete
          </span>
          <TickMeter total={18} filled={step * 6} tone="accent" />
        </div>
      </div>

      {error && (
        <div className="mt-6 rounded-xl border border-accent-rose/40 bg-accent-rose/10 px-4 py-3 text-xs text-ink">
          {error}
        </div>
      )}

      {/* Step 1: Identity & Experience */}
      {step === 1 && (
        <div className="mt-7 space-y-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="displayName"
                className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted"
              >
                Display Name
              </label>
              <input
                id="displayName"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Alex Rivera"
                className="w-full rounded-lg border border-border bg-surface-subtle px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="bio"
                className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted"
              >
                Short Bio (Optional)
              </label>
              <input
                id="bio"
                type="text"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Exploring Python & open-source tooling"
                className="w-full rounded-lg border border-border bg-surface-subtle px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div>
            <p className="mb-2.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Approximate Experience Level
            </p>
            <div className="grid gap-3 md:grid-cols-3">
              {EXPERIENCE_OPTIONS.map((opt) => {
                const selected = experienceLevel === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setExperienceLevel(opt.value)}
                    className={`cursor-pointer rounded-xl border p-4 text-left transition-colors ${
                      selected
                        ? "border-accent bg-accent/10"
                        : "border-border bg-surface-subtle hover:border-border-strong"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-sm font-semibold text-ink">
                        {opt.label}
                      </span>
                      {selected && <Check className="h-4 w-4 text-accent" />}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-surface-subtle p-4">
            <label className="flex cursor-pointer items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <Shield className="mt-0.5 h-4 w-4 shrink-0 text-accent-emerald" />
                <div>
                  <p className="text-sm font-medium text-ink">
                    Hide public identity in discussions
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-secondary">
                    Other members see &ldquo;Anonymous Contributor&rdquo; instead
                    of your name, avatar, or profile link. Your internal account
                    remains linked for moderation, PR verification, and XP.
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={hideIdentity}
                onChange={(e) => setHideIdentity(e.target.checked)}
                className="mt-1 h-4 w-4 accent-[#b8e62e]"
              />
            </label>
          </div>
        </div>
      )}

      {/* Step 2: Skills & Interests */}
      {step === 2 && (
        <div className="mt-7 space-y-7">
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Programming Languages &amp; Skills (Multi-select)
              </p>
              <span className="font-mono text-[11px] text-accent">
                {skills.length} selected
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {PROGRAMMING_SKILLS.map((skill) => {
                const active = skills.includes(skill);
                return (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => toggleItem(skills, skill, setSkills)}
                    className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? "border-accent bg-accent text-accent-ink font-semibold"
                        : "border-border bg-surface-subtle text-ink-secondary hover:border-border-strong hover:text-ink"
                    }`}
                  >
                    {skill}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Areas of Interest &amp; Communities
              </p>
              <span className="font-mono text-[11px] text-accent-warm">
                {interests.length} selected
              </span>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {INTEREST_AREAS.map((area) => {
                const active = interests.includes(area.name);
                return (
                  <button
                    key={area.slug}
                    type="button"
                    onClick={() => toggleItem(interests, area.name, setInterests)}
                    className={`cursor-pointer rounded-xl border p-3.5 text-left transition-colors ${
                      active
                        ? "border-accent-warm bg-accent-warm/10"
                        : "border-border bg-surface-subtle hover:border-border-strong"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-ink">
                        {area.name}
                      </span>
                      {active && (
                        <Check className="h-3.5 w-3.5 shrink-0 text-accent-warm" />
                      )}
                    </div>
                    <p className="mt-1 text-[11px] text-ink-muted">
                      {area.topic}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Step 3: Optional GitHub Connect */}
      {step === 3 && (
        <div className="mt-7 space-y-6">
          <div className="rounded-xl border border-border bg-surface-subtle p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3.5">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-border-strong bg-surface">
                  <GitHubIcon className="h-5 w-5 text-ink" />
                </div>
                <div>
                  <p className="font-display text-base font-semibold text-ink">
                    {githubUsername
                      ? `Connected as @${githubUsername}`
                      : "Connect GitHub (Optional)"}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                    Connecting GitHub lets DevWeave verify your pull requests
                    and tailor repository recommendations. You can skip this now
                    and connect later from your profile settings.
                  </p>
                </div>
              </div>

              {!githubUsername && (
                <button
                  type="button"
                  onClick={handleConnectGithub}
                  disabled={linkingGithub}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-border-strong bg-surface-elevated px-4 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-accent disabled:opacity-60"
                >
                  {linkingGithub ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <GitHubIcon className="h-4 w-4" />
                  )}
                  Connect GitHub
                </button>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-surface p-5">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Onboarding Summary
            </p>
            <div className="mt-3 grid gap-3 text-xs sm:grid-cols-3">
              <div>
                <span className="text-ink-muted">Experience</span>
                <p className="mt-0.5 font-medium text-ink">{experienceLevel}</p>
              </div>
              <div>
                <span className="text-ink-muted">Skills</span>
                <p className="mt-0.5 font-medium text-ink">
                  {skills.slice(0, 4).join(", ")}
                  {skills.length > 4 ? ` +${skills.length - 4}` : ""}
                </p>
              </div>
              <div>
                <span className="text-ink-muted">Communities</span>
                <p className="mt-0.5 font-medium text-ink">
                  {interests.slice(0, 3).join(", ")}
                  {interests.length > 3 ? ` +${interests.length - 3}` : ""}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer Navigation */}
      <div className="mt-8 flex items-center justify-between border-t border-border pt-6">
        {step > 1 ? (
          <button
            type="button"
            onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border-strong px-4 py-2 text-xs font-medium text-ink-secondary transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </button>
        ) : (
          <div />
        )}

        {step < 3 ? (
          <button
            type="button"
            onClick={() => {
              setError(null);
              if (step === 1 && displayName.trim().length < 2) {
                setError("Please enter a display name (at least 2 characters).");
                return;
              }
              setStep((s) => (s === 1 ? 2 : 3));
            }}
            className="brutal-btn inline-flex cursor-pointer items-center gap-2 bg-accent px-5 py-2.5 text-sm font-semibold text-accent-ink"
          >
            Continue
            <ArrowRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleFinish}
            disabled={saving}
            className="brutal-btn inline-flex cursor-pointer items-center gap-2 bg-accent px-5 py-2.5 text-sm font-semibold text-accent-ink disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEditMode ? "Save Preferences" : "Finish & Open Dashboard"}
          </button>
        )}
      </div>
    </div>
  );
}
