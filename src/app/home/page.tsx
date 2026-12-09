import Link from "next/link";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { PreferredNameEditor } from "@/components/PreferredNameEditor";
import { ROLE_BLURBS, ROLE_LABELS } from "@/lib/bots";
import { botsForUser } from "@/lib/grants";
import { getSession } from "@/lib/session";
import { userCanAccessApp } from "@/lib/users";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  const user = await getSession();
  if (!user) redirect("/");

  const { notice } = await searchParams;
  const pending = !userCanAccessApp(user);
  const bots = pending ? [] : botsForUser(user);

  return (
    <div className="atmosphere min-h-screen">
      <AppHeader user={user} />
      <main className="mx-auto max-w-3xl px-5 py-12 sm:px-6">
        {notice === "bot-denied" ? (
          <p
            className="rise mb-6 rounded-lg border border-[var(--line)] bg-white/70 px-4 py-3 text-sm text-[var(--ink)]"
            role="status"
          >
            That bot isn&apos;t available to your role.
          </p>
        ) : null}
        {notice === "bot-missing" ? (
          <p
            className="rise mb-6 rounded-lg border border-[var(--line)] bg-white/70 px-4 py-3 text-sm text-[var(--ink)]"
            role="status"
          >
            That bot wasn&apos;t found.
          </p>
        ) : null}
        {notice === "admin-only" ? (
          <p
            className="rise mb-6 rounded-lg border border-[var(--line)] bg-white/70 px-4 py-3 text-sm text-[var(--ink)]"
            role="status"
          >
            Only Dave can open the admin page to approve users and manage grants.
          </p>
        ) : null}

        <header className="rise">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--teal)]">
            {ROLE_LABELS[user.role]}
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl font-semibold tracking-tight text-[var(--ink)] sm:text-5xl">
            Good to see you, {user.displayName}
          </h1>
          <p className="mt-3 max-w-xl text-[var(--ink-soft)]">
            {pending
              ? "Your account is waiting for Dave to approve access and assign a role. You'll see your bots here once that happens."
              : user.role === "dave"
                ? "Owner access to the full bot catalog. Approve users and manage grants from Admin."
                : ROLE_BLURBS[user.role]}
          </p>
        </header>

        {pending ? (
          <section className="rise rise-delay-1 mt-10 border-y border-[var(--line)] py-10">
            <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold tracking-tight">
              Waiting for access
            </h2>
            <p className="mt-3 max-w-xl text-[var(--ink-soft)]">
              Dave reviews new accounts and assigns Sales, Design, Admin, or
              Project Manager. You can sign out and come back after he
              approves you.
            </p>
          </section>
        ) : (
          <section className="rise rise-delay-1 mt-10">
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold tracking-tight">
                Your bots
              </h2>
              <span className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--ink-soft)]">
                {bots.length} available
              </span>
            </div>

            {bots.length === 0 ? (
              <p className="border-y border-[var(--line)] py-8 text-[var(--ink-soft)]">
                No bots granted yet. Ask Dave to add bots for your role on
                Grants.
              </p>
            ) : (
              <ul className="border-y border-[var(--line)]">
                {bots.map((bot) => (
                  <li key={bot.id}>
                    <Link href={`/chat/${bot.id}`} className="bot-row group">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="bot-row-title font-[family-name:var(--font-display)] text-xl font-semibold tracking-tight text-[var(--ink)] transition">
                            {bot.name}
                          </div>
                          <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-[var(--ink-soft)]">
                            {bot.summary}
                          </p>
                          <p className="mt-3 text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--teal)]">
                            {bot.sopRefs.join(" · ")}
                          </p>
                        </div>
                        <span className="mt-1 shrink-0 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-soft)] opacity-0 transition group-hover:opacity-100">
                          Open →
                        </span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {user.role === "dave" && (
          <div className="rise rise-delay-2 mt-10 flex flex-wrap gap-3">
            <Link href="/admin" className="btn-primary">
              Manage users &amp; grants
            </Link>
          </div>
        )}

        {/* Registered accounts (not bootstrap seeds) can fix the greeting. */}
        {/^u-[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(user.id) ? (
          <PreferredNameEditor initialDisplayName={user.displayName} />
        ) : null}
      </main>
    </div>
  );
}
