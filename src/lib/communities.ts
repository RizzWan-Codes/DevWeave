import "server-only";
import { getAdminDb } from "@/lib/firebase/admin";
import { INTEREST_AREAS } from "@/lib/catalog";
import { toPublicAuthor, type PublicAuthorView } from "@/lib/privacy";
import type { UserProfile } from "@/lib/profile";

export type CommunityPostType =
  | "DISCUSSION"
  | "QUESTION"
  | "ANNOUNCEMENT"
  | "SHOWCASE"
  | "RESOURCE";

export interface CommunityDoc {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  topic: string;
  technologies: string[];
  accentHex: string;
  createdAt: string;
}

export interface CommunityListItem extends CommunityDoc {
  memberCount: number;
  postCount: number;
  isJoined: boolean;
}

export interface CommunityCommentView {
  id: string;
  postId: string;
  parentId: string | null;
  body: string;
  helpfulCount: number;
  createdAt: string;
  author: PublicAuthorView;
}

export interface CommunityPostView {
  id: string;
  communityId: string;
  type: CommunityPostType;
  title: string;
  body: string;
  helpfulCount: number;
  createdAt: string;
  author: PublicAuthorView;
  comments: CommunityCommentView[];
}

export interface CommunityOpportunityDoc {
  id: string;
  communityId: string;
  repoFullName: string;
  orgName: string;
  description: string;
  technologies: string[];
  sourceUrl: string;
  programTag: string | null;
}

export interface CommunityResourceDoc {
  id: string;
  communityId: string;
  title: string;
  description: string;
  url: string;
  resourceType: string;
}

export interface CommunityMemberView {
  joinedAt: string;
  skills: string[];
  experienceLevel: string;
  prsMergedCount: number;
  successfulContributionsCount: number;
  author: PublicAuthorView;
}

export interface CommunityWorkspaceData {
  community: CommunityDoc;
  isJoined: boolean;
  memberCount: number;
  posts: CommunityPostView[];
  members: CommunityMemberView[];
  opportunities: CommunityOpportunityDoc[];
  resources: CommunityResourceDoc[];
}

const COMMUNITY_ACCENTS = ["#4f8ef7", "#39b98a", "#b8e62e", "#e59a54"];

