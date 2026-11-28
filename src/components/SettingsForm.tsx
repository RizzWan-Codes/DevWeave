"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Check, Loader2, Shield } from "lucide-react";

interface SettingsFormProps {
  initialData: {
    displayName: string;
    bio: string;
    hideIdentity: boolean;
    showGithub: boolean;
    showCoins: boolean;
    githubUsername: string | null;
  };
}

export function SettingsForm({ initialData }: SettingsFormProps) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(initialData.displayName);
  const [githubUsername, setGithubUsername] = useState(
    initialData.githubUsername ?? ""
  );
  const [bio, setBio] = useState(initialData.bio);
  const [hideIdentity, setHideIdentity] = useState(initialData.hideIdentity);
  const [showGithub, setShowGithub] = useState(initialData.showGithub);
  const [showCoins, setShowCoins] = useState(initialData.showCoins);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);

    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          githubUsername: githubUsername.trim() || null,
          bio,
          hideIdentity,
          showGithub,
          showCoins,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(json.error ?? "Failed to update settings.");
        return;
      }
      setSaved(true);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-3xl">
      {error && (
        <div className="rounded-xl border border-accent-rose/40 bg-accent-rose/10 px-4 py-3 text-xs text-ink">
          {error}
        </div>
      )}

      {saved && (
        <div className="inline-flex w-full items-center gap-2 rounded-xl border border-accent-emerald/40 bg-accent-emerald/10 px-4 py-3 text-xs text-accent-emerald">
          <Check className="h-4 w-4" />
          Profile and privacy settings saved. Changes apply immediately across
          all communities and threads.
        </div>
      )}

      {/* Identity Details */}
      <section className="bento-card p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-ink">
            Public Profile Details
          </h2>
          <Link
            href="/onboarding?edit=1"
            className="font-mono text-xs font-semibold text-accent hover:underline"
          >
            Edit Skills &amp; Interests →
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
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
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-xl border border-border-strong bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="githubUsername"
              className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted"
            >
              Connected GitHub Username
            </label>
            <input
              id="githubUsername"
              type="text"
              value={githubUsername}
              onChange={(e) => setGithubUsername(e.target.value)}
              placeholder="e.g. RizzWan-Codes"
              className="w-full rounded-xl border border-border-strong bg-bg px-3.5 py-2.5 font-mono text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-ink-muted">
              Used to auto-sync and verify your public GitHub PRs on DevWeave.
            </p>
          </div>
        </div>

        <div>
          <label
            htmlFor="bio"
            className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted"
          >
            Bio
          </label>
          <textarea
            id="bio"
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Share what you're learning or building..."
            className="w-full rounded-xl border border-border-strong bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
          />
        </div>
      </section>

      {/* Privacy Controls */}
      <section className="bento-card bento-tone-emerald p-6 space-y-5">
        <div className="flex items-start gap-3">
          <Shield className="mt-0.5 h-5 w-5 shrink-0 text-accent-emerald" />
          <div>
            <h2 className="font-display text-lg font-semibold text-ink">
              Identity &amp; Privacy Controls
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
              Hiding your identity from other users prevents your normal display
              name, avatar, and direct profile link from showing publicly. Your
              internal account association remains active for platform security,
              moderation, PR verification, and XP or coin rewards.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-border-strong bg-bg/70 p-4">
            <div>
              <p className="text-sm font-medium text-ink">
                Hide my public identity across communities &amp; discussions
              </p>
              <p className="mt-0.5 text-xs text-ink-secondary">
                Displays &ldquo;Anonymous Contributor&rdquo; on feeds, Q&amp;A,
                comments, help threads, and member directories.
              </p>
            </div>
            <input
              type="checkbox"
              checked={hideIdentity}
              onChange={(e) => setHideIdentity(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#b8e62e]"
            />
          </label>

          <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-border-strong bg-bg/70 p-4">
            <div>
              <p className="text-sm font-medium text-ink">
                Show GitHub username on public profile
              </p>
              <p className="mt-0.5 text-xs text-ink-secondary">
                Only visible when public identity hiding is disabled.
              </p>
            </div>
            <input
              type="checkbox"
              checked={showGithub}
              onChange={(e) => setShowGithub(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#b8e62e]"
            />
          </label>

          <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-border-strong bg-bg/70 p-4">
            <div>
              <p className="text-sm font-medium text-ink">
                Display coin balance on public profile
              </p>
              <p className="mt-0.5 text-xs text-ink-secondary">
                XP and verified contribution counts remain transparent.
              </p>
            </div>
            <input
              type="checkbox"
              checked={showCoins}
              onChange={(e) => setShowCoins(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#b8e62e]"
            />
          </label>
        </div>
      </section>

      <button
        type="submit"
        disabled={saving}
        className="brutal-btn inline-flex cursor-pointer items-center gap-2 bg-accent px-6 py-3 text-sm font-semibold text-accent-ink disabled:opacity-60"
      >
        {saving && <Loader2 className="h-4 w-4 animate-spin" />}
        Save Settings
      </button>
    </form>
  );
}
