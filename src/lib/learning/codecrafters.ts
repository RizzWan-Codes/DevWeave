import { createHash } from "crypto";

export interface CodeCraftersChallenge {
  id: string;
  title: string;
  url: string;
  summary: string;
  supportedLanguages: string[];
  profileTags: string[];
  bootdevConcepts: string[];
}

export interface DailyChallengeRecommendation {
  id: string;
  title: string;
  url: string;
  summary: string;
  targetLanguage: string;
  source: "profile" | "bootdev";
  sourceLabel: string;
  matchReason: string;
}

const CODECRAFTERS_CATALOG: CodeCraftersChallenge[] = [
  {
    id: "shell",
    title: "Build your own Shell",
    url: "https://app.codecrafters.io/courses/shell",
    summary: "Parse commands, manage PATH lookups, pipes, and process execution.",
    supportedLanguages: ["Python", "TypeScript", "JavaScript", "Go", "Rust", "C", "C++", "Java"],
    profileTags: ["python", "c", "c++", "c & c++", "rust", "go", "typescript", "javascript", "cloud & devops", "open-source beginners"],
    bootdevConcepts: ["linux", "cli", "shell", "bash", "memory", "git"],
  },
  {
    id: "http-server",
    title: "Build your own HTTP Server",
    url: "https://app.codecrafters.io/courses/http-server",
    summary: "Handle raw TCP connections, HTTP parsing, headers, and concurrent routes.",
    supportedLanguages: ["Python", "TypeScript", "JavaScript", "Go", "Rust", "C", "C++", "Java"],
    profileTags: ["web development", "typescript", "javascript", "javascript & typescript", "python", "fastapi", "react", "next.js", "node.js", "go", "rust", "java"],
    bootdevConcepts: ["http", "rest", "api", "networking", "servers", "clients"],
  },
  {
    id: "git",
    title: "Build your own Git",
    url: "https://app.codecrafters.io/courses/git",
    summary: "Implement .git storage, blob/tree objects, SHA hashing, and plumbing commands.",
    supportedLanguages: ["Python", "TypeScript", "JavaScript", "Go", "Rust", "C", "C++", "Java"],
    profileTags: ["git & github", "open-source beginners", "python", "go", "rust", "c", "c++", "typescript", "cybersecurity"],
    bootdevConcepts: ["git", "branch", "rebasing", "cryptography", "hashing", "workflow"],
  },
  {
    id: "redis",
    title: "Build your own Redis",
    url: "https://app.codecrafters.io/courses/redis",
    summary: "Create a TCP event loop, RESP protocol parser, and TTL key-value cache.",
    supportedLanguages: ["Python", "TypeScript", "JavaScript", "Go", "Rust", "C", "C++", "Java"],
    profileTags: ["data structures & algorithms", "dsa", "go", "rust", "python", "c++", "c", "java", "typescript", "cloud & devops"],
    bootdevConcepts: ["data structures", "algorithms", "hash maps", "cache", "http", "networking"],
  },
  {
    id: "sqlite",
    title: "Build your own SQLite",
    url: "https://app.codecrafters.io/courses/sqlite",
    summary: "Decode database file headers, B-tree pages, and SQL query execution.",
    supportedLanguages: ["Python", "TypeScript", "JavaScript", "Go", "Rust", "C", "C++", "Java"],
    profileTags: ["sql", "data science", "python", "fastapi", "go", "rust", "c", "c++", "java", "web development"],
    bootdevConcepts: ["sql", "database", "relational", "query", "schemas", "b-tree"],
  },
  {
    id: "grep",
    title: "Build your own Grep",
    url: "https://app.codecrafters.io/courses/grep",
    summary: "Build a regex engine supporting character classes, anchors, and quantifiers.",
    supportedLanguages: ["Python", "TypeScript", "JavaScript", "Go", "Rust", "C", "C++", "Java"],
    profileTags: ["data structures & algorithms", "dsa", "python", "typescript", "javascript", "rust", "go", "c++", "ai & ml"],
    bootdevConcepts: ["algorithms", "functional", "recursion", "syntax", "linux"],
  },
  {
    id: "dns-server",
    title: "Build your own DNS Server",
    url: "https://app.codecrafters.io/courses/dns-server",
    summary: "Pack and parse binary UDP packets, DNS headers, labels, and forwarding.",
    supportedLanguages: ["Python", "TypeScript", "JavaScript", "Go", "Rust", "C", "C++", "Java"],
    profileTags: ["cybersecurity", "cloud & devops", "go", "rust", "c", "c++", "python", "typescript"],
    bootdevConcepts: ["networking", "http", "cryptography", "security", "protocols"],
  },
  {
    id: "docker",
    title: "Build your own Docker",
    url: "https://app.codecrafters.io/courses/docker",
    summary: "Isolate Linux processes with chroot, namespaces, and container registry pulls.",
    supportedLanguages: ["Go", "C", "Rust", "Python", "JavaScript"],
    profileTags: ["docker", "cloud & devops", "go", "c", "c & c++", "rust", "python"],
    bootdevConcepts: ["docker", "containers", "linux", "images", "deployment"],
  },
  {
    id: "interpreter",
    title: "Build your own Interpreter",
    url: "https://app.codecrafters.io/courses/interpreter",
    summary: "Write a lexer, recursive-descent AST parser, and expression evaluator.",
    supportedLanguages: ["Python", "TypeScript", "JavaScript", "Go", "Rust", "C", "C++", "Java"],
    profileTags: ["data structures & algorithms", "dsa", "typescript", "javascript", "python", "rust", "java", "c++", "game development"],
    bootdevConcepts: ["oop", "classes", "functional", "trees", "recursion"],
  },
  {
    id: "kafka",
    title: "Build your own Kafka",
    url: "https://app.codecrafters.io/courses/kafka",
    summary: "Implement binary wire protocols, correlation IDs, and concurrent broker requests.",
    supportedLanguages: ["Python", "TypeScript", "JavaScript", "Go", "Rust", "C", "C++", "Java"],
    profileTags: ["go", "java", "rust", "python", "typescript", "cloud & devops", "data science"],
    bootdevConcepts: ["concurrency", "networking", "streams", "sql", "http"],
  },
];