const SEED_MENTORS: UserProfile[] = [
  {
    id: "seed_mentor_maya",
    email: "maya.mentor@devweave.local",
    displayName: "Maya Lin",
    avatarUrl: null,
    bio: "Python maintainer & pytest mentor helping first-time contributors navigate test suites.",
    skills: ["Python", "FastAPI", "PyTorch", "Git & GitHub"],
    interests: ["Python", "AI & ML", "Data Science"],
    experienceLevel: "ADVANCED",
    onboardingCompleted: true,
    githubId: "seed-maya",
    githubUsername: "mayalin-oss",
    showGithub: true,
    hideIdentity: false,
    showCoins: false,
    xp: 1240,
    level: "Experienced Contributor",
    coins: 190,
    prsRaisedCount: 23,
    prsMergedCount: 19,
    successfulContributionsCount: 19,
    createdAt: "2026-10-12T10:00:00.000Z",
    updatedAt: "2026-11-20T10:00:00.000Z",
  },
  {
    id: "seed_mentor_arjun",
    email: "arjun.mentor@devweave.local",
    displayName: "Arjun Rao",
    avatarUrl: null,
    bio: "TypeScript & Next.js builder focused on web accessibility and clean component APIs.",
    skills: ["TypeScript", "Next.js", "React", "Node.js", "Git & GitHub"],
    interests: ["Web Development", "JavaScript & TypeScript", "UI/UX & Design"],
    experienceLevel: "ADVANCED",
    onboardingCompleted: true,
    githubId: "seed-arjun",
    githubUsername: "arjunrao-dev",
    showGithub: true,
    hideIdentity: false,
    showCoins: true,
    xp: 860,
    level: "Growing Contributor",
    coins: 140,
    prsRaisedCount: 18,
    prsMergedCount: 14,
    successfulContributionsCount: 14,
    createdAt: "2026-10-18T10:00:00.000Z",
    updatedAt: "2026-11-21T10:00:00.000Z",
  },
  {
    id: "seed_mentor_sofia",
    email: "sofia.mentor@devweave.local",
    displayName: "Sofia Alvarez",
    avatarUrl: null,
    bio: "Systems & DSA enthusiast guiding newcomers through C++ builds and algorithm benchmarks.",
    skills: ["C++", "C", "Python", "Git & GitHub"],
    interests: ["Data Structures & Algorithms", "C & C++", "Open-Source Beginners"],
    experienceLevel: "INTERMEDIATE",
    onboardingCompleted: true,
    githubId: "seed-sofia",
    githubUsername: "sofia-builds",
    showGithub: true,
    hideIdentity: false,
    showCoins: true,
    xp: 520,
    level: "Growing Contributor",
    coins: 95,
    prsRaisedCount: 12,
    prsMergedCount: 9,
    successfulContributionsCount: 9,
    createdAt: "2026-10-25T10:00:00.000Z",
    updatedAt: "2026-11-22T10:00:00.000Z",
  },
  {
    id: "seed_mentor_devon",
    email: "devon.mentor@devweave.local",
    displayName: "Devon Brooks",
    avatarUrl: null,
    bio: "AppSec engineer reviewing sanitization fixes, Docker setups, and CLI security tooling.",
    skills: ["Go", "Python", "Docker", "Rust", "Git & GitHub"],
    interests: ["Cybersecurity", "Cloud & DevOps", "Open-Source Beginners"],
    experienceLevel: "ADVANCED",
    onboardingCompleted: true,
    githubId: "seed-devon",
    githubUsername: "devonsec",
    showGithub: true,
    hideIdentity: false,
    showCoins: false,
    xp: 1090,
    level: "Experienced Contributor",
    coins: 165,
    prsRaisedCount: 20,
    prsMergedCount: 16,
    successfulContributionsCount: 16,
    createdAt: "2026-10-28T10:00:00.000Z",
    updatedAt: "2026-11-23T10:00:00.000Z",
  },
];

const SEED_OPPORTUNITIES: Array<Omit<CommunityOpportunityDoc, "id">> = [
  {
    communityId: "python",
    repoFullName: "fastapi/fastapi",
    orgName: "FastAPI",
    description:
      "Well-documented Python web framework with active docs, typing, and validation issues.",
    technologies: ["Python", "FastAPI", "Pydantic"],
    sourceUrl: "https://github.com/fastapi/fastapi",
    programTag: "Beginner-Welcoming Docs & Tests",
  },
  {
    communityId: "ai-ml",
    repoFullName: "scikit-learn/scikit-learn",
    orgName: "scikit-learn",
    description:
      "Classic machine learning library in Python with labeled contributor sprints and clear test conventions.",
    technologies: ["Python", "NumPy", "SciPy"],
    sourceUrl: "https://github.com/scikit-learn/scikit-learn",
    programTag: "Scientific Python",
  },
  {
    communityId: "web-dev",
    repoFullName: "vercel/next.js",
    orgName: "Vercel",
    description:
      "Full-stack React framework with examples, documentation improvements, and reproduction-backed bug fixes.",
    technologies: ["TypeScript", "Next.js", "React"],
    sourceUrl: "https://github.com/vercel/next.js",
    programTag: "Active Community",
  },
  {
    communityId: "js-ts",
    repoFullName: "colinhacks/zod",
    orgName: "Zod",
    description:
      "TypeScript-first schema validation library with compact codebase ideal for learning type inference.",
    technologies: ["TypeScript", "JavaScript"],
    sourceUrl: "https://github.com/colinhacks/zod",
    programTag: "Compact Codebase",
  },
  {
    communityId: "dsa",
    repoFullName: "TheAlgorithms/Python",
    orgName: "The Algorithms",
    description:
      "Open-source collection of algorithms and data structures implemented for learning and review.",
    technologies: ["Python", "DSA"],
    sourceUrl: "https://github.com/TheAlgorithms/Python",
    programTag: "Learning-Friendly",
  },
  {
    communityId: "cybersecurity",
    repoFullName: "owasp/owasp-mastg",
    orgName: "OWASP",
    description:
      "Mobile Application Security Testing Guide maintained by security practitioners worldwide.",
    technologies: ["AppSec", "Markdown", "Mobile Security"],
    sourceUrl: "https://github.com/owasp/owasp-mastg",
    programTag: "OWASP Foundation",
  },
  {
    communityId: "game-dev",
    repoFullName: "godotengine/godot",
    orgName: "Godot Engine",
    description:
      "Open-source 2D and 3D game engine with clear contributor guidelines and modular C++ subsystems.",
    technologies: ["C++", "GDScript"],
    sourceUrl: "https://github.com/godotengine/godot",
    programTag: "GSoC Participant",
  },
  {
    communityId: "open-source-beginners",
    repoFullName: "firstcontributions/first-contributions",
    orgName: "First Contributions",
    description:
      "Hands-on repository to practice forking, branching, committing, and opening your very first PR.",
    technologies: ["Git & GitHub", "Markdown"],
    sourceUrl: "https://github.com/firstcontributions/first-contributions",
    programTag: "Practice Sandbox",
  },
];

