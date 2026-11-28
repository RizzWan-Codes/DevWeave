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

const AnalyzeSchema = z.object({
  owner: z.string().trim().min(1).max(80),
  repo: z.string().trim().min(1).max(120),
  number: z.coerce.number().int().positive(),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = AnalyzeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid issue parameters" }, { status: 400 });
  }

  const { owner, repo, number } = parsed.data;
  const [issue, sessionUser] = await Promise.all([
    getGitHubIssueDetail(owner, repo, number),
    getSessionUser(),
  ]);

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
    communityRationale,
    hints,
    remainingCoins: profile?.coins ?? null,
  });
}
