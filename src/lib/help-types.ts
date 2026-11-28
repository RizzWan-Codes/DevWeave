import type { PublicAuthorView } from "@/lib/privacy";

export const HELP_TYPES = [
  "Debugging",
  "Codebase Navigation",
  "Test Setup",
  "Concept Clarification",
  "PR / Git Workflow",
] as const;

export type HelpType = (typeof HELP_TYPES)[number];

export interface HelpPostView {
  id: string;
  repoFullName: string;
  issueNumber: number;
  issueUrl: string;
  issueTitle: string;
  title: string;
  problemDescription: string;
  alreadyTried: string;
  helpType: string;
  createdAt: string;
  commentCount: number;
  hasHelpfulAnswer: boolean;
  author: PublicAuthorView;
}

export interface HelpCommentView {
  id: string;
  helpPostId: string;
  parentId: string | null;
  body: string;
  isHelpful: boolean;
  helpfulCount: number;
  isOwnComment: boolean;
  createdAt: string;
  author: PublicAuthorView;
}

export interface HelpThreadDetail {
  post: HelpPostView;
  isPostAuthor: boolean;
  comments: HelpCommentView[];
}
