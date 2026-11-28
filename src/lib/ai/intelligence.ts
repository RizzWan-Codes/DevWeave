import "server-only";
import { createHash } from "crypto";
import { z } from "zod";
import { getAdminDb } from "@/lib/firebase/admin";
import type { IssueDetailData } from "@/lib/github/discovery";
import {
  generateStructuredAi,
  isBackboardConfigured,
  isOpenAiConfigured,
  type AiProviderSource,
} from "./providers";

const AssessmentOutputSchema = z.object({
  difficultyScore: z.number().min(0).max(10),
  difficultyExplanation: z.string().min(10).max(900),
  whatItIsAbout: z.string().min(10).max(600),
  whyItMatters: z.string().min(10).max(500),
  expectedOutcome: z.string().min(10).max(500),
  requiredConcepts: z.array(z.string().min(1).max(60)).min(1).max(8),
});

export interface IssueAssessmentResult {
  issueKey: string;
  difficultyScore: number;
  difficultyBand: string;
  difficultyExplanation: string;
  whatItIsAbout: string;
  whyItMatters: string;
  expectedOutcome: string;
  requiredConcepts: string[];
  provider: AiProviderSource;
  updatedAt: string;
  contextHash: string;
}

export interface SkillMatchBreakdown {
  alreadyPresent: string[];
  partiallyFamiliar: string[];
  potentiallyMissing: string[];
}

export function getDifficultyBandLabel(score: number): string {
  if (score <= 2.4) return "0–2 · Very Beginner-Friendly";
  if (score <= 4.4) return "3–4 · Beginner";
  if (score <= 6.4) return "5–6 · Intermediate";
  if (score <= 8.4) return "7–8 · Advanced";
  return "9–10 · Highly Advanced";
}

function buildContextHash(issue: IssueDetailData): string {
  const raw = `${issue.title}|${issue.updatedAt}|${issue.commentsCount}|${issue.labels.map((l) => l.name).join(",")}`;
  return createHash("sha256").update(raw).digest("hex").slice(0, 16);
}

function extractConceptsFromText(issue: IssueDetailData): string[] {
  const haystack = `${issue.title} ${issue.body} ${issue.comments.map((c) => c.body).join(" ")} ${issue.repoContext?.language ?? ""}`.toLowerCase();
  const concepts: string[] = [];

  const dictionary: Array<[RegExp, string]> = [
    [/\b(python|pip|venv)\b/, "Python"],
    [/\b(pytest|unittest|test suite|unit test)\b/, "Testing & pytest"],
    [/\b(typescript|tsconfig|type error|generics)\b/, "TypeScript"],
    [/\b(javascript|node\.?js|npm)\b/, "JavaScript"],
    [/\b(react|next\.?js|jsx|component)\b/, "React / Next.js"],
    [/\b(http|api|endpoint|rest|fetch|request|response)\b/, "HTTP & REST APIs"],
    [/\b(sql|postgres|sqlite|database|query|migration)\b/, "SQL & Databases"],
    [/\b(docker|container|dockerfile|compose)\b/, "Docker & Containers"],
    [/\b(git|branch|rebase|merge)\b/, "Git & Collaboration"],
    [/\b(linux|cli|bash|shell|terminal)\b/, "CLI & Shell"],
    [/\b(oop|class|inheritance|interface)\b/, "Object-Oriented Design"],
    [/\b(algorithm|graph|tree|complexity|sort|cache)\b/, "Data Structures & Algorithms"],
    [/\b(security|auth|xss|csrf|sanitize|crypto)\b/, "AppSec & Validation"],
    [/\b(pytorch|tensor|model|ml|training|dataset)\b/, "Machine Learning"],
    [/\b(c\+\+|cmake|pointer|memory|segfault)\b/, "C / C++ & Memory"],
    [/\b(doc|readme|markdown|typo|guide)\b/, "Technical Documentation"],
  ];

  for (const [pattern, label] of dictionary) {
    if (pattern.test(haystack) && !concepts.includes(label)) {
      concepts.push(label);
    }
  }

  if (concepts.length === 0) {
    if (issue.repoContext?.language) {
      concepts.push(issue.repoContext.language);
    }
    concepts.push("Git & Collaboration", "Codebase Reading");
  }

  return concepts.slice(0, 6);
}

