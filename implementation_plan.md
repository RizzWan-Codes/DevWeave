# DevWeave — Phase-Wise Implementation Plan

> **Execution Mode**: Strictly **one phase at a time**. Pause at each phase boundary for review before starting the next phase.
> **Challenge**: CSC Winter Sparkathon — *"Build technology that brings people together or helps people support one another."*
> **Core Journey**: `Discover Communities → Connect → Learn → Help One Another → Contribute → Grow Together`

---

## Tech Stack Summary
- **Frontend & Backend**: Next.js (App Router, TypeScript), Tailwind CSS, `shadcn/ui`, `lucide-react`, `react-markdown` + `remark-gfm`, `zod`
- **Database & Auth**: **Firebase Auth** (Email/Password + optional GitHub OAuth) + **Cloud Firestore** (accessed server-side via `firebase-admin`, with `dw_session` HttpOnly session cookies and `firestore.rules`)
- **External Integrations**: GitHub REST/GraphQL (`octokit`), **Backboard.io** (AI intelligence & progressive hints), **Boot.dev** (skill-gap learning catalog)
- **Deployment**: Vercel + Firebase (+ optional `Gen.xyz` domain)

---

## Phase 1 — Project Setup, Firebase Auth, Firestore Model & Onboarding
**Goal**: Running Next.js + Firebase Auth + Cloud Firestore application with session cookies, `firestore.rules`, privacy serializer, and user onboarding.

### Deliverables
1. **Next.js Project, Theme System & Fonts**:
   - Next.js App Router (TypeScript, Tailwind CSS v4, ESLint) with `Poppins`, `Inter`, and `Arimo` (Google Fonts).
   - Centralized `:root` CSS variables in `src/styles/theme.css` (Obsidian, Bone White, Acid Lime, Warm Ochre, Sage Emerald — zero purple/violet).
2. **Firebase Auth + Admin SDK + `firestore.rules`**:
   - Server-only `firebase-admin` (`src/lib/firebase/admin.ts`) + `.env`-sourced Web SDK config (`src/lib/firebase/env.ts` passed from Server Components so zero keys live in frontend source).
   - HttpOnly `dw_session` cookie exchange (`/api/auth/session`, `/auth/signout`, `src/proxy.ts`).
   - Production `firestore.rules` authored via `firestore-rules-author`.
   - Shared `toPublicAuthor` privacy serializer + XP/level config.
3. **Landing, Login/Signup, Onboarding & Initial Bento Dashboard**:
   - Minimalist + ~40% brutalist rounded landing page (`/`).
   - Unified Login / Sign Up (`/login`) with Email/Password + optional GitHub OAuth.
   - 3-step Onboarding (`/onboarding`) + Bento Dashboard (`/dashboard`) showing starter recommendations.

### Phase 1 Exit Criteria
- `tsc --noEmit`, `npm run lint`, and `npm run build` pass cleanly.
- User can sign up/log in, complete onboarding (with or without GitHub), persist profile + idempotent onboarding XP/coins in Firestore, and view personalized dashboard recommendations.

---

## Phase 2 — Interest-Based Communities, Profiles & Privacy Controls
**Goal**: Deliver the primary community pillar, contributor discovery, following, and consistent identity-hiding controls in Firestore.

### Deliverables
1. **Starter Communities Seed**:
   - Seed core communities in Firestore (`communities`, `communityPosts`, `communityOpportunities`, `communityResources`): Python, AI & ML, DSA, Web Development, JS/TS, C/C++, Java, Cybersecurity, Data Science, Cloud & DevOps, Mobile, Game Dev, UI/UX, Open-Source Beginners.
2. **Community Discovery (`/communities`)**:
   - Search and filter by topic, programming language, and interest; public preview access without forcing membership.
3. **Community Workspace (`/communities/[slug]`)**:
   - Identity header + Join/Leave controls (`communityMembers`).
   - **Feed**, **Q&A**, **Member Directory** (masked via `toPublicAuthor`), **Open-Source Opportunities**, and **Learning Resources** tabs.
4. **Contributor Profiles (`/u/[id]`), Following & Privacy Settings (`/settings`)**:
   - Separate displays for PRs Raised, PRs Merged, and Successful Contributions, alongside skills, interests, XP/level, optional coins, and joined communities.
   - Follow / Unfollow (`follows`) + global `hideIdentity` toggle enforced server-side everywhere.
   - *(Hard boundary check: zero 1-on-1 DMs, group chats, voice calls, or video calls.)*

### Phase 2 Exit Criteria
- Users can browse communities publicly, join/leave multiple communities, post/reply in community feeds & Q&A, follow contributors, and toggle `hideIdentity` with immediate masking everywhere.

---

## Phase 3 — GitHub Discovery Engine & Issue Contribution Workspace
**Goal**: Connect real GitHub repositories, organizations, issues, and comment search into an actionable contribution workspace.