const SEED_RESOURCES: Array<Omit<CommunityResourceDoc, "id">> = [
  {
    communityId: "python",
    title: "Learn Python Fundamentals",
    description:
      "Interactive Python practice covering functions, data structures, and clean modular code.",
    url: "https://www.boot.dev/courses/learn-code-python",
    resourceType: "Boot.dev Course",
  },
  {
    communityId: "python",
    title: "pytest Official Getting Started",
    description:
      "Learn fixtures, parametrization, and running focused test files before submitting PRs.",
    url: "https://docs.pytest.org/en/stable/getting-started.html",
    resourceType: "Documentation",
  },
  {
    communityId: "ai-ml",
    title: "PyTorch Tutorials & Tensors",
    description:
      "Core tensor operations, autograd basics, and model evaluation workflows.",
    url: "https://pytorch.org/tutorials/",
    resourceType: "Guide",
  },
  {
    communityId: "web-dev",
    title: "Learn HTTP Clients in TypeScript",
    description:
      "Typed API calls, error handling, and async patterns for modern web apps.",
    url: "https://www.boot.dev/courses/learn-http-clients-typescript",
    resourceType: "Boot.dev Course",
  },
  {
    communityId: "dsa",
    title: "Learn Data Structures and Algorithms",
    description:
      "Stacks, queues, trees, graphs, and Big-O reasoning with hands-on exercises.",
    url: "https://www.boot.dev/courses/learn-data-structures-and-algorithms-python",
    resourceType: "Boot.dev Course",
  },
  {
    communityId: "open-source-beginners",
    title: "Learn Git & Collaborative Workflows",
    description:
      "Branching, rebasing, resolving merge conflicts, and clean commit habits.",
    url: "https://www.boot.dev/courses/learn-git",
    resourceType: "Boot.dev Course",
  },
];

