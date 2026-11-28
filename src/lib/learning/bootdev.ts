export interface BootDevCourse {
  id: string;
  title: string;
  url: string;
  conceptTags: string[];
  summary: string;
}

export interface BootDevRecommendation extends BootDevCourse {
  gapReason: string;
}

const BOOTDEV_CATALOG: BootDevCourse[] = [
  {
    id: "learn-git",
    title: "Learn Git",
    url: "https://www.boot.dev/courses/learn-git",
    conceptTags: ["git", "branch", "merge", "collaboration", "pull request"],
    summary: "Branching, commits, rebasing, and collaborative Git workflows.",
  },
  {
    id: "learn-http-ts",
    title: "Learn HTTP Clients in TypeScript",
    url: "https://www.boot.dev/courses/learn-http-clients-typescript",
    conceptTags: ["http", "rest", "api", "fetch", "async", "json", "endpoints"],
    summary: "HTTP protocols, async requests, headers, and error handling in TypeScript.",
  },
  {
    id: "learn-sql",
    title: "Learn SQL",
    url: "https://www.boot.dev/courses/learn-sql",
    conceptTags: ["sql", "postgres", "sqlite", "database", "query", "schema", "migration"],
    summary: "Relational modeling, joins, constraints, and query optimization.",
  },
  {
    id: "learn-oop-python",
    title: "Learn Object Oriented Programming in Python",
    url: "https://www.boot.dev/courses/learn-object-oriented-programming-python",
    conceptTags: ["oop", "class", "inheritance", "polymorphism", "pytest", "testing"],
    summary: "Designing clean classes, encapsulation, and testable Python modules.",
  },
  {
    id: "learn-dsa-python",
    title: "Learn Data Structures and Algorithms in Python",
    url: "https://www.boot.dev/courses/learn-data-structures-and-algorithms-python",
    conceptTags: ["algorithm", "data structures", "tree", "graph", "complexity", "cache", "sort"],
    summary: "Trees, graphs, hash maps, sorting, and Big-O complexity reasoning.",
  },
  {
    id: "learn-linux",
    title: "Learn Linux",
    url: "https://www.boot.dev/courses/learn-linux",
    conceptTags: ["linux", "cli", "shell", "bash", "terminal", "permissions"],
    summary: "Shell navigation, process inspection, pipes, and CLI debugging.",
  },
  {
    id: "learn-docker",
    title: "Learn Docker",
    url: "https://www.boot.dev/courses/learn-docker",
    conceptTags: ["docker", "container", "compose", "deployment"],
    summary: "Images, containers, volumes, and reproducible dev environments.",
  },
  {
    id: "learn-memory-c",
    title: "Learn Memory Management in C",
    url: "https://www.boot.dev/courses/learn-memory-management-c",
    conceptTags: ["memory", "pointer", "c++", "c", "allocation", "segfault"],
    summary: "Stack vs. heap allocation, pointers, and safe memory patterns.",
  },
  {
    id: "learn-crypto",
    title: "Learn Cryptography in Python",
    url: "https://www.boot.dev/courses/learn-cryptography-python",
    conceptTags: ["security", "appsec", "crypto", "auth", "hashing", "validation", "sanitize"],
    summary: "Hashing, encryption primitives, and secure verification workflows.",
  },
  {
    id: "learn-functional-python",
    title: "Learn Functional Programming in Python",
    url: "https://www.boot.dev/courses/learn-functional-programming-python",
    conceptTags: ["functional", "closures", "machine learning", "data science", "pipeline"],
    summary: "Pure functions, recursion, immutability, and data transformation.",
  },
];

/**
 * Matches Boot.dev resources strictly against specific conceptual gaps
 * identified for an issue—never recommending a course merely because
 * it shares a programming language name.
 */
export function matchBootDevCourses(input: {
  potentiallyMissing: string[];
  partiallyFamiliar: string[];
  requiredConcepts: string[];
}): BootDevRecommendation[] {
  const gapTerms = [
    ...input.potentiallyMissing.map((g) => ({ term: g, weight: 3 })),
    ...input.partiallyFamiliar.map((g) => ({ term: g, weight: 2 })),
  ];

  // Fallback to non-language conceptual requirements only if user has zero declared gaps
  const searchPool =
    gapTerms.length > 0
      ? gapTerms
      : input.requiredConcepts.map((c) => ({ term: c, weight: 1 }));

  const scored: Array<BootDevRecommendation & { score: number }> = [];

  for (const course of BOOTDEV_CATALOG) {
    let bestScore = 0;
    let matchedGapLabel = "";

    for (const { term, weight } of searchPool) {
      const lowerTerm = term.toLowerCase();
      // Never match solely on bare programming language name (e.g. just "python" or "typescript")
      if (["python", "typescript", "javascript", "go", "c", "c++"].includes(lowerTerm)) {
        continue;
      }

      const hit = course.conceptTags.some(
        (tag) => lowerTerm.includes(tag) || tag.includes(lowerTerm)
      );
      if (hit) {
        bestScore += weight;
        if (!matchedGapLabel) {
          matchedGapLabel = term;
        }
      }
    }

    if (bestScore > 0 && matchedGapLabel) {
      scored.push({
        ...course,
        score: bestScore,
        gapReason: `Addresses conceptual gap: ${matchedGapLabel}`,
      });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ id, title, url, conceptTags, summary, gapReason }) => ({
      id,
      title,
      url,
      conceptTags,
      summary,
      gapReason,
    }));
}
