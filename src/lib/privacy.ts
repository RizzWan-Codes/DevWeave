export interface AuthorIdentityInput {
  id: string;
  displayName: string;
  avatarUrl?: string | null;
  githubUsername?: string | null;
  showGithub?: boolean;
  hideIdentity: boolean;
  level: string;
}

export interface PublicAuthorView {
  isAnonymous: boolean;
  displayName: string;
  avatarUrl: string | null;
  githubUsername: string | null;
  profileHref: string | null;
  level: string;
}

/**
 * Shared privacy serializer applied consistently across community feeds,
 * Q&A threads, issue-specific help posts, comments, and member listings.
 * Internal user IDs remain stored on records for moderation, PR verification,
 * and XP/coin allocation, but are never exposed when hideIdentity is true.
 */
export function toPublicAuthor(author: AuthorIdentityInput): PublicAuthorView {
  if (author.hideIdentity) {
    return {
      isAnonymous: true,
      displayName: "Anonymous Contributor",
      avatarUrl: null,
      githubUsername: null,
      profileHref: null,
      level: author.level,
    };
  }

  return {
    isAnonymous: false,
    displayName: author.displayName,
    avatarUrl: author.avatarUrl ?? null,
    githubUsername: author.showGithub ? (author.githubUsername ?? null) : null,
    profileHref: `/u/${author.id}`,
    level: author.level,
  };
}
