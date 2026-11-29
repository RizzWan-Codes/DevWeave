import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

interface NavbarProps {
  isAuthenticated?: boolean;
  userName?: string | null;
  activePath?: string;
}

export function Navbar({
  isAuthenticated = false,
  userName,
  activePath = "/",
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link href="/" className="group flex items-center gap-3">
          <Image
            src="/logo.png"
            alt="DevWeave logo"
            width={36}
            height={36}
            className="h-9 w-9 rounded-lg border border-border-strong object-cover transition-colors group-hover:border-accent"
          />
          <span className="font-display text-lg font-semibold tracking-tight text-ink">
            DevWeave
          </span>
        </Link>

        <nav className="hidden items-center gap-7 text-sm text-ink-secondary md:flex">
          <Link href="/communities" className="transition-colors hover:text-ink">
            Communities
          </Link>
          <Link href="/discover" className="transition-colors hover:text-ink">
            Discover
          </Link>
          <Link href="/help" className="transition-colors hover:text-ink">
            Help Forum
          </Link>
          <Link href="/#features" className="transition-colors hover:text-ink">
            Features
          </Link>
          <Link href="/#comparison" className="transition-colors hover:text-ink">
            Why DevWeave
          </Link>
          <Link href="/#hints" className="transition-colors hover:text-ink">
            AI &amp; Verification
          </Link>
          {isAuthenticated && (
            <Link
              href="/dashboard"
              className={`transition-colors hover:text-ink ${
                activePath === "/dashboard" ? "text-ink font-medium" : ""
              }`}
            >
              Dashboard
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <>
              <Link
                href="/dashboard"
                className="rounded-lg border border-border-strong bg-surface px-3.5 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-ink transition-colors hover:border-accent"
              >
                {userName ? userName.split(" ")[0] : "Dashboard"}
              </Link>
              <form action="/auth/signout" method="post">
                <button
                  type="submit"
                  className="cursor-pointer rounded-lg px-3 py-2 text-xs font-medium text-ink-muted transition-colors hover:text-ink"
                >
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-3.5 py-2 text-sm font-medium text-ink-secondary transition-colors hover:text-ink"
              >
                Log in
              </Link>
              <Link
                href="/login?mode=signup"
                className="brutal-btn inline-flex items-center gap-1.5 bg-accent px-4 py-2 text-sm font-semibold text-accent-ink"
              >
                Get started
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
