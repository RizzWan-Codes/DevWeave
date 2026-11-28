import { Navbar } from "@/components/Navbar";
import { getSessionUser } from "@/lib/auth/session";
import { getProfileById } from "@/lib/profile";

export async function SessionNavbar({ activePath }: { activePath?: string }) {
  const user = await getSessionUser();
  const profile = user ? await getProfileById(user.uid) : null;

  return (
    <Navbar
      isAuthenticated={Boolean(user)}
      userName={profile?.displayName ?? user?.name ?? user?.email ?? null}
      activePath={activePath}
    />
  );
}
