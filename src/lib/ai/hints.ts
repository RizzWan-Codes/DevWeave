import "server-only";
import { z } from "zod";
import { getAdminDb } from "@/lib/firebase/admin";
import type { IssueDetailData } from "@/lib/github/discovery";
import { REWARD_RULES } from "@/lib/gamification";
import type { UserProfile } from "@/lib/profile";
import { generateStructuredAi, type AiProviderSource } from "./providers";

const HintOutputSchema = z.object({
  hint: z.string().min(12).max(900),
});

export interface UnlockedHintItem {
  id: string;
  userId: string;
  issueKey: string;
  hintIndex: number;
  levelAtGeneration: string;
  content: string;
  coinsSpent: number;
  provider: AiProviderSource;
  createdAt: string;
}

export type HintGuidanceBand = "Beginner" | "Intermediate" | "Advanced";

export function resolveHintBand(profile: UserProfile): HintGuidanceBand {
  if (
    profile.experienceLevel === "ADVANCED" ||
    profile.level === "Experienced Contributor"
  ) {
    return "Advanced";
  }
  if (
    profile.experienceLevel === "INTERMEDIATE" ||
    profile.level === "Growing Contributor" ||
    profile.level === "Learning Contributor"
  ) {
    return "Intermediate";
  }
  return "Beginner";
}

function getIssueKey(owner: string, repo: string, number: number): string {
  return `${owner}/${repo}#${number}`.toLowerCase();
}

function buildFallbackHint(
  issue: IssueDetailData,
  band: HintGuidanceBand,
  hintIndex: number
): string {
  const realPaths = (issue.repoContext?.treePaths ?? [])
    .map((p) => p.replace(/^\[dir\]\s*/, ""))
    .filter(Boolean);
  const sampleFile = realPaths.find((p) => !p.endsWith("/")) ?? realPaths[0];
  const testsPath = realPaths.find((p) => p.toLowerCase().includes("test"));

  if (band === "Beginner") {
    if (hintIndex === 1) {
      return sampleFile
        ? `Start by opening \`${sampleFile}\`${testsPath ? ` and checking \`${testsPath}\`` : ""} in ${issue.repoFullName}. Search the repo for key terms from #${issue.number} ("${issue.title.slice(0, 60)}") to locate the exact entry function before editing.`
        : `Read the issue description and any maintainer comments on #${issue.number} first, then search the repository for the symbol or error message mentioned in the title to find the target file.`;
    }
    if (hintIndex === 2) {
      return `Reproduce the issue behavior in a small local test${testsPath ? ` inside \`${testsPath}\`` : ""} first. Confirm inputs, edge cases, and expected return values before changing implementation code.`;
    }
    return `Check how neighboring functions handle edge cases and validation errors in the same module, and make sure your fix keeps existing tests passing cleanly.`;
  }

  if (band === "Intermediate") {
    if (hintIndex === 1) {
      return `This issue centers on the module handling "${issue.title.slice(0, 60)}". Inspect the relevant source module and its companion test suite${testsPath ? ` (see \`${testsPath}\`)` : ""}.`;
    }
    if (hintIndex === 2) {
      return `Trace how state or input flows across module boundaries for #${issue.number}, paying attention to boundary conditions and any maintainer constraints noted in comments.`;
    }
    return `Verify backward compatibility with existing callers and confirm all edge cases are covered by focused unit tests before committing.`;
  }

  // Advanced
  if (hintIndex === 1) {
    return `Investigate the subsystem layer responsible for "${issue.title.slice(0, 60)}" and check how invariants are enforced across callers.`;
  }
  if (hintIndex === 2) {
    return `Review cross-module side effects, error-propagation contracts, and any performance or regression constraints implied by the repository guidelines.`;
  }
  return `Audit edge-case coverage at the boundary layer and ensure any public interface guarantees remain intact.`;
}

