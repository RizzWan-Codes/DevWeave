import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminAuth } from "@/lib/firebase/admin";
import {
  SESSION_COOKIE_NAME,
  SESSION_DURATION_MS,
  type SessionUser,
} from "@/lib/auth/session";
import { ensureProfileForAuthUser } from "@/lib/profile";
import { enforceRateLimit, RATE_LIMIT_PRESETS } from "@/lib/rate-limit";

const SessionSchema = z.object({
  idToken: z.string().min(20),
  githubUsername: z.string().trim().min(1).max(60).optional(),
});

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, {
    scope: "auth_session",
    ...RATE_LIMIT_PRESETS.auth,
  });
  if (limited) return limited;

  const adminAuth = getAdminAuth();
  if (!adminAuth) {
    return NextResponse.json(
      { error: "Authentication service is not configured." },
      { status: 503 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = SessionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid session payload." }, { status: 400 });
  }

  try {
    const decoded = await adminAuth.verifyIdToken(parsed.data.idToken, true);
    const sessionCookie = await adminAuth.createSessionCookie(
      parsed.data.idToken,
      { expiresIn: SESSION_DURATION_MS }
    );

    const githubIdentities = decoded.firebase?.identities?.["github.com"] as
      | string[]
      | undefined;

    const sessionUser: SessionUser = {
      uid: decoded.uid,
      email: decoded.email ?? `${decoded.uid}@users.devweave.local`,
      name: typeof decoded.name === "string" ? decoded.name : null,
      picture: typeof decoded.picture === "string" ? decoded.picture : null,
      githubId: githubIdentities?.[0] ?? null,
    };

    const profile = await ensureProfileForAuthUser(
      sessionUser,
      parsed.data.githubUsername ?? null
    );

    const response = NextResponse.json({
      ok: true,
      onboardingCompleted: profile?.onboardingCompleted ?? false,
    });

    response.cookies.set(SESSION_COOKIE_NAME, sessionCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: Math.floor(SESSION_DURATION_MS / 1000),
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Unable to verify authentication token." },
      { status: 401 }
    );
  }
}
