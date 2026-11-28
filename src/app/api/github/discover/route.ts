import { NextResponse } from "next/server";
import { z } from "zod";
import {
  discoverGitHubOrganizations,
  discoverGitHubOrgsAndRepos,
  searchGitHubIssues,
} from "@/lib/github/discovery";
import { enforceRateLimit, RATE_LIMIT_PRESETS } from "@/lib/rate-limit";

const QuerySchema = z.object({
  tab: z.enum(["issues", "orgs", "repos"]).default("issues"),
  q: z.string().max(160).optional(),
  searchComments: z.enum(["true", "false"]).optional(),
  language: z.string().max(40).optional(),
  repoOrOrg: z.string().max(100).optional(),
  community: z.string().max(60).optional(),
  difficulty: z
    .enum(["any", "beginner", "intermediate", "advanced"])
    .optional(),
  label: z.string().max(60).optional(),
  assignment: z.enum(["any", "unassigned", "assigned"]).optional(),
  sort: z.enum(["updated", "comments", "created"]).optional(),
  program: z.enum(["all", "programs", "beginner"]).optional(),
  page: z.coerce.number().int().min(1).max(10).optional(),
});

export async function GET(request: Request) {
  const limited = enforceRateLimit(request, {
    scope: "github_discover",
    ...RATE_LIMIT_PRESETS.githubDiscover,
  });
  if (limited) return limited;

  const { searchParams } = new URL(request.url);
  const raw = Object.fromEntries(searchParams.entries());
  const parsed = QuerySchema.safeParse(raw);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid filter parameters" },
      { status: 400 }
    );
  }

  const p = parsed.data;

  if (p.tab === "orgs") {
    const result = await discoverGitHubOrganizations({
      query: p.q,
      language: p.language,
      program: p.program,
    });
    return NextResponse.json(result);
  }

  if (p.tab === "repos") {
    const result = await discoverGitHubOrgsAndRepos({
      query: p.q,
      language: p.language,
      program: p.program,
    });
    return NextResponse.json(result);
  }

  const result = await searchGitHubIssues({
    query: p.q,
    searchComments: p.searchComments === "true",
    language: p.language,
    repoOrOrg: p.repoOrOrg,
    communitySlug: p.community,
    difficulty: p.difficulty,
    label: p.label,
    assignment: p.assignment,
    sort: p.sort,
    page: p.page,
  });

  return NextResponse.json(result);
}
