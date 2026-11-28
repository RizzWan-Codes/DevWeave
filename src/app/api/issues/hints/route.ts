import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";
import { ensureProfileForAuthUser } from "@/lib/profile";
import { getGitHubIssueDetail } from "@/lib/github/discovery";
import { unlockPaidHint } from "@/lib/ai/hints";
import { enforceRateLimit, RATE_LIMIT_PRESETS } from "@/lib/rate-limit";

const UnlockHintSchema = z.object({
  owner: z.string().trim().min(1).max(80),
  repo: z.string().trim().min(1).max(120),
  number: z.coerce.number().int().positive(),
  hintIndex: z.union([z.literal(2), z.literal(3)]),
});

export async function POST(request: Request) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limited = enforceRateLimit(request, {
    scope: "issue_hints",
    userId: sessionUser.uid,
    ...RATE_LIMIT_PRESETS.ai,
  });
  if (limited) return limited;

  const profile = await ensureProfileForAuthUser(sessionUser);
  if (!profile) {
    return NextResponse.json({ error: "Profile unavailable" }, { status: 500 });
  }

  const body = await request.json().catch(() => null);
  const parsed = UnlockHintSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid hint request" }, { status: 400 });
  }

  const { owner, repo, number, hintIndex } = parsed.data;
  const issue = await getGitHubIssueDetail(owner, repo, number);
  if (!issue) {
    return NextResponse.json({ error: "Issue not found" }, { status: 404 });
  }

  try {
    const result = await unlockPaidHint(profile, issue, hintIndex);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Could not unlock extra hint.",
      },
      { status: 400 }
    );
  }
}
