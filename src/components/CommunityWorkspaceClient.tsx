"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  ArrowUpRight,
  BookOpen,
  Compass,
  HelpCircle,
  Loader2,
  MessageSquare,
  Send,
  Shield,
  Users,
} from "lucide-react";
import type {
  CommunityPostType,
  CommunityPostView,
  CommunityWorkspaceData,
} from "@/lib/communities";
import { JoinCommunityButton } from "@/components/JoinCommunityButton";

interface CommunityWorkspaceClientProps {
  data: CommunityWorkspaceData;
  isAuthenticated: boolean;
}

type TabKey = "feed" | "qa" | "members" | "opportunities" | "resources";

const POST_TYPE_LABELS: Record<CommunityPostType, { label: string; color: string }> = {
  DISCUSSION: { label: "Discussion", color: "text-[#4f8ef7] border-[#4f8ef7]/40 bg-[#4f8ef7]/10" },
  QUESTION: { label: "Question", color: "text-accent-warm border-accent-warm/40 bg-accent-warm/10" },
  ANNOUNCEMENT: { label: "Announcement", color: "text-accent border-accent/40 bg-accent/10" },
  SHOWCASE: { label: "Showcase", color: "text-accent-emerald border-accent-emerald/40 bg-accent-emerald/10" },
  RESOURCE: { label: "Resource", color: "text-ink border-border-strong bg-surface-elevated" },
};

