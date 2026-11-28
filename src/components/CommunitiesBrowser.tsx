"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, MessageSquare, Search, Users } from "lucide-react";
import type { CommunityListItem } from "@/lib/communities";
import { JoinCommunityButton } from "@/components/JoinCommunityButton";

interface CommunitiesBrowserProps {
  communities: CommunityListItem[];
  isAuthenticated: boolean;
}

export function CommunitiesBrowser({
  communities,
  isAuthenticated,
}: CommunitiesBrowserProps) {
  const [query, setQuery] = React.useState("");
  const [selectedTopic, setSelectedTopic] = React.useState<string>("All");
  const [membershipFilter, setMembershipFilter] = React.useState<"all" | "joined">(
    "all"
  );

  const topics = React.useMemo(() => {
    const unique = Array.from(new Set(communities.map((c) => c.topic)));
    return ["All", ...unique];
  }, [communities]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return communities.filter((c) => {
      if (membershipFilter === "joined" && !c.isJoined) return false;
      if (selectedTopic !== "All" && c.topic !== selectedTopic) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.tagline.toLowerCase().includes(q) ||
        c.topic.toLowerCase().includes(q) ||
        c.technologies.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [communities, query, selectedTopic, membershipFilter]);

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <div className="bento-card p-5 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search communities by language, technology, or topic..."
              className="w-full rounded-xl border border-border-strong bg-bg py-2.5 pl-10 pr-4 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
          </div>

          {isAuthenticated && (
            <div className="grid grid-cols-2 rounded-xl border border-border-strong bg-surface-subtle p-1 shrink-0">
              <button
                type="button"
                onClick={() => setMembershipFilter("all")}
                className={`cursor-pointer rounded-lg px-3.5 py-1.5 font-mono text-xs font-semibold transition-colors ${
                  membershipFilter === "all"
                    ? "bg-surface-elevated text-ink"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                All ({communities.length})
              </button>
              <button
                type="button"
                onClick={() => setMembershipFilter("joined")}
                className={`cursor-pointer rounded-lg px-3.5 py-1.5 font-mono text-xs font-semibold transition-colors ${
                  membershipFilter === "joined"
                    ? "bg-surface-elevated text-accent-emerald"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                Joined ({communities.filter((c) => c.isJoined).length})
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {topics.map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => setSelectedTopic(topic)}
              className={`cursor-pointer rounded-lg border px-3 py-1 font-mono text-[11px] font-medium transition-colors ${
                selectedTopic === topic
                  ? "border-accent bg-accent text-accent-ink font-semibold"
                  : "border-border bg-surface-subtle text-ink-secondary hover:border-border-strong hover:text-ink"
              }`}
            >
              {topic}
            </button>
          ))}
        </div>
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="bento-card p-10 text-center">
          <p className="font-display text-lg font-semibold text-ink">
            No matching communities
          </p>
          <p className="mt-1 text-sm text-ink-secondary">
            Try clearing your search or switching back to all topics.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((community) => (
            <div
              key={community.id}
              className="bento-card relative flex flex-col justify-between overflow-hidden p-6"
              style={{
                borderColor: community.isJoined
                  ? `color-mix(in srgb, ${community.accentHex} 45%, var(--theme-border))`
                  : undefined,
                background: `radial-gradient(110% 80% at 90% 0%, color-mix(in srgb, ${community.accentHex} 14%, transparent), var(--theme-surface) 65%)`,
              }}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <span
                    className="rounded-lg px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider"
                    style={{
                      backgroundColor: `color-mix(in srgb, ${community.accentHex} 16%, transparent)`,
                      color: community.accentHex,
                    }}
                  >
                    {community.topic}
                  </span>
                  <JoinCommunityButton
                    communityId={community.id}
                    initialJoined={community.isJoined}
                    isAuthenticated={isAuthenticated}
                    compact
                  />
                </div>

                <Link
                  href={`/communities/${community.slug}`}
                  className="mt-4 block group"
                >
                  <h2 className="font-display text-xl font-semibold text-ink transition-colors group-hover:text-accent">
                    {community.name}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                    {community.tagline}
                  </p>
                </Link>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {community.technologies.map((tech) => (
                    <span
                      key={tech}
                      className="rounded-md border border-border bg-bg/70 px-2.5 py-0.5 font-mono text-[10px] text-ink-secondary"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
                <div className="flex items-center gap-4 text-xs text-ink-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-[#4f8ef7]" />
                    {community.memberCount}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MessageSquare className="h-3.5 w-3.5 text-accent-warm" />
                    {community.postCount}
                  </span>
                </div>

                <Link
                  href={`/communities/${community.slug}`}
                  className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-ink hover:text-accent"
                >
                  Explore
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
