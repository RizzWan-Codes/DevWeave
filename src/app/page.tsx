import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Compass,
  GitPullRequest,
  Layers,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  Terminal,
  Users,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { SessionNavbar } from "@/components/SessionNavbar";
import { TickMeter } from "@/components/TickMeter";
import { GlowCommunityCard } from "@/components/ui/glow-community-card";
import { INTEREST_AREAS } from "@/lib/catalog";

const COMMUNITY_CARD_ACCENTS = [
  "#4f8ef7", // Cobalt Blue
  "#39b98a", // Sage Emerald
  "#b8e62e", // Acid Lime
  "#e59a54", // Warm Ochre
];

export default function HomePage() {
  const journeySteps = [
    { step: "01", label: "Discover Communities" },
    { step: "02", label: "Connect" },
    { step: "03", label: "Learn" },
    { step: "04", label: "Help One Another" },
    { step: "05", label: "Contribute" },
    { step: "06", label: "Grow Together" },
  ];

  const comparisonRows = [
    {
      barrier: "Developers don't know where peers in their stack actually gather.",
      solution:
        "14+ interest-based communities across Python, AI & ML, Web Dev, DSA, Systems, Security, and more.",
    },
    {
      barrier: "Issues have cryptic descriptions, unclear scope, or hidden WIP comments.",
      solution:
        "GitHub discovery + comment search with 0–10 AI difficulty scoring and honest claim-uncertainty signals.",
    },
    {
      barrier: "Beginners feel intimidated asking questions publicly or getting stuck alone.",
      solution:
        "Structured issue-specific help threads plus a privacy toggle that masks your public identity anytime.",
    },
    {
      barrier: "AI tools either spoil everything or hallucinate files that don't exist.",
      solution:
        "Repo-grounded progressive hints (1st hint free) that give less hand-holding as your level grows.",
    },
  ];

  const hintTiers = [
    {
      level: "Beginner",
      badge: "Explicit Pointer",
      example:
        "Check validate_input() inside src/validator.py. It skips empty-string edge cases before parsing.",
    },
    {
      level: "Intermediate",
      badge: "Module Direction",
      example:
        "This bug appears inside input validation. Inspect the validation and request-parsing modules.",
    },
    {
      level: "Advanced",
      badge: "Architectural Layer",
      example:
        "Trace how the input-processing layer normalizes edge payloads before downstream serialization.",
    },
  ];

  const userRoles = [
    {
      code: "A",
      title: "First-Time Contributors",
      copy: "Welcoming guilds, clear issue explanations, targeted Boot.dev prep, and zero-judgment help threads.",
    },
    {
      code: "B",
      title: "Intermediate Builders",
      copy: "Explore larger repositories, compare missing skills, and collaborate directly with peers in your stack.",
    },
    {
      code: "C",
      title: "Experienced Contributors",
      copy: "Showcase verified merged PRs, discover new projects, and guide rising developers.",
    },
    {
      code: "D",
      title: "Mentors & Helpers",
      copy: "Answer issue-specific questions, review approaches, and earn reputation for meaningful support.",
    },
  ];

  return (
    <div className="min-h-screen bg-bg text-ink flex flex-col">
      <Suspense fallback={<Navbar activePath="/" />}>
        <SessionNavbar activePath="/" />
      </Suspense>

      <main className="flex-1">
        {/* HERO — Architectural Split Layout (Brutalist + Bento Preview) */}
        <section className="relative border-b border-border swiss-grid-bg">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-22">
            <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
              {/* Left Copy Column */}
              <div className="lg:col-span-7">
                <div className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-border-strong bg-surface px-3.5 py-1.5">
                  <span className="h-2 w-2 rounded-full bg-accent" />
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-secondary">
                    Community-First Open Source
                  </span>
                </div>

                <h1 className="font-display text-4xl font-semibold leading-[1.05] tracking-tight text-ink sm:text-5xl lg:text-6xl">
                  Your first contribution is just the beginning.
                  <span className="mt-2 block text-ink-muted">
                    You don&apos;t have to make it alone.
                  </span>
                </h1>

                <p className="mt-6 max-w-xl text-base leading-relaxed text-ink-secondary">
                  DevWeave brings developers together inside interest-based
                  communities, turns confusing GitHub issues into clear starting
                  points with repo-grounded AI, and connects you with peers when
                  you get stuck.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <Link
                    href="/login?mode=signup"
                    className="brutal-btn inline-flex items-center gap-2 bg-accent px-6 py-3 text-sm font-semibold text-accent-ink"
                  >
                    Start Collaborating
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-2 rounded-lg border border-border-strong bg-surface px-6 py-3 text-sm font-medium text-ink transition-colors hover:border-ink"
                  >
                    Log in
                  </Link>
                </div>

                {/* Brutalist Spec Strip */}
                <div className="mt-10 grid grid-cols-3 overflow-hidden rounded-xl border border-border-strong bg-surface">
                  <div className="border-r border-border-strong p-4">
                    <p className="font-display text-2xl font-semibold tabular-nums text-ink">
                      14+
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                      Tech Communities
                    </p>
                  </div>
                  <div className="border-r border-border-strong p-4">
                    <p className="font-display text-2xl font-semibold tabular-nums text-accent">
                      Free #1
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                      Progressive Hint
                    </p>
                  </div>
                  <div className="p-4">
                    <p className="font-display text-2xl font-semibold text-accent-emerald">
                      GitHub
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                      Verified Merges
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Live Workspace Preview Stack */}
              <div className="lg:col-span-5 space-y-4">
                <div className="brutal-card-accent p-5">
                  <div className="flex items-center justify-between border-b border-border pb-3">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-accent">
                      Issue Assessment Preview
                    </span>
                    <span className="rounded-md border border-border-strong bg-surface px-2.5 py-0.5 font-mono text-[11px] text-ink-secondary">
                      Score 3.2 / 10 · Beginner
                    </span>
                  </div>

                  <p className="mt-3.5 font-display text-base font-semibold text-ink">
                    Fix empty-payload validation in request parser
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                    Maintainer clarified in comment #4 that tests belong in{" "}
                    <span className="text-ink font-medium">tests/test_parser.py</span>.
                    No linked PRs detected yet.
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    <span className="rounded-md border border-accent-emerald/40 bg-accent-emerald/10 px-2.5 py-0.5 text-[11px] font-medium text-accent-emerald">
                      Skill Present: Python
                    </span>
                    <span className="rounded-md border border-accent-warm/40 bg-accent-warm/10 px-2.5 py-0.5 text-[11px] font-medium text-accent-warm">
                      Gap: pytest fixtures
                    </span>
                  </div>

                  <div className="mt-4 border-t border-border pt-3 flex items-center justify-between text-xs">
                    <span className="text-ink-muted">
                      1st contextual hint unlocked free
                    </span>
                    <span className="font-mono font-semibold text-accent">
                      Hint Ready →
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bento-card bento-tone-warm p-4">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-secondary">
                      Issue Help Thread
                    </span>
                    <p className="mt-2 text-xs font-medium text-ink">
                      &ldquo;Stuck reproducing test failure locally&rdquo;
                    </p>
                    <p className="mt-2 font-mono text-[11px] text-ink-muted">
                      3 peer replies · Anonymous mode ON
                    </p>
                  </div>

                  <div className="bento-card bento-tone-emerald p-4">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-secondary">
                      PR Verification
                    </span>
                    <p className="mt-2 font-display text-2xl font-semibold tabular-nums text-ink">
                      +180 XP
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-accent-emerald">
                      Awarded on maintainer merge
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 01 — Glowing Interest-Based Communities Grid */}
        <section
          id="communities"
          className="border-b border-border bg-surface-subtle"
        >
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
            <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-accent">
                  01 // Interest-Based Communities
                </p>
                <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                  Every technical domain has its own home.
                </h2>
              </div>
              <p className="max-w-md text-sm text-ink-secondary">
                Browse publicly, join multiple communities at once, share
                resources, ask questions, and meet developers building in the
                same stack.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {INTEREST_AREAS.slice(0, 12).map((community, idx) => (
                <GlowCommunityCard
                  key={community.slug}
                  index={idx}
                  name={community.name}
                  topic={community.topic}
                  tagline={community.tagline}
                  technologies={community.technologies}
                  accentHex={
                    COMMUNITY_CARD_ACCENTS[idx % COMMUNITY_CARD_ACCENTS.length]
                  }
                />
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-strong bg-surface px-5 py-3.5 text-xs">
              <span className="text-ink-secondary">
                Plus <strong className="text-ink">UI/UX &amp; Design</strong>,{" "}
                <strong className="text-ink">Open-Source Beginners</strong>, and
                feeds, Q&amp;A, member directories, repositories &amp; learning
                resources inside every community.
              </span>
              <Link
                href="/login?mode=signup"
                className="font-mono text-xs font-semibold uppercase tracking-wider text-accent hover:underline"
              >
                Join your communities →
              </Link>
            </div>
          </div>
        </section>

        {/* SECTION 02 — Core Platform Bento Grid */}
        <section
          id="features"
          className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20"
        >
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">
                02 // Core System Pillars
              </p>
              <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                Community, discovery, AI &amp; growth in one loop.
              </h2>
            </div>
            <p className="max-w-md text-sm text-ink-secondary">
              Built to help contributors connect, learn what&apos;s missing, get
              unstuck together, and prove real progress.
            </p>
          </div>

          {/* Top 4 Bento Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="bento-card bento-tone-lime p-6 flex flex-col justify-between min-h-[210px]">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-secondary">
                  Community Hubs
                </span>
                <Users className="h-4 w-4 text-accent" />
              </div>
              <div>
                <p className="font-display text-4xl font-semibold tabular-nums text-ink">
                  Feed + Q&amp;A
                </p>
                <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                  Member directories, showcases, and ongoing technical discussion
                  around shared domains.
                </p>
              </div>
            </div>

            <div className="bento-card p-6 flex flex-col justify-between min-h-[210px]">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                  Issue Discovery
                </span>
                <Compass className="h-4 w-4 text-accent" />
              </div>
              <div>
                <div className="flex items-baseline justify-between">
                  <p className="font-display text-3xl font-semibold text-ink">
                    Live Search
                  </p>
                  <span className="font-mono text-xs font-semibold text-accent">
                    + Comments
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-ink-muted">
                  Filter by language, labels, activity, and maintainer comments.
                </p>
                <TickMeter total={24} filled={17} tone="accent" className="mt-4" />
              </div>
            </div>

            <div className="bento-card p-6 flex flex-col justify-between min-h-[210px]">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                  Issue Help Forum
                </span>
                <MessageSquareText className="h-4 w-4 text-accent-warm" />
              </div>
              <div>
                <p className="font-display text-2xl font-semibold text-ink">
                  Issue-Tied Help
                </p>
                <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                  Post what you&apos;ve tried and link the exact GitHub issue so
                  peers can debug with real context.
                </p>
              </div>
            </div>

            <div className="bento-card p-6 flex flex-col justify-between min-h-[210px]">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                  Verified Progress
                </span>
                <GitPullRequest className="h-4 w-4 text-accent-emerald" />
              </div>
              <div>
                <div className="flex items-baseline justify-between">
                  <p className="font-display text-3xl font-semibold text-ink">
                    GitHub
                  </p>
                  <span className="font-mono text-xs font-semibold text-accent-emerald">
                    Anti-Exploit
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-ink-muted">
                  Raised, closed, and merged PRs tracked separately.
                </p>
                <TickMeter
                  total={24}
                  filled={21}
                  tone="emerald"
                  className="mt-4"
                />
              </div>
            </div>
          </div>

          {/* Bottom 3 Bento Panels */}
          <div className="mt-4 grid gap-4 lg:grid-cols-12">
            <div className="bento-card bento-tone-warm p-7 lg:col-span-5 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-secondary">
                  Core Journey
                </span>
                <Layers className="h-4 w-4 text-accent-warm" />
              </div>

              <div className="my-6">
                <h3 className="font-display text-2xl font-semibold text-ink">
                  Built so newcomers become mentors.
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                  Every member can contribute knowledge, share debugging tips,
                  and support peers from day one.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {journeySteps.map((s) => (
                  <div
                    key={s.step}
                    className="rounded-xl border border-border-strong/70 bg-bg/65 px-3 py-2.5"
                  >
                    <span className="font-mono text-[10px] font-semibold text-accent-warm">
                      {s.step}
                    </span>
                    <p className="mt-0.5 text-xs font-medium text-ink">
                      {s.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bento-card p-7 lg:col-span-4 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                  Backboard.io + Boot.dev
                </span>
                <BookOpen className="h-4 w-4 text-accent" />
              </div>

              <div className="my-6 space-y-3.5">
                <div className="rounded-xl border border-border bg-surface-subtle p-4">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-accent">
                    Skill-Match Breakdown
                  </p>
                  <p className="mt-1.5 text-sm text-ink-secondary">
                    Shows skills you already have, partially know, or are
                    missing before you commit to an issue.
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-surface-subtle p-4">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-accent-warm">
                    Targeted Learning Gaps
                  </p>
                  <p className="mt-1.5 text-sm text-ink-secondary">
                    Recommends genuine Boot.dev resources for missing concepts,
                    not random language-matched courses.
                  </p>
                </div>
              </div>

              <p className="font-mono text-xs text-ink-muted">
                AI lowers barriers without replacing human connection.
              </p>
            </div>

            <div className="bento-card bento-tone-emerald p-7 lg:col-span-3 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-secondary">
                  Privacy &amp; Boundaries
                </span>
                <ShieldCheck className="h-4 w-4 text-accent-emerald" />
              </div>

              <div className="my-6 space-y-3">
                <h3 className="font-display text-xl font-semibold text-ink">
                  Safe by design.
                </h3>
                <ul className="space-y-2.5 text-xs leading-relaxed text-ink-secondary">
                  <li className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-emerald" />
                    Hide your public display name, avatar, and profile link
                    whenever you want.
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-emerald" />
                    Public issue-specific discussions only—no private DMs,
                    chats, or calls.
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-emerald" />
                    Honest uncertainty flags when unassigned issues show active
                    comments or PRs.
                  </li>
                </ul>
              </div>

              <Link
                href="/login?mode=signup"
                className="inline-flex items-center justify-between rounded-lg border border-border-strong bg-bg/75 px-4 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-ink transition-colors hover:border-accent-emerald"
              >
                <span>Create Profile</span>
                <ArrowUpRight className="h-4 w-4 text-accent-emerald" />
              </Link>
            </div>
          </div>
        </section>

        {/* SECTION 03 — Brutalist Comparison Grid (Why DevWeave Exists) */}
        <section
          id="comparison"
          className="border-y border-border bg-surface-subtle"
        >
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
            <div className="mb-8">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-accent-warm">
                03 // The Problem &amp; The Fix
              </p>
              <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                Why beginners bounce off open source—and how DevWeave changes it.
              </h2>
            </div>

            <div className="overflow-hidden rounded-2xl border border-border-strong bg-surface">
              <div className="grid border-b border-border-strong bg-bg/70 sm:grid-cols-2">
                <div className="border-b border-border-strong px-6 py-3.5 sm:border-b-0 sm:border-r">
                  <span className="font-mono text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Without DevWeave
                  </span>
                </div>
                <div className="px-6 py-3.5">
                  <span className="font-mono text-xs font-semibold uppercase tracking-wider text-accent">
                    With DevWeave
                  </span>
                </div>
              </div>

              {comparisonRows.map((row, idx) => (
                <div
                  key={idx}
                  className="grid border-b border-border last:border-b-0 sm:grid-cols-2"
                >
                  <div className="border-b border-border px-6 py-5 text-sm text-ink-muted sm:border-b-0 sm:border-r">
                    {row.barrier}
                  </div>
                  <div className="px-6 py-5 text-sm text-ink">
                    {row.solution}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 04 — Progressive Hints & Contributor Roles (Brutalist + Bento Mix) */}
        <section
          id="hints"
          className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20"
        >
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">
                04 // Progressive AI &amp; Community Roles
              </p>
              <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                Guidance that grows your independence.
              </h2>
            </div>
            <p className="max-w-md text-sm text-ink-secondary">
              First hint is always free and tailored to your level. Extra hints
              can be unlocked using coins earned from meaningful participation.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {hintTiers.map((tier) => (
              <div key={tier.level} className="brutal-box p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between border-b border-border pb-3">
                    <span className="font-display text-base font-semibold text-ink">
                      {tier.level}
                    </span>
                    <span className="rounded-md border border-border-strong bg-surface-subtle px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-accent">
                      {tier.badge}
                    </span>
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-ink-secondary">
                    &ldquo;{tier.example}&rdquo;
                  </p>
                </div>
                <div className="mt-5 flex items-center gap-2 font-mono text-[11px] text-ink-muted">
                  <Terminal className="h-3.5 w-3.5 text-accent" />
                  <span>Grounded in real repo context</span>
                </div>
              </div>
            ))}
          </div>

          {/* 4 Contributor Archetypes */}
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {userRoles.map((role) => (
              <div
                key={role.code}
                className="bento-card p-5 flex flex-col justify-between"
              >
                <div className="flex items-center justify-between">
                  <span className="grid h-7 w-7 place-items-center rounded-lg border border-border-strong bg-surface-subtle font-mono text-xs font-bold text-accent-warm">
                    {role.code}
                  </span>
                  <Sparkles className="h-3.5 w-3.5 text-ink-muted" />
                </div>
                <div className="mt-4">
                  <h3 className="font-display text-base font-semibold text-ink">
                    {role.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                    {role.copy}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 05 — Brutalist Closing CTA Band */}
        <section className="border-t border-border bg-surface-subtle">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
            <div className="brutal-card-accent p-8 sm:p-12 flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-accent">
                  Ready To Contribute
                </p>
                <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                  Find your community. Ship your first PR together.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
                  Create your DevWeave profile in under a minute—choose your
                  skills, explore matching communities, and start learning in
                  the open.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4 shrink-0">
                <Link
                  href="/login?mode=signup"
                  className="brutal-btn inline-flex items-center gap-2 bg-accent px-6 py-3.5 text-sm font-semibold text-accent-ink"
                >
                  Create Free Account
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/login"
                  className="rounded-lg border border-border-strong bg-surface px-6 py-3.5 text-sm font-medium text-ink transition-colors hover:border-ink"
                >
                  Log in
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-bg">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-5 py-8 sm:flex-row sm:items-center sm:px-8">
          <div className="flex items-center gap-3">
            <Image
              src="/logo.png"
              alt="DevWeave logo"
              width={28}
              height={28}
              className="h-7 w-7 rounded-md border border-border-strong object-cover"
            />
            <span className="font-display text-sm font-semibold text-ink">
              DevWeave
            </span>
            <span className="text-xs text-ink-muted">
              Community-first open-source collaboration.
            </span>
          </div>
          <div className="flex items-center gap-6">
            <Link
              href="/#communities"
              className="font-mono text-xs uppercase tracking-wider text-ink-muted hover:text-ink"
            >
              Communities
            </Link>
            <Link
              href="/login"
              className="font-mono text-xs font-semibold uppercase tracking-wider text-accent hover:underline"
            >
              Log in / Sign up →
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
