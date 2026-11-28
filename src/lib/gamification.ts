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
  HELPFUL_ANSWER_XP: 25,
  HELPFUL_ANSWER_COINS: 10,
  EXTRA_HINT_COST_COINS: 15,
} as const;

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
