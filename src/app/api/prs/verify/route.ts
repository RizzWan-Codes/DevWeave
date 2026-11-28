import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";
import {
  syncUserGithubPullRequests,
  verifyAndTrackPullRequest,
} from "@/lib/github/verify-pr";
import { enforceRateLimit, RATE_LIMIT_PRESETS } from "@/lib/rate-limit";

const VerifySchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("verify_url"),
    prUrl: z.string().trim().url(),
    issueUrl: z.string().trim().url().optional(),
  }),
  z.object({
    mode: z.literal("sync"),
    auto: z.boolean().optional(),
  }),
]);

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limited = enforceRateLimit(request, {
    scope: "pr_verify",
    userId: user.uid,
    ...RATE_LIMIT_PRESETS.githubDiscover,
  });
  if (limited) return limited;

  const raw = await request.json().catch(() => null);
  const parsed = VerifySchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid PR request" },
      { status: 400 }
    );
  }

  try {
    if (parsed.data.mode === "sync") {
      const result = await syncUserGithubPullRequests(user.uid, {
        respectCooldown: Boolean(parsed.data.auto),
      });
      return NextResponse.json(result);
    }

    const result = await verifyAndTrackPullRequest(
      user.uid,
      parsed.data.prUrl,
      parsed.data.issueUrl ?? null
    );
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Pull request verification failed",
      },
      { status: 400 }
    );
  }
}
