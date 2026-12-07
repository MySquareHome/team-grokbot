import { redirect } from "next/navigation";
import { AuthForms } from "@/components/AuthForms";
import { getSession } from "@/lib/session";
import { DEMO_ACCOUNT_SHEET } from "@/lib/users";

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect("/home");

  return (
    <main className="atmosphere relative min-h-screen">
      <div className="mx-auto grid min-h-screen max-w-6xl items-center gap-12 px-5 py-14 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16 lg:px-8">
        <section className="rise max-w-xl">
          <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--teal)]">
            My Square Home · internal
          </p>
          <h1 className="font-[family-name:var(--font-display)] text-[3.35rem] font-semibold leading-[0.98] tracking-tight text-[var(--ink)] sm:text-7xl">
            My Square Home
          </h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-[var(--ink-soft)]">
            Team Assist — your granted bots on Dave&apos;s single seat. Sign in
            or create an account; you only see what your role is allowed to use.
          </p>
          <p className="mt-8 max-w-sm text-sm leading-relaxed text-[var(--ink-soft)]">
            Admin includes Job Costing. Only Dave manages grants. Bot replies are
            sample data through the owner-seat proxy until live invoke is wired.
          </p>
        </section>

        <section className="rise rise-delay-1">
          <div className="surface rounded-2xl p-6 sm:p-8">
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-[var(--ink)]">
              Welcome
            </h2>
            <p className="mt-1.5 mb-6 text-sm text-[var(--ink-soft)]">
              Create your own password, or sign in if you already have an
              account.
            </p>
            <AuthForms sheet={DEMO_ACCOUNT_SHEET} />
          </div>
        </section>
      </div>
    </main>
  );
}
