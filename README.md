<div align="center">

# DevWeave

**Community-First Open Source**

*Bringing developers together to discover stack-matched organizations and repositories, close skill gaps, help one another on real issues, and track verified pull requests.*

[![Live Website](https://img.shields.io/badge/Live%20Site-devweaveweb.xyz-b8e62e?style=for-the-badge&labelColor=0b0e11)](https://devweaveweb.xyz)
[![License: Private](https://img.shields.io/badge/Built%20For-CSC%20Winter%20Sparkathon-39b98a?style=for-the-badge&labelColor=0b0e11)](https://devweaveweb.xyz)

</div>

---

## Tech Stack

<div align="center">

![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22.x-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)

![Firebase Auth](https://img.shields.io/badge/Firebase_Auth-Session_Cookies-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)
![Cloud Firestore](https://img.shields.io/badge/Cloud_Firestore-Atomic_Ledger-FF9100?style=for-the-badge&logo=firebase&logoColor=white)
![GitHub REST API](https://img.shields.io/badge/GitHub_API-Octokit-181717?style=for-the-badge&logo=github&logoColor=white)
![Zod](https://img.shields.io/badge/Zod-Schema_Validation-3E67B1?style=for-the-badge&logo=zod&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-Deployment-000000?style=for-the-badge&logo=vercel&logoColor=white)

![Backboard.io](https://img.shields.io/badge/Backboard.io-Primary_AI-4F8EF7?style=for-the-badge)
![OpenAI](https://img.shields.io/badge/OpenAI-Backup_AI-10A37F?style=for-the-badge&logo=openai&logoColor=white)
![Boot.dev](https://img.shields.io/badge/Boot.dev-Skill_Tracks-E59A54?style=for-the-badge)
![CodeCrafters](https://img.shields.io/badge/CodeCrafters-Daily_Challenges-39B98A?style=for-the-badge)
![gen.xyz](https://img.shields.io/badge/gen.xyz-devweaveweb.xyz-0F172A?style=for-the-badge)

</div>

---

## What DevWeave Offers

| Module | What It Does |
| :--- | :--- |
| **Overview Dashboard** (`/dashboard`) | Displays your XP progression, Hint Coins, PR metrics, joined guilds, stack-matched starter repos, Boot.dev starter tracks, and **Daily CodeCrafters Challenges** (70% profile skills / 30% Boot.dev growth). |
| **Communities** (`/communities`) | Join interest-based developer guilds (Python, AI & ML, Web Dev, Systems, Cloud & DevOps, Open-Source Beginners, etc.), post guides and Q&A, follow peers, and browse profiles. |
| **GitHub Discovery** (`/discover`) | Search **Issues & Comments**, **Organizations**, and **Repositories** filtered to your stack (`Match My Stack`). Inspect assignees, comment counts, and WIP claim signals before starting. |
| **Issue Workspace** (`/issues/[owner]/[repo]/[number]`) | Shows potential solve XP & coins at the top, AI difficulty scoring (`0–10`) via **Backboard.io** (with OpenAI fallback), skill-gap breakdown, language-matched **Boot.dev** & **CodeCrafters** recommendations, progressive non-spoiler hints (1st hint free), and an advisory PR draft helper. |
| **Help Forum** (`/help`) | Open structured troubleshooting threads tied directly to a repo and issue number (including what you already tried). Post authors can mark replies helpful to award peers XP and Hint Coins. |
| **Live PR Verification** (`/contributions`) | Automatically syncs your public GitHub PRs, tracks linked orgs/repos/issues, surfaces maintainer approvals and merges, and grants anti-farming rewards (external repos earn star-scaled XP capped at 500 star XP; own repos earn 1 XP and 0 coins). |
| **Privacy & Settings** (`/settings`) | Link or update your GitHub username, toggle **Anonymous Contributor** identity masking across communities and help threads, and control public coin/GitHub visibility. |

---

## How to Log In & Use DevWeave

### 1. Create an Account & Sign In
1. Visit **[devweaveweb.xyz](https://devweaveweb.xyz)** (or `http://localhost:3000` locally) and click **Log in** or **Get started**.
2. Choose **Continue with GitHub** *(recommended so your GitHub handle links automatically for live PR tracking)*, **Continue with Google**, or **Email & Password**.
3. Complete **Onboarding** (`/onboarding`): enter your display name, skills, interests, and experience level (`Beginner`, `Intermediate`, or `Advanced`). You can edit these anytime under **Edit Stack**.

### 2. Discover & Analyze an Issue
1. Open **Issue Discovery** (`/discover`).
2. Switch between **Issues & Comments**, **Organizations**, and **Repositories**, or toggle **Match My Stack** to filter automatically to your skills.
3. Click **Browse Org Issues** or **Contribute to Issues** on any card to filter issues for that project, then open an issue into the **Issue Workspace**.
4. Review the **Solve & Merge Reward**, **AI Issue Assessment**, **Skill Match Breakdown**, **Boot.dev + CodeCrafters** skill-gap learning links, and reveal Hint #1 for free.

### 3. Collaborate & Track Your PRs
1. If you hit a setup or debugging blocker, click **Ask Peers for Help** from the Issue Workspace to open a structured thread in **Help Forum** (`/help`).
2. Once you open a PR on GitHub (include `Fixes #<issue-number>` in your PR description to link the issue automatically), open **Overview** or **Pull Requests** (`/contributions`).
3. If you signed in with Email or Google, enter your GitHub handle once inside **Live GitHub PR Tracker** or **Settings** (`/settings`) to start automatic PR syncing, maintainer verification badges, and XP/coin rewards.

---

## Local Development Setup

### Prerequisites
- **Node.js `22.x`** and `npm`
- A **Firebase** project (Authentication with Email/Google/GitHub providers enabled + Cloud Firestore)
- API keys for **GitHub**, **Backboard.io** (primary AI), and optionally **OpenAI** (backup fallback)

### 1. Install Dependencies
```bash
git clone https://github.com/RizzWan-Codes/DevWeave.git
cd DevWeave
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your credentials:
```bash
cp .env.example .env
```

Required keys (see [`.env.example`](.env.example)):
- **Firebase Web & Admin SDK:** `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID`, `FIREBASE_STORAGE_BUCKET`, `FIREBASE_MESSAGING_SENDER_ID`, `FIREBASE_APP_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`
- **App URL:** `NEXT_PUBLIC_SITE_URL` (`http://localhost:3000` locally, `https://devweaveweb.xyz` in production)
- **GitHub API:** `GITHUB_TOKEN`
- **AI Providers:** `BACKBOARD_API_KEY`, `BACKBOARD_API_URL`, `OPENAI_API_KEY`, `OPENAI_MODEL`

### 3. Deploy Firestore Security Rules
Deploy [`firestore.rules`](firestore.rules) to your Firebase project so client reads/writes fail closed and all mutations run strictly through verified Next.js server routes.

### 4. Run & Verify
```bash
npm run dev      # Start local dev server at http://localhost:3000
npm run lint     # Run ESLint
npm run build    # Production TypeScript + Next.js build check
```

---

## Architecture Highlights

```text
GitHub Issue / PR ──► Octokit Context & Public Events
                            │
                            ▼
                 Backboard.io Primary AI (OpenAI Backup)
                            │
                            ▼
    Zod Validation + Boot.dev / CodeCrafters Skill Match + Atomic Firestore Rewards
```

- **Server-Verified Auth:** Firebase ID tokens exchange for HTTP-only `dw_session` cookies verified via `firebase-admin`.
- **Idempotent Gamification:** All onboarding, hint unlocks, helpful-answer votes, and PR submit/merge rewards run inside atomic Firestore `rewardLedger` transactions.
- **Privacy by Default:** Shared public author serialization masks identities cleanly across feeds, help threads, and profiles whenever `hideIdentity` is enabled.

---

## Sponsors & Integrations

- **[Backboard.io](https://backboard.io)** — Primary AI engine for issue scoring, skill-gap explanations, progressive hints, and PR drafting assistance
- **[Boot.dev](https://www.boot.dev)** — Language-compatible backend and systems courses matched to issue skill gaps
- **[CodeCrafters](https://codecrafters.io)** — Daily stack & skill-gap hands-on coding challenges
- **[gen.xyz](https://gen.xyz)** — Custom `.xyz` domain powering **[devweaveweb.xyz](https://devweaveweb.xyz)**
