export interface BootDevCourse {
  id: string;
  title: string;
  url: string;
  language: "python" | "typescript" | "go" | "c" | null;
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
    language: null,
    conceptTags: ["git", "branch", "merge", "collaboration", "pull request", "version control"],
    summary: "Branching, commits, rebasing, and collaborative Git workflows.",
  },
  {
    id: "learn-git-2",
    title: "Learn Git 2",
    url: "https://www.boot.dev/courses/learn-git-2",
    language: null,
    conceptTags: ["rebase", "conflict", "bisect", "stash", "cherry-pick", "git workflow"],
    summary: "Merge conflict resolution, git bisect debugging, reflogs, and stashing.",
  },
  {
    id: "learn-linux",
    title: "Learn Linux",
    url: "https://www.boot.dev/courses/learn-linux",
    language: null,
    conceptTags: ["linux", "cli", "shell", "bash", "terminal", "permissions", "path"],
    summary: "Shell navigation, process inspection, pipes, and CLI debugging.",
  },
  {
    id: "learn-sql",
    title: "Learn SQL",
    url: "https://www.boot.dev/courses/learn-sql",
    language: null,
    conceptTags: ["sql", "postgres", "postgresql", "sqlite", "database", "query", "schema", "migration"],
    summary: "Relational modeling, joins, constraints, and query optimization.",
  },
  {
    id: "learn-docker",
    title: "Learn Docker",
    url: "https://www.boot.dev/courses/learn-docker",
    language: null,
    conceptTags: ["docker", "container", "dockerfile", "compose", "deployment"],
    summary: "Images, containers, volumes, and reproducible dev environments.",
  },
  {
    id: "learn-ci-cd",
    title: "Learn CI/CD with GitHub Actions & Docker",
    url: "https://www.boot.dev/courses/learn-ci-cd",
    language: null,
    conceptTags: ["ci", "cd", "ci/cd", "github actions", "workflow", "pipeline", "lint"],
    summary: "Automated build pipelines, linting, test checks, and GitHub Actions.",
  },
  {
    id: "learn-code-python",
    title: "Learn Code in Python",
    url: "https://www.boot.dev/courses/learn-code-python",
    language: "python",
    conceptTags: ["python", "python syntax", "loops", "functions", "dictionaries", "lists"],
    summary: "Core Python syntax, functions, control flow, and debugging basics.",
  },
  {
    id: "learn-oop-python",
    title: "Learn Object Oriented Programming in Python",
    url: "https://www.boot.dev/courses/learn-object-oriented-programming-python",
    language: "python",
    conceptTags: ["oop", "class", "inheritance", "polymorphism", "pytest", "encapsulation"],
    summary: "Designing clean classes, encapsulation, and testable Python modules.",
  },
  {
    id: "learn-dsa-python",
    title: "Learn Data Structures and Algorithms in Python",
    url: "https://www.boot.dev/courses/learn-data-structures-and-algorithms-python",
    language: "python",
    conceptTags: ["algorithm", "data structures", "tree", "graph", "complexity", "cache", "sort"],
    summary: "Trees, graphs, hash maps, sorting, and Big-O complexity reasoning.",
  },
  {
    id: "learn-crypto-python",
    title: "Learn Cryptography in Python",
    url: "https://www.boot.dev/courses/learn-cryptography-python",
    language: "python",
    conceptTags: ["security", "appsec", "crypto", "cryptography", "auth", "hashing", "encryption"],
    summary: "Hashing, encryption primitives, and secure verification workflows.",
  },
  {
    id: "learn-functional-python",
    title: "Learn Functional Programming in Python",
    url: "https://www.boot.dev/courses/learn-functional-programming-python",
    language: "python",
    conceptTags: ["functional", "closures", "recursion", "immutability", "decorators"],
    summary: "Pure functions, recursion, immutability, and data transformation.",
  },
  {
    id: "learn-typescript",
    title: "Learn TypeScript",
    url: "https://www.boot.dev/courses/learn-typescript",
    language: "typescript",
    conceptTags: ["typescript", "type safety", "interfaces", "generics", "tsconfig", "type annotations"],
    summary: "Strong typing, interfaces, generics, and safer JavaScript/TypeScript code.",
  },
  {
    id: "learn-http-ts",
    title: "Learn HTTP Clients in TypeScript",
    url: "https://www.boot.dev/courses/learn-http-clients-typescript",
    language: "typescript",
    conceptTags: ["http", "rest", "api", "fetch", "async", "json", "endpoints"],
    summary: "HTTP protocols, async requests, headers, and error handling in TypeScript.",
  },
  {
    id: "learn-go",
    title: "Learn Go",
    url: "https://www.boot.dev/courses/learn-go",
    language: "go",
    conceptTags: ["go", "golang", "structs", "goroutines", "channels", "go error handling"],
    summary: "Go syntax, interfaces, error handling, goroutines, and channels.",
  },
  {
    id: "learn-http-go",
    title: "Learn HTTP Servers in Go",
    url: "https://www.boot.dev/courses/learn-http-servers-go",
    language: "go",
    conceptTags: ["http", "rest", "api", "server", "router", "middleware", "jwt"],
    summary: "JSON APIs, routing, middleware, and authentication in Go.",
  },
  {
    id: "learn-memory-c",
    title: "Learn Memory Management in C",
    url: "https://www.boot.dev/courses/learn-memory-management-c",
    language: "c",
    conceptTags: ["memory", "pointer", "c++", "c", "allocation", "segfault", "heap", "stack"],
    summary: "Stack vs. heap allocation, pointers, and low-level memory patterns.",
  },
];