async function generateHintText(
  issue: IssueDetailData,
  band: HintGuidanceBand,
  hintIndex: number,
  previousHints: string[]
): Promise<{ content: string; provider: AiProviderSource }> {
  const specificityRule =
    band === "Beginner"
      ? "User is Beginner level: give explicit, concrete orientation pointing to real repository paths/files from the provided tree (never invent paths) and specific investigation steps without writing the final solution."
      : band === "Intermediate"
        ? "User is Intermediate level: give module/subsystem-level pointers without handing over the exact line-by-line solution."
        : "User is Advanced level: give high-level architectural/layer guidance that encourages independent codebase exploration.";

  const systemPrompt = [
    "You are DevWeave's progressive coding mentor.",
    specificityRule,
    "CRITICAL: Ground every file or path reference ONLY in the provided Repository Paths. Never invent files. Guide investigation rather than revealing the complete code fix.",
    'Respond with JSON: { "hint": "..." }',
  ].join(" ");

  const userPrompt = [
    `Repository: ${issue.repoFullName}`,
    `Issue #${issue.number}: ${issue.title}`,
    `Body:\n${issue.body.slice(0, 1800)}`,
    issue.repoContext?.treePaths?.length
      ? `Real Repository Paths:\n${issue.repoContext.treePaths.slice(0, 40).join(", ")}`
      : "No repository file tree cached.",
    `Requested Hint Index: #${hintIndex} of 3`,
    previousHints.length > 0
      ? `Previous hints already shown (give a complementary next step):\n${previousHints.join("\n")}`
      : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  const { data, provider } = await generateStructuredAi({
    schema: HintOutputSchema,
    systemPrompt,
    userPrompt,
    fallback: () => ({ hint: buildFallbackHint(issue, band, hintIndex) }),
  });

  return { content: data.hint, provider };
}

export async function getUserUnlockedHints(
  uid: string,
  owner: string,
  repo: string,
  number: number
): Promise<UnlockedHintItem[]> {
  const db = getAdminDb();
  if (!db) return [];

  const issueKey = getIssueKey(owner, repo, number);
  const snap = await db
    .collection("unlockedHints")
    .where("userId", "==", uid)
    .where("issueKey", "==", issueKey)
    .get();

  return snap.docs
    .map((d) => d.data() as UnlockedHintItem)
    .sort((a, b) => a.hintIndex - b.hintIndex);
}

export async function ensureFirstFreeHint(
  profile: UserProfile,
  issue: IssueDetailData
): Promise<UnlockedHintItem[]> {
  const db = getAdminDb();
  const issueKey = getIssueKey(issue.owner, issue.repo, issue.number);
  const band = resolveHintBand(profile);

  if (!db) {
    return [
      {
        id: "local_1",
        userId: profile.id,
        issueKey,
        hintIndex: 1,
        levelAtGeneration: band,
        content: buildFallbackHint(issue, band, 1),
        coinsSpent: 0,
        provider: "grounded-local",
        createdAt: new Date().toISOString(),
      },
    ];
  }

  const existing = await getUserUnlockedHints(
    profile.id,
    issue.owner,
    issue.repo,
    issue.number
  );

  if (existing.some((h) => h.hintIndex === 1)) {
    return existing;
  }

  const generated = await generateHintText(issue, band, 1, []);
  const docId = `${profile.id}_${issue.owner}__${issue.repo}__${issue.number}_1`.toLowerCase();
  const item: UnlockedHintItem = {
    id: docId,
    userId: profile.id,
    issueKey,
    hintIndex: 1,
    levelAtGeneration: band,
    content: generated.content,
    coinsSpent: 0,
    provider: generated.provider,
    createdAt: new Date().toISOString(),
  };

  await db.collection("unlockedHints").doc(docId).set(item, { merge: true });
  return [item, ...existing].sort((a, b) => a.hintIndex - b.hintIndex);
}

export async function unlockPaidHint(
  profile: UserProfile,
  issue: IssueDetailData,
  hintIndex: 2 | 3
): Promise<{
  hint: UnlockedHintItem;
  remainingCoins: number;
  alreadyUnlocked: boolean;
}> {
  const db = getAdminDb();
  if (!db) {
    throw new Error("Database unavailable.");
  }

  const issueKey = getIssueKey(issue.owner, issue.repo, issue.number);
  const docId =
    `${profile.id}_${issue.owner}__${issue.repo}__${issue.number}_${hintIndex}`.toLowerCase();
  const hintRef = db.collection("unlockedHints").doc(docId);

  const existingHints = await getUserUnlockedHints(
    profile.id,
    issue.owner,
    issue.repo,
    issue.number
  );
  const already = existingHints.find((h) => h.hintIndex === hintIndex);
  if (already) {
    return {
      hint: already,
      remainingCoins: profile.coins,
      alreadyUnlocked: true,
    };
  }

  const band = resolveHintBand(profile);
  const generated = await generateHintText(
    issue,
    band,
    hintIndex,
    existingHints.map((h) => h.content)
  );

  const cost = REWARD_RULES.EXTRA_HINT_COST_COINS;
  const profileRef = db.collection("profiles").doc(profile.id);
  const ledgerKey = `hint_unlock_${docId}`;
  const ledgerRef = db.collection("rewardLedger").doc(ledgerKey);

  const txResult = await db.runTransaction(async (tx) => {
    const [pSnap, hSnap] = await Promise.all([
      tx.get(profileRef),
      tx.get(hintRef),
    ]);

    const currentProfile = pSnap.data() as UserProfile;

    if (hSnap.exists) {
      return {
        hint: hSnap.data() as UnlockedHintItem,
        remainingCoins: currentProfile.coins,
        alreadyUnlocked: true,
      };
    }

    if ((currentProfile.coins ?? 0) < cost) {
      throw new Error(
        `Not enough coins. You need ${cost} coins to unlock Hint #${hintIndex} (you have ${currentProfile.coins ?? 0}).`
      );
    }

    const remainingCoins = currentProfile.coins - cost;
    const now = new Date().toISOString();

    const newHint: UnlockedHintItem = {
      id: docId,
      userId: profile.id,
      issueKey,
      hintIndex,
      levelAtGeneration: band,
      content: generated.content,
      coinsSpent: cost,
      provider: generated.provider,
      createdAt: now,
    };

    tx.update(profileRef, {
      coins: remainingCoins,
      updatedAt: now,
    });
    tx.set(hintRef, newHint);
    tx.set(ledgerRef, {
      id: ledgerKey,
      userId: profile.id,
      eventType: "HINT_UNLOCKED",
      xpDelta: 0,
      coinDelta: -cost,
      idempotencyKey: ledgerKey,
      metadata: { issueKey, hintIndex },
      createdAt: now,
    });

    return {
      hint: newHint,
      remainingCoins,
      alreadyUnlocked: false,
    };
  });

  return txResult;
}
