import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";
import { addHelpComment } from "@/lib/help";
import { enforceRateLimit, RATE_LIMIT_PRESETS } from "@/lib/rate-limit";

const HelpCommentSchema = z.object({
  helpPostId: z.string().trim().min(1).max(120),
  body: z.string().trim().min(2, "Reply cannot be empty").max(3000),
  parentId: z.string().trim().max(120).optional(),
});

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limited = enforceRateLimit(request, {
    scope: "help_comment_create",
    userId: user.uid,
    ...RATE_LIMIT_PRESETS.communityWrite,
  });
  if (limited) return limited;

  const raw = await request.json().catch(() => null);
  const parsed = HelpCommentSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid comment" },
      { status: 400 }
    );
  }

  try {
    const comment = await addHelpComment(user, parsed.data);
    return NextResponse.json({ comment });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to post reply" },
      { status: 400 }
    );
  }
}
