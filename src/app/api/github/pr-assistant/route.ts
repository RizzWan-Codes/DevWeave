import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";

const PrAssistantSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("draft"),
    repoFullName: z.string().trim().min(3),
    issueNumber: z.number().int().positive(),
    issueTitle: z.string().trim().min(2),
    summaryOfChanges: z.string().trim().min(5, "Describe what you changed").max(2000),
    testsRun: z.string().trim().max(1000).optional().default(""),
  }),
  z.object({
    mode: z.literal("review_feedback"),
    repoFullName: z.string().trim().min(3),
    issueNumber: z.number().int().positive(),
    reviewerComment: z
      .string()
      .trim()
      .min(5, "Paste the reviewer comment you want broken down")
      .max(3000),
  }),
]);

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const raw = await request.json().catch(() => null);
  const parsed = PrAssistantSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const payload = parsed.data;

  if (payload.mode === "draft") {
    const cleanTitle = payload.issueTitle
      .replace(/^(feat|fix|docs|chore):\s*/i, "")
      .trim();
    const prTitle = `fix: ${cleanTitle.slice(0, 64)} (#${payload.issueNumber})`;
    const testingBlock = payload.testsRun.trim()
      ? payload.testsRun.trim()
      : "- [ ] Added or updated relevant tests\n- [ ] Verified changes locally against existing test suite";

    const prBody = [
      `## Summary`,
      `Addresses #${payload.issueNumber} in \`${payload.repoFullName}\`.`,
      ``,
      `### Changes Made`,
      payload.summaryOfChanges.trim(),
      ``,
      `### Testing Summary`,
      testingBlock,
      ``,
      `### Checklist`,
      `- [ ] Followed the repository's contribution guidelines`,
      `- [ ] Kept changes focused on #${payload.issueNumber}`,
    ].join("\n");

    return NextResponse.json({
      prTitle,
      prBody,
      advisoryNote:
        "Advisory draft only — DevWeave never opens pull requests on your behalf. Copy and review this when opening your PR on GitHub.",
    });
  }

  // Structured breakdown of maintainer reviewer feedback
  const comment = payload.reviewerComment.trim();
  const actionItems: string[] = [];

  if (/test|assert|coverage|spec/i.test(comment)) {
    actionItems.push(
      "Add or update unit tests covering the edge cases mentioned by the reviewer."
    );
  }
  if (/type|lint|format|prettier|eslint|mypy|ruff/i.test(comment)) {
    actionItems.push(
      "Run the repository's linter/formatter/typechecker and fix style or type warnings."
    );
  }
  if (/rename|move|extract|refactor|simplify|split/i.test(comment)) {
    actionItems.push(
      "Adjust naming or extract helper logic to match the codebase structure requested."
    );
  }
  if (/doc|readme|comment|changelog/i.test(comment)) {
    actionItems.push(
      "Update documentation, docstrings, or inline comments explaining the why."
    );
  }
  if (actionItems.length === 0) {
    actionItems.push(
      "Read the specific file/line referenced by the reviewer, apply the requested change on your branch, push a new commit, and reply politely explaining what changed."
    );
  }

  return NextResponse.json({
    summary: `Reviewer feedback on ${payload.repoFullName} #${payload.issueNumber}:`,
    actionItems,
    suggestedReply:
      "Thanks for the review! I've updated the branch to address your feedback and re-ran the local checks—please let me know if anything else needs adjustment.",
    advisoryNote:
      "Advisory guidance only — review the actual GitHub thread and post your reply directly on GitHub.",
  });
}
