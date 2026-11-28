"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, UserCheck, UserPlus } from "lucide-react";

interface FollowButtonProps {
  targetUserId: string;
  initialFollowing: boolean;
  isAuthenticated: boolean;
  compact?: boolean;
}

export function FollowButton({
  targetUserId,
  initialFollowing,
  isAuthenticated,
  compact = false,
}: FollowButtonProps) {
  const router = useRouter();
  const [following, setFollowing] = useState(initialFollowing);
  const [loading, setLoading] = useState(false);

  async function handleToggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      router.push(`/login?next=/u/${targetUserId}`);
      return;
    }

    setLoading(true);
    try {
      const action = following ? "unfollow" : "follow";
      const res = await fetch("/api/follows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUserId, action }),
      });
      if (res.ok) {
        const data = (await res.json()) as { isFollowing: boolean };
        setFollowing(data.isFollowing);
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
        compact ? "px-2.5 py-1.5" : "px-4 py-2"
      } ${
        following
          ? "border-[#4f8ef7]/50 bg-[#4f8ef7]/15 text-[#8cb8ff] hover:border-border-strong hover:text-ink"
          : "border-border-strong bg-surface-elevated text-ink hover:border-accent hover:text-accent"
      }`}
    >
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : following ? (
        <UserCheck className="h-3.5 w-3.5" />
      ) : (
        <UserPlus className="h-3.5 w-3.5" />
      )}
      {following ? "Following" : "Follow"}
    </button>
  );
}
