import Link from "next/link";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { ROLE_LABELS } from "@/lib/bots";
import { botsForRole } from "@/lib/grants";
import { getSession } from "@/lib/session";

export default async function HomePage() {
  const user = await getSession();
  if (!user) redirect("/");

  const bots = botsForRole(user.role);

  return (
    <div className="atmosphere min-h-screen">
      <AppHeader user={user} />
      <main className="mx-auto max-w-3xl px-5 py-12 sm:px-6">
        <header className="rise">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--teal)]">
            {ROLE_LABELS[user.role]}
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl font-semibold tracking-tight text-[var(--ink)] sm:text-5xl">
            Good to see you, {user.name.split(" ")[0]}
          </h1>
          <p className="mt-3 max-w-xl text-[var(--ink-soft)]">
            {user.role === "dave"
              ? "Owner access to the full bot catalog. Grants control what each role can open."
              : "These are the bots Dave granted to your role. Open one to chat."}
          </p>
        </header>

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
              No bots granted yet. Ask Dave to add your role on Grants.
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

        {user.role === "dave" && (
          <div className="rise rise-delay-2 mt-10">
            <Link href="/admin/grants" className="btn-primary">
              Manage role grants
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
