/**
 * Central PR reward configuration.
 * Change `PR_XP_PER_STAR` (e.g., 0.05 -> 0.1) here to update star-based XP
 * calculations across verification, ledger rewards, and UI display everywhere.
 */
export const PR_XP_PER_STAR = 0.05;
export const PR_MAX_TOTAL_XP = 500;
export const SELF_REPO_PR_XP = 1;
export const SELF_REPO_PR_COINS = 0;

export interface LevelDefinition {
  name: string;
  minXp: number;
  hintStyle: string;
}

export const LEVEL_DEFINITIONS: LevelDefinition[] = [
  {
    name: "New Contributor",
    minXp: 0,
    hintStyle: "Explicit file and function pointers to help you get oriented.",
  },
  {
    name: "Learning Contributor",
    minXp: 150,
    hintStyle: "Targeted module-level hints with light exploration.",
  },
  {
    name: "Growing Contributor",
    minXp: 450,
    hintStyle: "Focused subsystem clues that encourage independent debugging.",
  },
  {
    name: "Experienced Contributor",
    minXp: 1000,
    hintStyle: "High-level architectural pointers for self-directed investigation.",
  },
];

export const REWARD_RULES = {
  ONBOARDING_COMPLETE_XP: 50,
  ONBOARDING_COMPLETE_COINS: 25,
  PR_SUBMITTED_XP: 30,
  PR_MERGED_XP: 180,
  PR_MERGED_COINS: 60,
  PR_XP_PER_STAR,
  PR_MAX_TOTAL_XP,
  SELF_REPO_PR_XP,
  SELF_REPO_PR_COINS,
  HELPFUL_ANSWER_XP: 25,
  HELPFUL_ANSWER_COINS: 10,
  EXTRA_HINT_COST_COINS: 15,
} as const;

export function calculatePrStarBonusXp(repoStars: number): number {
  return Math.floor(Math.max(0, repoStars) * PR_XP_PER_STAR);
}

export function calculatePrRewards(input: {
  isOwnRepo: boolean;
  repoStars: number;
}): {
  submittedXp: number;
  mergedXp: number;
  mergedCoins: number;
  starBonusXp: number;
} {
  if (input.isOwnRepo) {
    return {
      submittedXp: SELF_REPO_PR_XP,
      mergedXp: 0,
      mergedCoins: SELF_REPO_PR_COINS,
      starBonusXp: 0,
    };
  }

  const rawStarBonusXp = calculatePrStarBonusXp(input.repoStars);
  const submittedXp = Math.min(REWARD_RULES.PR_SUBMITTED_XP, PR_MAX_TOTAL_XP);
  const maxMergedXp = Math.max(0, PR_MAX_TOTAL_XP - submittedXp);
  const mergedXp = Math.min(REWARD_RULES.PR_MERGED_XP + rawStarBonusXp, maxMergedXp);
  const starBonusXp = Math.max(0, mergedXp - REWARD_RULES.PR_MERGED_XP);

  return {
    submittedXp,
    mergedXp,
    mergedCoins: REWARD_RULES.PR_MERGED_COINS,
    starBonusXp,
  };
}

export function getLevelForXp(xp: number): LevelDefinition {
  let current = LEVEL_DEFINITIONS[0];
  for (const lvl of LEVEL_DEFINITIONS) {
    if (xp >= lvl.minXp) {
      current = lvl;
    }
  }
  return current;
}

export function getNextLevelProgress(xp: number): {
  current: LevelDefinition;
  next: LevelDefinition | null;
  progressPercent: number;
} {
  const current = getLevelForXp(xp);
  const currentIdx = LEVEL_DEFINITIONS.findIndex((l) => l.name === current.name);
  const next =
    currentIdx >= 0 && currentIdx < LEVEL_DEFINITIONS.length - 1
      ? LEVEL_DEFINITIONS[currentIdx + 1]
      : null;

  if (!next) {
    return { current, next: null, progressPercent: 100 };
  }

  const span = next.minXp - current.minXp;
  const gained = Math.max(0, xp - current.minXp);
  const progressPercent = Math.min(100, Math.round((gained / span) * 100));
  return { current, next, progressPercent };
}