function dailyRankScore(seedKey: string, itemId: string): number {
  const digest = createHash("sha256").update(`${seedKey}:${itemId}`).digest();
  return digest.readUInt32BE(0);
}

function pickTargetLanguage(
  challenge: CodeCraftersChallenge,
  userSkills: string[],
  userInterests: string[]
): string {
  const combined = [...userSkills, ...userInterests].map((s) =>
    s.toLowerCase()
  );

  for (const lang of challenge.supportedLanguages) {
    const lowerLang = lang.toLowerCase();
    if (
      combined.some(
        (token) =>
          token === lowerLang ||
          token.includes(lowerLang) ||
          (lowerLang === "typescript" && token.includes("next.js")) ||
          (lowerLang === "python" &&
            (token.includes("fastapi") || token.includes("pytorch")))
      )
    ) {
      return lang;
    }
  }

  return challenge.supportedLanguages[0] ?? "Python";
}

/**
 * Generates 4 daily CodeCrafters challenges (~70% aligned with user profile
 * skills/interests, ~30% reinforcing skills learned from Boot.dev tracks) using
 * a deterministic UTC-day seed so challenges rotate cleanly each day.
 */
export function getDailyCodeCraftersChallenges(input: {
  userId: string;
  skills: string[];
  interests: string[];
  bootdevTracks: Array<{ title: string; focus: string }>;
  dateUtc?: string;
}): DailyChallengeRecommendation[] {
  const today = input.dateUtc ?? new Date().toISOString().slice(0, 10);
  const seedKey = `${input.userId}:${today}`;

  const profileTerms = new Set(
    [...input.skills, ...input.interests].map((s) => s.toLowerCase())
  );

  const bootdevText = input.bootdevTracks
    .map((t) => `${t.title} ${t.focus}`.toLowerCase())
    .join(" ");

  // Rank candidates for the 70% Profile Skills slice (3 of 4 challenges = ~70%)
  const profileCandidates = CODECRAFTERS_CATALOG.map((challenge) => {
    const tagHits = challenge.profileTags.filter((tag) =>
      Array.from(profileTerms).some(
        (term) => term.includes(tag) || tag.includes(term)
      )
    );
    const rank = dailyRankScore(`${seedKey}:profile`, challenge.id);
    return {
      challenge,
      score: tagHits.length * 100 + (tagHits.length > 0 ? 10 : 0),
      hitLabel: tagHits[0] ?? null,
      rank,
    };
  }).sort((a, b) => b.score - a.score || a.rank - b.rank);

  const pickedIds = new Set<string>();
  const results: DailyChallengeRecommendation[] = [];

  for (const item of profileCandidates) {
    if (results.length >= 3) break;
    pickedIds.add(item.challenge.id);
    const targetLanguage = pickTargetLanguage(
      item.challenge,
      input.skills,
      input.interests
    );
    results.push({
      id: item.challenge.id,
      title: item.challenge.title,
      url: item.challenge.url,
      summary: item.challenge.summary,
      targetLanguage,
      source: "profile",
      sourceLabel: "Profile Stack · 70%",
      matchReason: item.hitLabel
        ? `Matches your ${targetLanguage} / ${item.hitLabel} stack`
        : `Daily systems practice in ${targetLanguage}`,
    });
  }

  // Rank remaining candidates for the 30% Boot.dev Growth slice (1 of 4 = ~30%)
  const bootdevCandidates = CODECRAFTERS_CATALOG.filter(
    (c) => !pickedIds.has(c.id)
  )
    .map((challenge) => {
      const matchedTrack = input.bootdevTracks.find((track) => {
        const trackHaystack = `${track.title} ${track.focus}`.toLowerCase();
        return challenge.bootdevConcepts.some((concept) =>
          trackHaystack.includes(concept)
        );
      });
      const conceptHits = challenge.bootdevConcepts.filter((c) =>
        bootdevText.includes(c)
      ).length;
      const rank = dailyRankScore(`${seedKey}:bootdev`, challenge.id);
      return {
        challenge,
        score: conceptHits,
        trackTitle: matchedTrack?.title ?? input.bootdevTracks[0]?.title ?? null,
        rank,
      };
    })
    .sort((a, b) => b.score - a.score || a.rank - b.rank);

  const bootPick = bootdevCandidates[0];
  if (bootPick) {
    const targetLanguage = pickTargetLanguage(
      bootPick.challenge,
      input.skills,
      input.interests
    );
    results.push({
      id: bootPick.challenge.id,
      title: bootPick.challenge.title,
      url: bootPick.challenge.url,
      summary: bootPick.challenge.summary,
      targetLanguage,
      source: "bootdev",
      sourceLabel: "Boot.dev Skill-Gap · 30%",
      matchReason: bootPick.trackTitle
        ? `Applies concepts from "${bootPick.trackTitle}"`
        : "Expands into complementary backend & systems skills",
    });
  }

  return results;
}

