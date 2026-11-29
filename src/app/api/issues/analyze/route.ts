import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";
import { ensureProfileForAuthUser } from "@/lib/profile";
import { getGitHubIssueDetail } from "@/lib/github/discovery";
import {
  assessGitHubIssue,
  buildCommunityMatchRationale,
  computeSkillMatch,
} from "@/lib/ai/intelligence";
import { ensureFirstFreeHint } from "@/lib/ai/hints";
import { matchBootDevCourses } from "@/lib/learning/bootdev";
import { matchCodeCraftersForSkillGap } from "@/lib/learning/codecrafters";
import { enforceRateLimit, RATE_LIMIT_PRESETS } from "@/lib/rate-limit";

const AnalyzeSchema = z.object({
  owner: z.string().trim().min(1).max(80),
  repo: z.string().trim().min(1).max(120),
  number: z.coerce.number().int().positive(),
});

export async function POST(request: Request) {
  const sessionUser = await getSessionUser();
  const limited = enforceRateLimit(request, {
    scope: "issue_analyze",
    userId: sessionUser?.uid ?? null,
    ...RATE_LIMIT_PRESETS.ai,
  });
  if (limited) return limited;

  const body = await request.json().catch(() => null);
  const parsed = AnalyzeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid issue parameters" }, { status: 400 });
  }

  const { owner, repo, number } = parsed.data;
  const issue = await getGitHubIssueDetail(owner, repo, number);

  if (!issue) {
    return NextResponse.json({ error: "Issue not found" }, { status: 404 });
  }

  const profile = sessionUser
    ? await ensureProfileForAuthUser(sessionUser)
    : null;

  const assessment = await assessGitHubIssue(issue);

  const skillMatch = computeSkillMatch({
    requiredConcepts: assessment.requiredConcepts,
    repoLanguage: issue.repoContext?.language ?? null,
    userSkills: profile?.skills ?? [],
    userInterests: profile?.interests ?? [],
  });

  const bootdevRecommendations = matchBootDevCourses({
    potentiallyMissing: skillMatch.potentiallyMissing,
    partiallyFamiliar: skillMatch.partiallyFamiliar,
    requiredConcepts: assessment.requiredConcepts,
    repoLanguage: issue.repoContext?.language ?? null,
  });

  const codecraftersChallenges = matchCodeCraftersForSkillGap({
    potentiallyMissing: skillMatch.potentiallyMissing,
    partiallyFamiliar: skillMatch.partiallyFamiliar,
    requiredConcepts: assessment.requiredConcepts,
    repoLanguage: issue.repoContext?.language ?? null,
  });

  const communityRationale = profile
    ? buildCommunityMatchRationale({
        communityName: issue.associatedCommunity?.name ?? null,
        repoFullName: issue.repoFullName,
        repoLanguage: issue.repoContext?.language ?? null,
        userSkills: profile.skills,
        userInterests: profile.interests,
      })
    : null;

  const hints = profile ? await ensureFirstFreeHint(profile, issue) : [];

  return NextResponse.json({
    assessment,
    skillMatch,
    bootdevRecommendations,
    codecraftersChallenges,
    communityRationale,
    hints,
    remainingCoins: profile?.coins ?? null,
  });
}
