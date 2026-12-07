"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ROLE_LABELS } from "@/lib/bots";
import type { Role } from "@/lib/types";

type SheetRow = {
  role: Role;
  usernames: string[];
};

const TEAM_ROLES: Exclude<Role, "dave">[] = [
  "sales",
  "design",
  "admin",
  "pm",
];

export function AuthForms({ sheet }: { sheet: SheetRow[] }) {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "register">("signin");
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Exclude<Role, "dave">>("sales");
  const [error, setError] = useState<string | null>(null);
  const [showSheet, setShowSheet] = useState(false);
  const [pending, startTransition] = useTransition();

  function switchMode(next: "signin" | "register") {
    setMode(next);
    setError(null);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await fetch(
        mode === "signin" ? "/api/auth/login" : "/api/auth/register",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            mode === "signin"
              ? { username, password }
              : { username, name, password, role },
          ),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          data.error ||
            (mode === "signin"
              ? "Could not sign in."
              : "Could not create account."),
        );
        return;
      }
      router.push("/home");
      router.refresh();
    });
  }

  function fillUsername(user: string) {
    setUsername(user);
    setMode("signin");
    setError(null);
  }

  return (
    <div className="w-full max-w-md">
      <div className="mb-5 flex gap-2 border-b border-[var(--line)] pb-3">
        <button
          type="button"
          className={`text-sm font-semibold ${
            mode === "signin" ? "text-[var(--teal)]" : "text-[var(--ink-soft)]"
          }`}
          onClick={() => switchMode("signin")}
        >
          Sign in
        </button>
        <span className="text-[var(--ink-soft)]">·</span>
        <button
          type="button"
          className={`text-sm font-semibold ${
            mode === "register"
              ? "text-[var(--teal)]"
              : "text-[var(--ink-soft)]"
          }`}
          onClick={() => switchMode("register")}
        >
          Create account
        </button>
      </div>

      <form onSubmit={submit} className="space-y-4">
        {mode === "register" && (
          <div>
            <label className="label" htmlFor="name">
              Full name
            </label>
            <input
              id="name"
              className="input"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alex Rivera"
              disabled={pending}
              required
            />
          </div>
        )}

        <div>
          <label className="label" htmlFor="username">
            Username
          </label>
          <input
            id="username"
            className="input"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="alex"
            disabled={pending}
            required
          />
        </div>

        {mode === "register" && (
          <div>
            <label className="label" htmlFor="role">
              Role
            </label>
            <select
              id="role"
              className="input"
              value={role}
              onChange={(e) =>
                setRole(e.target.value as Exclude<Role, "dave">)
              }
              disabled={pending}
              required
            >
              {TEAM_ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="label" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            type="password"
            className="input"
            autoComplete={
              mode === "signin" ? "current-password" : "new-password"
            }
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            disabled={pending}
            required
            minLength={mode === "register" ? 10 : undefined}
          />
          {mode === "register" && (
            <p className="mt-1.5 text-xs text-[var(--ink-soft)]">
              At least 10 characters. You choose it — it is not shared.
            </p>
          )}
        </div>

        {error && (
          <p className="text-sm text-[var(--warn)]" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="btn-primary w-full py-3"
          disabled={pending}
        >
          {pending
            ? mode === "signin"
              ? "Signing in…"
              : "Creating account…"
            : mode === "signin"
              ? "Sign in"
              : "Create account"}
        </button>
      </form>

      {mode === "signin" && (
        <div className="mt-8 border-t border-[var(--line)] pt-5">
          <button
            type="button"
            className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--teal)]"
            onClick={() => setShowSheet((v) => !v)}
          >
            {showSheet ? "Hide bootstrap accounts" : "Show bootstrap accounts"}
          </button>

          {showSheet && (
            <ul className="fade mt-4 space-y-3 text-sm text-[var(--ink-soft)]">
              {sheet.map((row) => (
                <li key={row.role}>
                  <div className="font-semibold text-[var(--ink)]">
                    {ROLE_LABELS[row.role]}
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--ink-soft)]">
                    Owner/bootstrap logins use your bound secrets — prefer Create
                    account for teammates.
                  </p>
                  <div className="mt-1 flex flex-wrap gap-2">
                    {row.usernames.map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => fillUsername(u)}
                        className="rounded-md border border-[var(--line)] bg-white/70 px-2 py-1 text-xs font-medium text-[var(--ink)] transition hover:border-[var(--teal)]"
                      >
                        {u}
                      </button>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