### Deliverables
1. **Server-Side GitHub Client & Firestore Cache (`src/lib/github/`)**:
   - `Octokit` REST + GraphQL service with `cachedRepoContexts` in Firestore for rate-limit safety.
   - Repo context fetcher (`README.md`, `CONTRIBUTING.md`, file tree snapshot).
2. **Discovery Engine (`/discover`)**:
   - **Issues Search & Filters**: language, repo/org, community/domain, difficulty, labels, assignment status, activity — plus **issue & comment search**.
   - **Organizations & Repositories**: discover GitHub orgs, foundations, and GSoC/MLH-style projects with honest source links and no implied endorsement.
   - Clear claim-uncertainty notices when unassigned issues have active comments or linked PRs.
3. **Dedicated Issue Detail & Contribution Workspace (`/issues/[owner]/[repo]/[number]`)**:
   - Issue body, labels, assignees, comments, linked PRs, GitHub source link, uncertainty banner, adapted contribution steps, and advisory PR drafting helper.

### Phase 3 Exit Criteria
- Live GitHub searches (including comment matches) and repo/issue pages load cleanly with cached context, uncertainty warnings, and adapted contribution steps.

---

## Phase 4 — Backboard.io AI Intelligence, Progressive Hints & Boot.dev Learning
**Goal**: Add meaningful, grounded AI issue analysis, level-scaled progressive hints, and skill-gap learning recommendations.

### Deliverables
1. **Backboard.io Adapter (`src/lib/ai/backboard.ts`)**:
   - Server-side integration with strict `zod` validation and grounded repo/issue/comment context (`issueAssessments` collection).
   - Difficulty score (`0–10`) + band + explanation, skill matching (`Present`, `Partially Familiar`, `Potentially Missing`), community/repo relevance, and faithful issue summary.
2. **Progressive AI Hint System**:
   - **Hint #1 free** on issue start, scaled to user level (`Beginner` → file/function; `Intermediate` → module; `Advanced` → architectural layer).
   - **Extra Hints (#2, #3)** unlocked via Firestore transaction (`coins >= cost` check + `rewardLedger` + deterministic `unlockedHints/{uid}_{issueKey}_{hintIndex}`).
3. **Boot.dev Skill-Gap Catalog & Matcher (`src/lib/learning/bootdev.ts`)**:
   - Curated real Boot.dev courses matched specifically to missing conceptual skill gaps required by the issue.

### Phase 4 Exit Criteria
- Opening an issue displays grounded AI difficulty score, skill match, explanation, 1 free level-appropriate hint, working coin-gated extra hints, and targeted Boot.dev gap recommendations.

---

## Phase 5 — Issue-Specific Help Forum, PR Verification & Gamification
**Goal**: Enable issue-tied peer collaboration and trustworthy GitHub-verified contribution rewards.

### Deliverables
1. **Issue-Specific Help Forum (`/help` + embedded in Issue Detail)**:
   - Distinct from general community feeds (`helpPosts`, `helpComments`); structured form (title, linked GitHub issue & repo, problem description, what was tried, help type).
   - Threaded comments, "Mark Helpful" recognition, and clickable author profiles respecting `hideIdentity`.
2. **GitHub PR Verification & Reward Engine (`src/lib/github/verify-pr.ts`)**:
   - Submit PR URL or sync PRs from linked GitHub account.
   - Verify ownership & live state (`OPEN`, `CLOSED_UNMERGED`, `MERGED`) via GitHub API.
   - Firestore transaction with deterministic `trackedPullRequests/{githubPrId}` & `rewardLedger/{idempotencyKey}` preventing duplicate rewards.
3. **Live Profile & Dashboard Updates**:
   - Updated verified stats, XP/level progress, coin balance (respecting `showCoins`), and contribution history.

### Phase 5 Exit Criteria
- Users can post issue-specific help requests, exchange threaded answers with privacy masking, and verify real GitHub PR statuses without duplicate reward exploits.

---

## Phase 6 — Final Polish, Testing, Deployment & Demo Readiness
**Goal**: Harden reliability, audit `firestore.rules`, verify all product boundaries, deploy to production, and prepare for the Sparkathon demo.

### Deliverables
1. **Automated Tests & Security Audit**:
   - Unit/integration tests for `toPublicAuthor` privacy masking, atomic coin deduction, Boot.dev gap matching, and PR verification idempotency.
   - Audit `firestore.rules` with `firebase-security-rules-auditor` skill + run `tsc --noEmit`, ESLint, and `next build`.
2. **Boundary & Quality Polish**:
   - Verify zero excluded features (no DMs/chats/calls, no unverified sponsor logos).
   - Polish loading skeletons, empty states, error handling, and mobile responsiveness.
3. **Production Deployment & Demo Prep**:
   - Deploy to **Vercel** wired to **Firebase Auth + Cloud Firestore** (+ optional **Gen.xyz** domain).
   - End-to-end smoke test of the crisp Sparkathon main-feature demo flow.

### Phase 6 Exit Criteria
- All tests, rules audits, typechecks, lint, and `next build` pass cleanly; deployed URL runs the full Sparkathon demo flow smoothly.
