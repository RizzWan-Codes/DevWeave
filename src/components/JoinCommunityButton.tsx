"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Plus } from "lucide-react";

interface JoinCommunityButtonProps {
  communityId: string;
  initialJoined: boolean;
  isAuthenticated: boolean;
  compact?: boolean;
}

export function JoinCommunityButton({
  communityId,
  initialJoined,
  isAuthenticated,
  compact = false,
}: JoinCommunityButtonProps) {
  const router = useRouter();
  const [joined, setJoined] = useState(initialJoined);
  const [loading, setLoading] = useState(false);

  async function handleToggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      router.push(`/login?next=/communities/${communityId}`);
      return;
    }

    setLoading(true);
    try {
      const action = joined ? "leave" : "join";
      const res = await fetch("/api/communities/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ communityId, action }),
      });
      if (res.ok) {
        const data = (await res.json()) as { isJoined: boolean };
        setJoined(data.isJoined);
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={loading}
      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border font-mono text-xs font-semibold transition-colors disabled:opacity-60 ${
        compact ? "px-3 py-1.5" : "px-4 py-2"
      } ${
        joined
          ? "border-accent-emerald/50 bg-accent-emerald/15 text-accent-emerald hover:border-accent-rose/50 hover:bg-accent-rose/10 hover:text-ink"
          : "border-border-strong bg-surface-elevated text-ink hover:border-accent hover:text-accent"
      }`}
    >
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : joined ? (
        <Check className="h-3.5 w-3.5" />
      ) : (
        <Plus className="h-3.5 w-3.5" />
      )}
      {joined ? "Joined" : "Join"}
    </button>
  );
}