export async function ensureCommunitiesSeeded(): Promise<void> {
  const db = getAdminDb();
  if (!db) return;

  const metaRef = db.collection("communities").doc("_seed_v1");
  const metaSnap = await metaRef.get();
  if (metaSnap.exists) return;

  const batch = db.batch();
  const now = new Date().toISOString();

  // 1. Seed 14 communities
  INTEREST_AREAS.forEach((area, idx) => {
    const docRef = db.collection("communities").doc(area.slug);
    const community: CommunityDoc = {
      id: area.slug,
      slug: area.slug,
      name: area.name,
      tagline: area.tagline,
      description: `${area.tagline} Share learning updates, ask technical questions, discover relevant open-source repositories, and connect with peers working across ${area.technologies.join(", ")}.`,
      topic: area.topic,
      technologies: [...area.technologies],
      accentHex: COMMUNITY_ACCENTS[idx % COMMUNITY_ACCENTS.length],
      createdAt: now,
    };
    batch.set(docRef, community, { merge: true });
  });

  // 2. Seed mentor profiles (idempotent)
  for (const mentor of SEED_MENTORS) {
    batch.set(db.collection("profiles").doc(mentor.id), mentor, { merge: true });
  }

  // 3. Seed memberships for mentors
  const mentorCommunities: Array<[string, string[]]> = [
    ["seed_mentor_maya", ["python", "ai-ml", "data-science", "open-source-beginners"]],
    ["seed_mentor_arjun", ["web-dev", "js-ts", "ui-ux", "open-source-beginners"]],
    ["seed_mentor_sofia", ["dsa", "cpp", "python", "open-source-beginners"]],
    ["seed_mentor_devon", ["cybersecurity", "cloud-devops", "python"]],
  ];

  for (const [uid, slugs] of mentorCommunities) {
    for (const slug of slugs) {
      const memberId = `${uid}_${slug}`;
      batch.set(
        db.collection("communityMembers").doc(memberId),
        {
          id: memberId,
          userId: uid,
          communityId: slug,
          joinedAt: now,
        },
        { merge: true }
      );
    }
  }

  // 4. Seed starter discussions & Q&A
  const starterPosts: Array<{
    id: string;
    communityId: string;
    authorId: string;
    type: CommunityPostType;
    title: string;
    body: string;
    helpfulCount: number;
  }> = [
    {
      id: "seed_post_python_1",
      communityId: "python",
      authorId: "seed_mentor_maya",
      type: "DISCUSSION",
      title: "How to read an unfamiliar Python repo in 15 minutes",
      body: "Start with pyproject.toml to see dependencies and test commands, then inspect the tests/ folder before diving into core modules. Tests usually show real expected inputs and edge cases much faster than reading source files top to bottom.",
      helpfulCount: 14,
    },
    {
      id: "seed_post_python_2",
      communityId: "python",
      authorId: "seed_mentor_sofia",
      type: "QUESTION",
      title: "Best way to run a single pytest file without triggering the whole suite?",
      body: "When contributing to larger Python repositories, running all tests takes several minutes. What flags do maintainers prefer while iterating locally?",
      helpfulCount: 9,
    },
    {
      id: "seed_post_aiml_1",
      communityId: "ai-ml",
      authorId: "seed_mentor_maya",
      type: "RESOURCE",
      title: "Checklist before opening your first ML evaluation PR",
      body: "Always note your Python version, deterministic random seeds used in test assertions, and whether GPU or CPU execution was tested. Small reproducibility notes save maintainers huge review time.",
      helpfulCount: 11,
    },
    {
      id: "seed_post_web_1",
      communityId: "web-dev",
      authorId: "seed_mentor_arjun",
      type: "SHOWCASE",
      title: "Keyboard accessibility audit pattern for modal dialogs",
      body: "Sharing a lightweight checklist we used on recent UI PRs: Escape key dismissal, focus trapping inside the dialog, and aria-labelledby pointing to the modal title.",
      helpfulCount: 12,
    },
    {
      id: "seed_post_web_2",
      communityId: "web-dev",
      authorId: "seed_mentor_arjun",
      type: "QUESTION",
      title: "How do you decide between Server and Client Components in Next.js App Router?",
      body: "Looking for practical rules of thumb when helping beginners split interactive forms from data-fetching pages.",
      helpfulCount: 8,
    },
    {
      id: "seed_post_dsa_1",
      communityId: "dsa",
      authorId: "seed_mentor_sofia",
      type: "DISCUSSION",
      title: "Writing readable edge-case unit tests for graph & tree algorithms",
      body: "Beyond the happy path, always test empty inputs, single-node graphs, disconnected components, and cycle handling.",
      helpfulCount: 7,
    },
    {
      id: "seed_post_sec_1",
      communityId: "cybersecurity",
      authorId: "seed_mentor_devon",
      type: "ANNOUNCEMENT",
      title: "Welcome to Cybersecurity — responsible disclosure & AppSec basics",
      body: "Use this space to discuss defensive coding patterns, static analysis rules, input validation, and open-source security documentation.",
      helpfulCount: 10,
    },
    {
      id: "seed_post_beg_1",
      communityId: "open-source-beginners",
      authorId: "seed_mentor_sofia",
      type: "DISCUSSION",
      title: "First PR checklist: fork, feature branch, small commit, clear summary",
      body: "Never feel embarrassed to ask why a test fails or what a repository convention means. Keep PRs focused on one issue and link the issue number in your description.",
      helpfulCount: 16,
    },
  ];

  for (const post of starterPosts) {
    batch.set(
      db.collection("communityPosts").doc(post.id),
      {
        ...post,
        createdAt: now,
        updatedAt: now,
      },
      { merge: true }
    );
  }

  batch.set(
    db.collection("communityComments").doc("seed_comment_python_1"),
    {
      id: "seed_comment_python_1",
      postId: "seed_post_python_2",
      authorId: "seed_mentor_maya",
      parentId: null,
      body: "Run `pytest tests/test_target.py -k test_name -v` to isolate one test case while iterating, then run the full relevant module suite before committing.",
      helpfulCount: 7,
      createdAt: now,
    },
    { merge: true }
  );

  // 5. Seed opportunities & learning resources
  SEED_OPPORTUNITIES.forEach((opp, idx) => {
    const id = `seed_opp_${idx + 1}`;
    batch.set(
      db.collection("communityOpportunities").doc(id),
      { id, ...opp },
      { merge: true }
    );
  });

  SEED_RESOURCES.forEach((res, idx) => {
    const id = `seed_res_${idx + 1}`;
    batch.set(
      db.collection("communityResources").doc(id),
      { id, ...res },
      { merge: true }
    );
  });

  batch.set(metaRef, { seededAt: now, version: 1 });
  await batch.commit();
}