function isLanguageCompatible(
  courseLanguage: BootDevCourse["language"],
  repoLanguageLower: string,
  allTermsLower: string
): boolean {
  if (!courseLanguage) return true;

  if (courseLanguage === "python") {
    return (
      /\bpython\b/.test(repoLanguageLower) ||
      /\b(python|pytest|fastapi|flask|django|pytorch|pandas)\b/.test(allTermsLower)
    );
  }
  if (courseLanguage === "typescript") {
    return (
      /\b(typescript|javascript)\b/.test(repoLanguageLower) ||
      /\b(typescript|javascript|node\.?js|react|next\.?js|tsx|jsx)\b/.test(
        allTermsLower
      )
    );
  }
  if (courseLanguage === "go") {
    return (
      /\bgo(lang)?\b/.test(repoLanguageLower) ||
      /\b(go|golang)\b/.test(allTermsLower)
    );
  }
  if (courseLanguage === "c") {
    return (
      /\b(c|c\+\+)\b/.test(repoLanguageLower) ||
      /\b(c|c\+\+|memory management|pointer|allocation|segfault)\b/.test(
        allTermsLower
      )
    );
  }

  return true;
}

/**
 * Matches Boot.dev resources strictly against actual identified skill gaps
 * and compatible languages—never forcing an unrelated language course (such as
 * recommending Python for a Rust issue).
 */
export function matchBootDevCourses(input: {
  potentiallyMissing: string[];
  partiallyFamiliar: string[];
  requiredConcepts: string[];
  repoLanguage?: string | null;
}): BootDevRecommendation[] {
  const gapTerms = [
    ...input.potentiallyMissing.map((g) => ({ term: g, weight: 3 })),
    ...input.partiallyFamiliar.map((g) => ({ term: g, weight: 2 })),
  ];

  // Only match against actual gaps (missing or partially familiar) when gaps exist
  const searchPool =
    gapTerms.length > 0
      ? gapTerms
      : input.requiredConcepts.map((c) => ({ term: c, weight: 1 }));

  const repoLanguageLower = (input.repoLanguage ?? "").toLowerCase();
  const allTermsLower = searchPool.map((t) => t.term.toLowerCase()).join(" | ");

  const scored: Array<BootDevRecommendation & { score: number }> = [];

  for (const course of BOOTDEV_CATALOG) {
    if (!isLanguageCompatible(course.language, repoLanguageLower, allTermsLower)) {
      continue;
    }

    let bestScore = 0;
    let matchedGapLabel = "";

    for (const { term, weight } of searchPool) {
      const lowerTerm = term.trim().toLowerCase();
      if (!lowerTerm) continue;

      const hit = course.conceptTags.some((tag) => {
        if (tag.length <= 2) {
          // Exact word match for short tags like "go", "c", "ci"
          const regex = new RegExp(`\\b${tag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`);
          return regex.test(lowerTerm);
        }
        return lowerTerm.includes(tag) || tag.includes(lowerTerm);
      });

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
        gapReason: `Addresses skill gap: ${matchedGapLabel}`,
      });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ id, title, url, language, conceptTags, summary, gapReason }) => ({
      id,
      title,
      url,
      language,
      conceptTags,
      summary,
      gapReason,
    }));
}
