import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";
import { createHelpPost, HELP_TYPES, listHelpPosts } from "@/lib/help";
import { enforceRateLimit, RATE_LIMIT_PRESETS } from "@/lib/rate-limit";

const CreateHelpPostSchema = z.object({
  repoFullName: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/, "Use owner/repo format"),
  issueNumber: z.coerce.number().int().positive(),
  issueUrl: z.string().trim().url().optional(),
  issueTitle: z.string().trim().min(2).max(200).optional(),
  title: z.string().trim().min(5, "Title must be at least 5 characters").max(160),
  problemDescription: z
    .string()
    .trim()
    .min(12, "Describe what you're stuck on (min 12 characters)")
    .max(4000),
  alreadyTried: z
    .string()
    .trim()
    .min(8, "Share what you've already tried (min 8 characters)")
    .max(3000),
  helpType: z.enum(HELP_TYPES),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const posts = await listHelpPosts({
    repoFullName: searchParams.get("repo") ?? undefined,
    issueNumber: searchParams.get("issue")
      ? Number.parseInt(searchParams.get("issue")!, 10)
      : undefined,
    helpType: searchParams.get("helpType") ?? undefined,
    query: searchParams.get("q") ?? undefined,
  });

  return NextResponse.json({ posts });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limited = enforceRateLimit(request, {
    scope: "help_post_create",
    userId: user.uid,
    ...RATE_LIMIT_PRESETS.communityWrite,
  });
  if (limited) return limited;

  const raw = await request.json().catch(() => null);
  const parsed = CreateHelpPostSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid help post" },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const issueUrl =
    data.issueUrl ||
    `https://github.com/${data.repoFullName}/issues/${data.issueNumber}`;
  const issueTitle =
    data.issueTitle || `${data.repoFullName} #${data.issueNumber}`;

  try {
    const post = await createHelpPost(user, {
      repoFullName: data.repoFullName,
      issueNumber: data.issueNumber,
      issueUrl,
      issueTitle,
      title: data.title,
      problemDescription: data.problemDescription,
      alreadyTried: data.alreadyTried,
      helpType: data.helpType,
    });
    return NextResponse.json({ post });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create help post" },
      { status: 500 }
    );
  }
}
