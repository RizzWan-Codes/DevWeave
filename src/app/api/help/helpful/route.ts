import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";
import { markHelpCommentHelpful } from "@/lib/help";
import { enforceRateLimit, RATE_LIMIT_PRESETS } from "@/lib/rate-limit";

const HelpfulSchema = z.object({
  commentId: z.string().trim().min(1).max(120),
});

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limited = enforceRateLimit(request, {
    scope: "help_helpful_vote",
    userId: user.uid,
    ...RATE_LIMIT_PRESETS.communityWrite,
  });
  if (limited) return limited;

  const raw = await request.json().catch(() => null);
  const parsed = HelpfulSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  try {
    const result = await markHelpCommentHelpful(user.uid, parsed.data.commentId);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Could not mark answer helpful",
      },
      { status: 400 }
    );
  }
}
