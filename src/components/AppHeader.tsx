"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ROLE_LABELS } from "@/lib/bots";
import type { SessionUser } from "@/lib/types";

export function AppHeader({ user }: { user: SessionUser }) {
  const router = useRouter();
  const pathname = usePathname();
  const onGrants = pathname.startsWith("/admin/grants");
  const onHome = pathname === "/home" || pathname.startsWith("/chat");

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-20 border-b border-[var(--line)] bg-[color-mix(in_srgb,var(--surface)_88%,transparent)] backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-3.5 sm:px-6">
        <Link href="/home" className="min-w-0">
          <div className="font-[family-name:var(--font-display)] text-lg font-semibold tracking-tight text-[var(--ink)] sm:text-xl">
            My Square Home
          </div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--ink-soft)]">
            Team Assist
          </div>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          <Link
            href="/home"
            className={`btn-ghost ${onHome && !onGrants ? "bg-[var(--teal-soft)] text-[var(--teal-deep)]" : ""}`}
          >
            Bots
          </Link>
          {user.role === "dave" && (
            <Link
              href="/admin/grants"
              className={`btn-ghost ${onGrants ? "bg-[var(--teal-soft)] text-[var(--teal-deep)]" : ""}`}
            >
              Grants
            </Link>
          )}
          <div className="mx-1 hidden h-6 w-px bg-[var(--line)] sm:block" />
          <div className="hidden text-right sm:block">
            <div className="text-sm font-semibold text-[var(--ink)]">
              {user.displayName}
            </div>
            <div className="text-[11px] text-[var(--ink-soft)]">
              @{user.username} · {ROLE_LABELS[user.role]}
            </div>
          </div>
          <button type="button" onClick={logout} className="btn-ghost">
            Sign out
          </button>
        </nav>
      </div>
    </header>
  );
}