function buildDeterministicAssessment(
  issue: IssueDetailData
): z.infer<typeof AssessmentOutputSchema> {
  const labels = issue.labels.map((l) => l.name.toLowerCase());
  const concepts = extractConceptsFromText(issue);

  let score = 4.5;
  if (labels.some((l) => l.includes("documentation") || l.includes("docs"))) {
    score = 1.8;
  } else if (labels.some((l) => l.includes("good first issue") || l.includes("starter"))) {
    score = 2.8;
  } else if (labels.some((l) => l.includes("help wanted"))) {
    score = 5.0;
  }
  if (labels.some((l) => l.includes("security") || l.includes("performance") || l.includes("breaking"))) {
    score = Math.max(score, 7.2);
  }
  if (issue.commentsCount >= 8) {
    score = Math.min(9.5, score + 0.8);
  }

  const roundedScore = Math.round(score * 10) / 10;
  const langLabel = issue.repoContext?.language ?? "the repository stack";
  const commentNote =
    issue.commentsCount > 0
      ? `There are ${issue.commentsCount} GitHub comments to review for maintainer clarifications.`
      : "No comments are posted yet, so check repository conventions carefully.";

  const firstBodySentence =
    issue.body
      .replace(/```[\s\S]*?```/g, "")
      .replace(/[#>*`]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 260) || issue.title;

  return {
    difficultyScore: roundedScore,
    difficultyExplanation: `Estimated from issue labels (${issue.labels.map((l) => l.name).join(", ") || "none"}), ${langLabel} context, and discussion depth. ${commentNote} Note: this is an estimate, not a guarantee.`,
    whatItIsAbout: `${issue.title}. ${firstBodySentence}`,
    whyItMatters: `Resolving #${issue.number} improves reliability and developer experience in ${issue.repoFullName}.`,
    expectedOutcome: `A focused pull request addressing #${issue.number} with relevant checks or tests verified locally.`,
    requiredConcepts: concepts,
  };
}

export async function assessGitHubIssue(
  issue: IssueDetailData
): Promise<IssueAssessmentResult> {
  const docId = `${issue.owner}__${issue.repo}__${issue.number}`.toLowerCase();
  const issueKey = `${issue.repoFullName}#${issue.number}`;
  const contextHash = buildContextHash(issue);
  const db = getAdminDb();
  const hasLiveAiKey = isBackboardConfigured() || isOpenAiConfigured();

  if (db) {
    const cachedSnap = await db.collection("issueAssessments").doc(docId).get();
    if (cachedSnap.exists) {
      const cached = cachedSnap.data() as IssueAssessmentResult;
      const shouldRefreshLocalWithLiveKey =
        hasLiveAiKey && cached.provider === "grounded-local";
      if (cached.contextHash === contextHash && !shouldRefreshLocalWithLiveKey) {
        return cached;
      }
    }
  }

  const systemPrompt = [
    "You are DevWeave's open-source issue analyst.",
    "Strictly analyze ONLY the provided GitHub issue, comments, and repository context.",
    "Never invent repository files, dependencies, or maintainer requirements that are not supported by the input.",
    "Respond with JSON matching keys: difficultyScore (0-10 number), difficultyExplanation, whatItIsAbout, whyItMatters, expectedOutcome, requiredConcepts (array of 2-6 short concept names).",
  ].join(" ");

  const commentsSnippet = issue.comments
    .slice(0, 8)
    .map((c) => `@${c.authorLogin} (${c.authorAssociation}): ${c.body.slice(0, 350)}`)
    .join("\n");

  const userPrompt = [
    `Repository: ${issue.repoFullName} (Primary language: ${issue.repoContext?.language ?? "Unknown"})`,
    `Issue #${issue.number}: ${issue.title}`,
    `Labels: ${issue.labels.map((l) => l.name).join(", ") || "None"}`,
    `Issue Body:\n${issue.body.slice(0, 2200)}`,
    commentsSnippet ? `Recent Comments:\n${commentsSnippet}` : "No comments yet.",
    issue.repoContext?.treePaths?.length
      ? `Repository Paths:\n${issue.repoContext.treePaths.slice(0, 30).join(", ")}`
      : "",
    `Scoring guide: 0-2 very beginner-friendly, 3-4 beginner, 5-6 intermediate, 7-8 advanced, 9-10 highly advanced.`,
  ]
    .filter(Boolean)
    .join("\n\n");

  const { data, provider } = await generateStructuredAi({
    schema: AssessmentOutputSchema,
    systemPrompt,
    userPrompt,
    fallback: () => buildDeterministicAssessment(issue),
  });

  const clampedScore = Math.max(0, Math.min(10, Math.round(data.difficultyScore * 10) / 10));
  const result: IssueAssessmentResult = {
    issueKey,
    difficultyScore: clampedScore,
    difficultyBand: getDifficultyBandLabel(clampedScore),
    difficultyExplanation: data.difficultyExplanation,
    whatItIsAbout: data.whatItIsAbout,
    whyItMatters: data.whyItMatters,
    expectedOutcome: data.expectedOutcome,
    requiredConcepts: data.requiredConcepts,
    provider,
    updatedAt: new Date().toISOString(),
    contextHash,
  };

  if (db) {
    await db.collection("issueAssessments").doc(docId).set(result, { merge: true });
  }

  return result;
}

const RELATED_SKILL_MAP: Record<string, string[]> = {
  "testing & pytest": ["python", "testing", "jest", "vitest"],
  "react / next.js": ["typescript", "javascript", "react", "next.js"],
  "http & rest apis": ["node.js", "fastapi", "typescript", "python", "go"],
  "sql & databases": ["sql", "postgres", "python", "node.js"],
  "git & collaboration": ["git & github", "git"],
  "technical documentation": ["git & github", "markdown"],
  "machine learning": ["python", "pytorch", "ai & ml", "data science"],
  "appsec & validation": ["cybersecurity", "python", "go", "typescript"],
  "c / c++ & memory": ["c++", "c", "rust"],
};

export function computeSkillMatch(input: {
  requiredConcepts: string[];
  repoLanguage: string | null;
  userSkills: string[];
  userInterests: string[];
}): SkillMatchBreakdown {
  const normalizedSkills = input.userSkills.map((s) => s.toLowerCase());
  const normalizedInterests = input.userInterests.map((i) => i.toLowerCase());
  const combinedUser = new Set([...normalizedSkills, ...normalizedInterests]);

  const candidates = Array.from(
    new Set([
      ...input.requiredConcepts,
      ...(input.repoLanguage ? [input.repoLanguage] : []),
    ])
  );

  const alreadyPresent: string[] = [];
  const partiallyFamiliar: string[] = [];
  const potentiallyMissing: string[] = [];

  for (const concept of candidates) {
    const lower = concept.toLowerCase();
    const directHit = Array.from(combinedUser).some(
      (u) => u === lower || lower.includes(u) || u.includes(lower)
    );

    if (directHit) {
      alreadyPresent.push(concept);
      continue;
    }

    const related = RELATED_SKILL_MAP[lower] ?? [];
    const partialHit = related.some((r) => combinedUser.has(r));

    if (partialHit) {
      partiallyFamiliar.push(concept);
    } else {
      potentiallyMissing.push(concept);
    }
  }

  return {
    alreadyPresent,
    partiallyFamiliar,
    potentiallyMissing,
  };
}

export function buildCommunityMatchRationale(input: {
  communityName: string | null;
  repoFullName: string;
  repoLanguage: string | null;
  userSkills: string[];
  userInterests: string[];
}): string {
  const skillHits = input.userSkills.filter((s) => {
    const lower = s.toLowerCase();
    return (
      input.repoLanguage?.toLowerCase() === lower ||
      input.repoFullName.toLowerCase().includes(lower)
    );
  });

  if (skillHits.length > 0 && input.communityName) {
    return `${input.communityName} & ${input.repoFullName} align directly with your ${skillHits.join(", ")} skill profile.`;
  }
  if (input.communityName && input.userInterests.some((i) => i.toLowerCase() === input.communityName!.toLowerCase())) {
    return `Matches your declared interest in ${input.communityName}.`;
  }
  return `Explores ${input.repoLanguage ?? "open-source"} patterns where peers in ${input.communityName ?? "DevWeave"} can support you.`;
}