export function CommunityWorkspaceClient({
  data,
  isAuthenticated,
}: CommunityWorkspaceClientProps) {
  const router = useRouter();
  const [tab, setTab] = React.useState<TabKey>("feed");
  const [posts, setPosts] = React.useState<CommunityPostView[]>(data.posts);

  // Composer state
  const [postType, setPostType] = React.useState<CommunityPostType>("DISCUSSION");
  const [title, setTitle] = React.useState("");
  const [body, setBody] = React.useState("");
  const [posting, setPosting] = React.useState(false);
  const [postError, setPostError] = React.useState<string | null>(null);

  // Reply state keyed by postId
  const [replyDrafts, setReplyDrafts] = React.useState<Record<string, string>>({});
  const [replyLoadingId, setReplyLoadingId] = React.useState<string | null>(null);

  const feedPosts = posts.filter((p) => p.type !== "QUESTION");
  const qaPosts = posts.filter((p) => p.type === "QUESTION");

  async function handleCreatePost(e: React.FormEvent, forcedType?: CommunityPostType) {
    e.preventDefault();
    if (!isAuthenticated) {
      router.push(`/login?next=/communities/${data.community.slug}`);
      return;
    }

    setPostError(null);
    setPosting(true);
    try {
      const res = await fetch("/api/communities/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          communityId: data.community.id,
          type: forcedType ?? postType,
          title,
          body,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        post?: CommunityPostView;
        error?: string;
      };
      if (!res.ok || !json.post) {
        setPostError(json.error ?? "Could not publish post.");
        return;
      }
      setPosts((prev) => [json.post!, ...prev]);
      setTitle("");
      setBody("");
      router.refresh();
    } finally {
      setPosting(false);
    }
  }

  async function handleAddComment(postId: string) {
    const text = (replyDrafts[postId] ?? "").trim();
    if (!text) return;
    if (!isAuthenticated) {
      router.push(`/login?next=/communities/${data.community.slug}`);
      return;
    }

    setReplyLoadingId(postId);
    try {
      const res = await fetch("/api/communities/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postId, body: text }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        comment?: CommunityPostView["comments"][number];
      };
      if (res.ok && json.comment) {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId
              ? { ...p, comments: [...p.comments, json.comment!] }
              : p
          )
        );
        setReplyDrafts((prev) => ({ ...prev, [postId]: "" }));
      }
    } finally {
      setReplyLoadingId(null);
    }
  }

  function renderPostList(list: CommunityPostView[], emptyText: string) {
    if (list.length === 0) {
      return (
        <div className="bento-card p-8 text-center text-sm text-ink-secondary">
          {emptyText}
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {list.map((post) => {
          const meta = POST_TYPE_LABELS[post.type];
          return (
            <article key={post.id} className="bento-card p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  {post.author.isAnonymous ? (
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-muted">
                      <Shield className="h-3.5 w-3.5 text-accent-emerald" />
                      {post.author.displayName}
                    </span>
                  ) : (
                    <Link
                      href={post.author.profileHref ?? "#"}
                      className="font-display text-xs font-semibold text-ink hover:text-accent"
                    >
                      {post.author.displayName}
                    </Link>
                  )}
                  <span className="rounded-md border border-border bg-surface-subtle px-2 py-0.5 font-mono text-[10px] text-ink-muted">
                    {post.author.level}
                  </span>
                </div>

                <span
                  className={`rounded-md border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${meta.color}`}
                >
                  {meta.label}
                </span>
              </div>

              <div>
                <h3 className="font-display text-lg font-semibold text-ink">
                  {post.title}
                </h3>
                <div className="prose prose-invert prose-sm mt-2 max-w-none text-ink-secondary">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {post.body}
                  </ReactMarkdown>
                </div>
              </div>

              {/* Comments Thread */}
              <div className="border-t border-border pt-4 space-y-3">
                {post.comments.length > 0 && (
                  <div className="space-y-2.5 pl-3 border-l border-border-strong">
                    {post.comments.map((comment) => (
                      <div
                        key={comment.id}
                        className="rounded-xl border border-border bg-surface-subtle p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          {comment.author.isAnonymous ? (
                            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-ink-muted">
                              <Shield className="h-3 w-3 text-accent-emerald" />
                              {comment.author.displayName}
                            </span>
                          ) : (
                            <Link
                              href={comment.author.profileHref ?? "#"}
                              className="font-semibold text-ink hover:text-accent"
                            >
                              {comment.author.displayName}
                            </Link>
                          )}
                          <span className="font-mono text-[10px] text-ink-muted">
                            {comment.author.level}
                          </span>
                        </div>
                        <div className="prose prose-invert prose-sm mt-1.5 max-w-none text-xs text-ink-secondary">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {comment.body}
                          </ReactMarkdown>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={replyDrafts[post.id] ?? ""}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({
                        ...prev,
                        [post.id]: e.target.value,
                      }))
                    }
                    placeholder={
                      isAuthenticated
                        ? "Write a helpful reply..."
                        : "Sign in to reply..."
                    }
                    className="flex-1 rounded-xl border border-border-strong bg-bg px-3.5 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddComment(post.id)}
                    disabled={replyLoadingId === post.id}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border-strong bg-surface-elevated px-3.5 py-2 font-mono text-xs font-semibold text-ink transition-colors hover:border-accent hover:text-accent disabled:opacity-60"
                  >
                    {replyLoadingId === post.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    Reply
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    );
  }

  const tabs: Array<{ key: TabKey; label: string; count?: number; icon: React.ComponentType<{ className?: string }> }> = [
    { key: "feed", label: "Feed", count: feedPosts.length, icon: MessageSquare },
    { key: "qa", label: "Q&A", count: qaPosts.length, icon: HelpCircle },
    { key: "members", label: "Members", count: data.members.length, icon: Users },
    { key: "opportunities", label: "Opportunities", count: data.opportunities.length, icon: Compass },
    { key: "resources", label: "Resources", count: data.resources.length, icon: BookOpen },
  ];

  return (
    <div className="space-y-6">
      {/* Community Identity Header */}
      <div
        className="bento-card p-6 sm:p-8"
        style={{
          background: `radial-gradient(110% 90% at 85% 0%, color-mix(in srgb, ${data.community.accentHex} 20%, transparent), var(--theme-surface) 62%)`,
          borderColor: `color-mix(in srgb, ${data.community.accentHex} 38%, var(--theme-border))`,
        }}
      >
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className="rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider"
                style={{
                  backgroundColor: `color-mix(in srgb, ${data.community.accentHex} 18%, transparent)`,
                  color: data.community.accentHex,
                }}
              >
                {data.community.topic}
              </span>
              <span className="font-mono text-xs text-ink-muted">
                {data.memberCount} members
              </span>
            </div>

            <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink">
              {data.community.name}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
              {data.community.description}
            </p>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {data.community.technologies.map((tech) => (
                <span
                  key={tech}
                  className="rounded-md border border-border-strong bg-bg/70 px-2.5 py-1 font-mono text-[11px] text-ink"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <JoinCommunityButton
              communityId={data.community.id}
              initialJoined={data.isJoined}
              isAuthenticated={isAuthenticated}
            />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors ${
                active
                  ? "border-accent bg-accent text-accent-ink"
                  : "border-border bg-surface text-ink-secondary hover:border-border-strong hover:text-ink"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
              {typeof item.count === "number" && (
                <span
                  className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] ${
                    active ? "bg-black/15 text-accent-ink" : "bg-surface-elevated text-ink-muted"
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Feed & Q&A */}
      {(tab === "feed" || tab === "qa") && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-4">
            {tab === "feed"
              ? renderPostList(
                  feedPosts,
                  "No discussions in this community yet. Start the first conversation!"
                )
              : renderPostList(
                  qaPosts,
                  "No questions asked here yet. Ask a question to get peer help."
                )}
          </div>

          <div className="lg:col-span-4">
            <form
              onSubmit={(e) =>
                handleCreatePost(e, tab === "qa" ? "QUESTION" : undefined)
              }
              className="bento-card p-5 space-y-4 sticky top-24"
            >
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-accent">
                  {tab === "qa" ? "Ask the Community" : "Share with Community"}
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  {tab === "qa"
                    ? "Ask topic questions—note that issue-specific help threads live in the Help Forum."
                    : "Share helpful updates, learning takeaways, or showcases."}
                </p>
              </div>

              {postError && (
                <div className="rounded-xl border border-accent-rose/40 bg-accent-rose/10 px-3 py-2 text-xs text-ink">
                  {postError}
                </div>
              )}

              {tab === "feed" && (
                <select
                  value={postType}
                  onChange={(e) =>
                    setPostType(e.target.value as CommunityPostType)
                  }
                  className="w-full rounded-xl border border-border-strong bg-bg px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
                >
                  <option value="DISCUSSION">Discussion</option>
                  <option value="SHOWCASE">Project Showcase</option>
                  <option value="RESOURCE">Learning Resource</option>
                  <option value="ANNOUNCEMENT">Announcement</option>
                </select>
              )}

              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  tab === "qa" ? "Question title..." : "Post title..."
                }
                className="w-full rounded-xl border border-border-strong bg-bg px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
              />

              <textarea
                required
                rows={4}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write clearly using Markdown if helpful..."
                className="w-full rounded-xl border border-border-strong bg-bg px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
              />

              <button
                type="submit"
                disabled={posting}
                className="brutal-btn flex w-full cursor-pointer items-center justify-center gap-2 bg-accent py-2.5 text-xs font-semibold text-accent-ink disabled:opacity-60"
              >
                {posting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {isAuthenticated
                  ? tab === "qa"
                    ? "Post Question"
                    : "Publish Post"
                  : "Log in to Post"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Member Directory */}
      {tab === "members" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.members.length === 0 ? (
            <div className="bento-card p-8 text-sm text-ink-secondary sm:col-span-2 lg:col-span-3">
              No members have joined this community yet.
            </div>
          ) : (
            data.members.map((member, idx) => (
              <div
                key={member.author.profileHref ?? `anon_${idx}`}
                className="bento-card p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    {member.author.isAnonymous ? (
                      <span className="inline-flex items-center gap-1.5 font-display text-sm font-semibold text-ink-muted">
                        <Shield className="h-4 w-4 text-accent-emerald" />
                        {member.author.displayName}
                      </span>
                    ) : (
                      <Link
                        href={member.author.profileHref ?? "#"}
                        className="font-display text-base font-semibold text-ink hover:text-accent"
                      >
                        {member.author.displayName}
                      </Link>
                    )}
                    <span className="rounded-md border border-border bg-surface-subtle px-2 py-0.5 font-mono text-[10px] text-accent">
                      {member.author.level}
                    </span>
                  </div>

                  {member.author.githubUsername && (
                    <p className="mt-1 font-mono text-xs text-ink-muted">
                      @{member.author.githubUsername}
                    </p>
                  )}

                  {!member.author.isAnonymous && member.skills.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {member.skills.slice(0, 4).map((skill) => (
                        <span
                          key={skill}
                          className="rounded-md border border-border bg-bg px-2 py-0.5 font-mono text-[10px] text-ink-secondary"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-ink-muted">
                  <span>{member.prsMergedCount} merged PRs</span>
                  {!member.author.isAnonymous && member.author.profileHref && (
                    <Link
                      href={member.author.profileHref}
                      className="font-mono text-[11px] font-semibold text-ink hover:text-accent"
                    >
                      View profile →
                    </Link>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Open-Source Opportunities */}
      {tab === "opportunities" && (
        <div className="grid gap-4 md:grid-cols-2">
          {data.opportunities.length === 0 ? (
            <div className="bento-card p-8 text-sm text-ink-secondary md:col-span-2">
              More repositories and live GitHub discovery arrive in Phase 3.
            </div>
          ) : (
            data.opportunities.map((opp) => (
              <div
                key={opp.id}
                className="bento-card p-6 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-accent-warm">
                      {opp.orgName}
                    </span>
                    {opp.programTag && (
                      <span className="rounded-md border border-border-strong bg-surface-subtle px-2 py-0.5 font-mono text-[10px] text-ink-secondary">
                        {opp.programTag}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 font-display text-lg font-semibold text-ink">
                    {opp.repoFullName}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                    {opp.description}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {opp.technologies.map((tech) => (
                      <span
                        key={tech}
                        className="rounded-md border border-border bg-bg px-2 py-0.5 font-mono text-[10px] text-ink-muted"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                <a
                  href={opp.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-accent hover:underline"
                >
                  Open repository on GitHub
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
            ))
          )}
        </div>
      )}

      {/* Learning Resources */}
      {tab === "resources" && (
        <div className="grid gap-4 md:grid-cols-2">
          {data.resources.length === 0 ? (
            <div className="bento-card p-8 text-sm text-ink-secondary md:col-span-2">
              Community resources will appear here soon.
            </div>
          ) : (
            data.resources.map((res) => (
              <a
                key={res.id}
                href={res.url}
                target="_blank"
                rel="noreferrer"
                className="bento-card p-6 flex flex-col justify-between gap-4 hover:border-accent-emerald"
              >
                <div>
                  <span className="rounded-md border border-accent-emerald/40 bg-accent-emerald/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-accent-emerald">
                    {res.resourceType}
                  </span>
                  <h3 className="mt-3 font-display text-lg font-semibold text-ink">
                    {res.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                    {res.description}
                  </p>
                </div>

                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-accent-emerald">
                  Open resource
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </a>
            ))
          )}
        </div>
      )}
    </div>
  );
}