async function fetchProfilesMap(
  uids: string[]
): Promise<Map<string, UserProfile>> {
  const db = getAdminDb();
  const map = new Map<string, UserProfile>();
  if (!db || uids.length === 0) return map;

  const unique = Array.from(new Set(uids));
  const refs = unique.map((id) => db.collection("profiles").doc(id));
  const snaps = await db.getAll(...refs);
  for (const snap of snaps) {
    if (snap.exists) {
      map.set(snap.id, snap.data() as UserProfile);
    }
  }
  return map;
}

function profileToPublicAuthor(
  profile: UserProfile | undefined,
  fallbackId: string
): PublicAuthorView {
  if (!profile) {
    return {
      isAnonymous: false,
      displayName: "Community Member",
      avatarUrl: null,
      githubUsername: null,
      profileHref: `/u/${fallbackId}`,
      level: "New Contributor",
    };
  }
  return toPublicAuthor({
    id: profile.id,
    displayName: profile.displayName,
    avatarUrl: profile.avatarUrl,
    githubUsername: profile.githubUsername,
    showGithub: profile.showGithub,
    hideIdentity: profile.hideIdentity,
    level: profile.level,
  });
}

export async function listCommunitiesWithStats(
  viewerUid?: string | null
): Promise<CommunityListItem[]> {
  const db = getAdminDb();
  if (!db) {
    return INTEREST_AREAS.map((area, idx) => ({
      id: area.slug,
      slug: area.slug,
      name: area.name,
      tagline: area.tagline,
      description: area.tagline,
      topic: area.topic,
      technologies: [...area.technologies],
      accentHex: COMMUNITY_ACCENTS[idx % COMMUNITY_ACCENTS.length],
      createdAt: "",
      memberCount: 0,
      postCount: 0,
      isJoined: false,
    }));
  }

  await ensureCommunitiesSeeded();

  const [communitiesSnap, membersSnap, postsSnap] = await Promise.all([
    db.collection("communities").get(),
    db.collection("communityMembers").get(),
    db.collection("communityPosts").get(),
  ]);

  const memberCounts = new Map<string, number>();
  const joinedSet = new Set<string>();
  for (const doc of membersSnap.docs) {
    const data = doc.data() as { communityId: string; userId: string };
    memberCounts.set(
      data.communityId,
      (memberCounts.get(data.communityId) ?? 0) + 1
    );
    if (viewerUid && data.userId === viewerUid) {
      joinedSet.add(data.communityId);
    }
  }

  const postCounts = new Map<string, number>();
  for (const doc of postsSnap.docs) {
    const data = doc.data() as { communityId: string };
    postCounts.set(data.communityId, (postCounts.get(data.communityId) ?? 0) + 1);
  }

  const orderMap = new Map<string, number>(
    INTEREST_AREAS.map((a, i) => [a.slug, i])
  );

  return communitiesSnap.docs
    .filter((doc) => doc.id !== "_seed_v1")
    .map((doc) => {
      const c = doc.data() as CommunityDoc;
      return {
        ...c,
        memberCount: memberCounts.get(c.id) ?? 0,
        postCount: postCounts.get(c.id) ?? 0,
        isJoined: joinedSet.has(c.id),
      };
    })
    .sort(
      (a, b) =>
        (orderMap.get(a.slug) ?? 999) - (orderMap.get(b.slug) ?? 999)
    );
}