/**
 * Matches CodeCrafters challenges specifically to an issue's identified
 * skill gaps and repository language (up to 2 hands-on builds).
 */
export function matchCodeCraftersForSkillGap(input: {
  potentiallyMissing: string[];
  partiallyFamiliar: string[];
  requiredConcepts: string[];
  repoLanguage?: string | null;
}): DailyChallengeRecommendation[] {
  const gaps = [
    ...input.potentiallyMissing.map((g) => ({ term: g, weight: 3 })),
    ...input.partiallyFamiliar.map((g) => ({ term: g, weight: 2 })),
  ];
  const pool =
    gaps.length > 0
      ? gaps
      : input.requiredConcepts.map((c) => ({ term: c, weight: 1 }));

  const repoLang = input.repoLanguage?.trim() ?? "";
  const repoLangLower = repoLang.toLowerCase();

  const scored = CODECRAFTERS_CATALOG.map((challenge) => {
    const supportsRepoLang =
      repoLangLower.length > 0 &&
      challenge.supportedLanguages.some(
        (l) => l.toLowerCase() === repoLangLower
      );

    let score = supportsRepoLang ? 20 : 0;
    let matchedTerm = "";

    for (const { term, weight } of pool) {
      const lowerTerm = term.trim().toLowerCase();
      if (!lowerTerm) continue;

      const haystack = `${challenge.title} ${challenge.summary} ${challenge.profileTags.join(" ")} ${challenge.bootdevConcepts.join(" ")}`.toLowerCase();
      const tokens = lowerTerm.split(/\s+/).filter((t) => t.length >= 3);
      const hit =
        haystack.includes(lowerTerm) ||
        tokens.some((tok) => haystack.includes(tok));

      if (hit) {
        score += weight * 10;
        if (!matchedTerm) {
          matchedTerm = term;
        }
      }
    }

    return {
      challenge,
      score,
      matchedTerm,
      supportsRepoLang,
    };
  })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);

  return scored.map(({ challenge, matchedTerm, supportsRepoLang }) => {
    const targetLanguage = supportsRepoLang
      ? challenge.supportedLanguages.find(
          (l) => l.toLowerCase() === repoLangLower
        ) ?? challenge.supportedLanguages[0]
      : pickTargetLanguage(
          challenge,
          input.requiredConcepts,
          repoLang ? [repoLang] : []
        );

    const fallbackGap =
      input.potentiallyMissing[0] ??
      input.partiallyFamiliar[0] ??
      input.requiredConcepts[0] ??
      targetLanguage;

    return {
      id: challenge.id,
      title: challenge.title,
      url: challenge.url,
      summary: challenge.summary,
      targetLanguage,
      source: "bootdev",
      sourceLabel: "CodeCrafters Practice",
      matchReason: `Practice skill gap: ${matchedTerm || fallbackGap}`,
    };
  });
}
