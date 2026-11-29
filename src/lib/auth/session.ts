import "server-only";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { getAdminAuth } from "@/lib/firebase/admin";

export const SESSION_COOKIE_NAME = "dw_session";
export const SESSION_DURATION_MS = 5 * 24 * 60 * 60 * 1000; // 5 days

export interface SessionUser {
  uid: string;
  email: string;
  name: string | null;
  picture: string | null;
  githubId: string | null;
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const adminAuth = getAdminAuth();
  if (!adminAuth) {
    return null;
  }

  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!sessionCookie) {
    return null;
  }

  try {
    await connection();
    const decoded = await adminAuth.verifySessionCookie(sessionCookie, false);
    const firebaseSignInProvider = decoded.firebase?.sign_in_provider;
    const githubIdentities = decoded.firebase?.identities?.["github.com"] as
      | string[]
      | undefined;
    const githubId =
      githubIdentities?.[0] ??
      (firebaseSignInProvider === "github.com" ? decoded.uid : null);

    return {
      uid: decoded.uid,
      email: decoded.email ?? `${decoded.uid}@users.devweave.local`,
      name: typeof decoded.name === "string" ? decoded.name : null,
      picture: typeof decoded.picture === "string" ? decoded.picture : null,
      githubId: githubId ?? null,
    };
  } catch {
    return null;
  }
}