export async function getCommunityWorkspace(
  slug: string,
  viewerUid?: string | null
): Promise<CommunityWorkspaceData | null> {
  const db = getAdminDb();
  if (!db) return null;

  await ensureCommunitiesSeeded();

  const communitySnap = await db.collection("communities").doc(slug).get();
  if (!communitySnap.exists || slug === "_seed_v1") {
    return null;
  }
  const community = communitySnap.data() as CommunityDoc;

  const [membersSnap, postsSnap, oppsSnap, resSnap] = await Promise.all([
    db.collection("communityMembers").where("communityId", "==", slug).get(),
    db.collection("communityPosts").where("communityId", "==", slug).get(),
    db
      .collection("communityOpportunities")
      .where("communityId", "==", slug)
      .get(),
    db
      .collection("communityResources")
      .where("communityId", "==", slug)
      .get(),
  ]);

  const postIds = postsSnap.docs.map((d) => d.id);
  const commentsByPost = new Map<
    string,
    Array<{
      id: string;
      postId: string;
      authorId: string;
      parentId: string | null;
      body: string;
      helpfulCount: number;
      createdAt: string;
    }>
  >();
  const commentAuthorIds: string[] = [];

  if (postIds.length > 0) {
    // Query comments in batches of up to 30 postIds
    for (let i = 0; i < postIds.length; i += 30) {
      const chunk = postIds.slice(i, i + 30);
      const commentSnap = await db
        .collection("communityComments")
        .where("postId", "in", chunk)
        .get();
      for (const doc of commentSnap.docs) {
        const c = doc.data() as {
          id: string;
          postId: string;
          authorId: string;
          parentId: string | null;
          body: string;
          helpfulCount: number;
          createdAt: string;
        };
        commentAuthorIds.push(c.authorId);
        const arr = commentsByPost.get(c.postId) ?? [];
        arr.push(c);
        commentsByPost.set(c.postId, arr);
      }
    }
  }

  const memberDocs = membersSnap.docs.map(
    (d) => d.data() as { userId: string; joinedAt: string }
  );
  const postDocs = postsSnap.docs.map(
    (d) =>
      d.data() as {
        id: string;
        communityId: string;
        authorId: string;
        type: CommunityPostType;
        title: string;
        body: string;
        helpfulCount: number;
        createdAt: string;
      }
  );

  const allUids = [
    ...memberDocs.map((m) => m.userId),
    ...postDocs.map((p) => p.authorId),
    ...commentAuthorIds,
  ];
  const profilesMap = await fetchProfilesMap(allUids);

  const posts: CommunityPostView[] = postDocs
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((p) => {
      const rawComments = (commentsByPost.get(p.id) ?? []).sort((a, b) =>
        a.createdAt.localeCompare(b.createdAt)
      );
      return {
        id: p.id,
        communityId: p.communityId,
        type: p.type,
        title: p.title,
        body: p.body,
        helpfulCount: p.helpfulCount ?? 0,
        createdAt: p.createdAt,
        author: profileToPublicAuthor(profilesMap.get(p.authorId), p.authorId),
        comments: rawComments.map((c) => ({
          id: c.id,
          postId: c.postId,
          parentId: c.parentId ?? null,
          body: c.body,
          helpfulCount: c.helpfulCount ?? 0,
          createdAt: c.createdAt,
          author: profileToPublicAuthor(profilesMap.get(c.authorId), c.authorId),
        })),
      };
    });

  const members: CommunityMemberView[] = memberDocs.map((m) => {
    const profile = profilesMap.get(m.userId);
    return {
      joinedAt: m.joinedAt,
      skills: profile?.skills ?? [],
      experienceLevel: profile?.experienceLevel ?? "BEGINNER",
      prsMergedCount: profile?.prsMergedCount ?? 0,
      successfulContributionsCount: profile?.successfulContributionsCount ?? 0,
      author: profileToPublicAuthor(profile, m.userId),
    };
  });

  const isJoined = Boolean(
    viewerUid && memberDocs.some((m) => m.userId === viewerUid)
  );

  return {
    community,
    isJoined,
    memberCount: members.length,
    posts,
    members,
    opportunities: oppsSnap.docs.map(
      (d) => d.data() as CommunityOpportunityDoc
    ),
    resources: resSnap.docs.map((d) => d.data() as CommunityResourceDoc),
  };
}

export interface ContributorProfileView {
  isHiddenToViewer: boolean;
  isOwnProfile: boolean;
  id: string;
  displayName: string;
  avatarUrl: string | null;
  bio: string | null;
  githubUsername: string | null;
  skills: string[];
  interests: string[];
  experienceLevel: string;
  level: string;
  xp: number;
  coins: number | null;
  prsRaisedCount: number;
  prsMergedCount: number;
  successfulContributionsCount: number;
  followersCount: number;
  followingCount: number;
  isFollowing: boolean;
  joinedCommunities: Array<{ slug: string; name: string; topic: string }>;
  followers: PublicAuthorView[];
  following: PublicAuthorView[];
  recentPosts: Array<{
    id: string;
    communitySlug: string;
    type: CommunityPostType;
    title: string;
    createdAt: string;
  }>;
}

export async function getContributorProfileView(
  targetUid: string,
  viewerUid?: string | null
): Promise<ContributorProfileView | null> {
  const db = getAdminDb();
  if (!db) return null;

  await ensureCommunitiesSeeded();

  const targetSnap = await db.collection("profiles").doc(targetUid).get();
  if (!targetSnap.exists) return null;

  const target = targetSnap.data() as UserProfile;
  const isOwnProfile = viewerUid === target.id;
  const isHiddenToViewer = target.hideIdentity && !isOwnProfile;

  const [
    followersSnap,
    followingSnap,
    membershipsSnap,
    postsSnap,
    communitiesSnap,
  ] = await Promise.all([
    db.collection("follows").where("followingId", "==", targetUid).get(),
    db.collection("follows").where("followerId", "==", targetUid).get(),
    db.collection("communityMembers").where("userId", "==", targetUid).get(),
    db.collection("communityPosts").where("authorId", "==", targetUid).get(),
    db.collection("communities").get(),
  ]);

  const followerIds = followersSnap.docs.map(
    (d) => (d.data() as { followerId: string }).followerId
  );
  const followingIds = followingSnap.docs.map(
    (d) => (d.data() as { followingId: string }).followingId
  );
  const relatedProfiles = await fetchProfilesMap([
    ...followerIds,
    ...followingIds,
  ]);

  const communityMap = new Map<string, CommunityDoc>();
  for (const doc of communitiesSnap.docs) {
    if (doc.id !== "_seed_v1") {
      communityMap.set(doc.id, doc.data() as CommunityDoc);
    }
  }

  const joinedCommunities = membershipsSnap.docs
    .map((d) => {
      const cid = (d.data() as { communityId: string }).communityId;
      const c = communityMap.get(cid);
      return c ? { slug: c.slug, name: c.name, topic: c.topic } : null;
    })
    .filter((v): v is { slug: string; name: string; topic: string } =>
      Boolean(v)
    );

  if (isHiddenToViewer) {
    return {
      isHiddenToViewer: true,
      isOwnProfile: false,
      id: target.id,
      displayName: "Anonymous Contributor",
      avatarUrl: null,
      bio: "This contributor has enabled public identity hiding.",
      githubUsername: null,
      skills: [],
      interests: [],
      experienceLevel: target.experienceLevel,
      level: target.level,
      xp: target.xp,
      coins: null,
      prsRaisedCount: target.prsRaisedCount,
      prsMergedCount: target.prsMergedCount,
      successfulContributionsCount: target.successfulContributionsCount,
      followersCount: followerIds.length,
      followingCount: followingIds.length,
      isFollowing: Boolean(viewerUid && followerIds.includes(viewerUid)),
      joinedCommunities: [],
      followers: [],
      following: [],
      recentPosts: [],
    };
  }

  const recentPosts = postsSnap.docs
    .map(
      (d) =>
        d.data() as {
          id: string;
          communityId: string;
          type: CommunityPostType;
          title: string;
          createdAt: string;
        }
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 6)
    .map((p) => ({
      id: p.id,
      communitySlug: p.communityId,
      type: p.type,
      title: p.title,
      createdAt: p.createdAt,
    }));

  return {
    isHiddenToViewer: false,
    isOwnProfile,
    id: target.id,
    displayName: target.displayName,
    avatarUrl: target.avatarUrl,
    bio: target.bio,
    githubUsername: target.showGithub ? target.githubUsername : null,
    skills: target.skills,
    interests: target.interests,
    experienceLevel: target.experienceLevel,
    level: target.level,
    xp: target.xp,
    coins: target.showCoins || isOwnProfile ? target.coins : null,
    prsRaisedCount: target.prsRaisedCount,
    prsMergedCount: target.prsMergedCount,
    successfulContributionsCount: target.successfulContributionsCount,
    followersCount: followerIds.length,
    followingCount: followingIds.length,
    isFollowing: Boolean(viewerUid && followerIds.includes(viewerUid)),
    joinedCommunities,
    followers: followerIds.map((id) =>
      profileToPublicAuthor(relatedProfiles.get(id), id)
    ),
    following: followingIds.map((id) =>
      profileToPublicAuthor(relatedProfiles.get(id), id)
    ),
    recentPosts,
  };
}

export async function listDiscoverableContributors(viewerUid?: string | null) {
  const db = getAdminDb();
  if (!db) return [];

  await ensureCommunitiesSeeded();

  const [profilesSnap, followsSnap] = await Promise.all([
    db.collection("profiles").limit(30).get(),
    viewerUid
      ? db.collection("follows").where("followerId", "==", viewerUid).get()
      : Promise.resolve(null),
  ]);

  const followingSet = new Set<string>(
    followsSnap
      ? followsSnap.docs.map(
          (d) => (d.data() as { followingId: string }).followingId
        )
      : []
  );

  return profilesSnap.docs
    .map((d) => d.data() as UserProfile)
    .filter((p) => p.id !== viewerUid && !p.hideIdentity)
    .slice(0, 6)
    .map((p) => ({
      id: p.id,
      author: toPublicAuthor({
        id: p.id,
        displayName: p.displayName,
        avatarUrl: p.avatarUrl,
        githubUsername: p.githubUsername,
        showGithub: p.showGithub,
        hideIdentity: p.hideIdentity,
        level: p.level,
      }),
      bio: p.bio,
      skills: p.skills.slice(0, 3),
      prsMergedCount: p.prsMergedCount,
      isFollowing: followingSet.has(p.id),
    }));
}
