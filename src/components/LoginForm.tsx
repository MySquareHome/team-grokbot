"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ROLE_LABELS } from "@/lib/bots";
import type { Role } from "@/lib/types";

type SheetRow = {
  role: Role;
  password: string;
  usernames: string[];
};

export function LoginForm({ sheet }: { sheet: SheetRow[] }) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [showSheet, setShowSheet] = useState(false);
  const [pending, startTransition] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not sign in.");
        return;
      }
      router.push("/home");
      router.refresh();
    });
  }

  function fill(user: string, pass: string) {
    setUsername(user);
    setPassword(pass);
    setError(null);
  }

  return (
    <div className="w-full max-w-md">
      <form onSubmit={submit} className="space-y-4">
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
        <div>
          <label className="label" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            type="password"
            className="input"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            disabled={pending}
            required
          />
        </div>

        {error && (
          <p className="text-sm text-[var(--warn)]" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="btn-primary w-full py-3" disabled={pending}>
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <div className="mt-8 border-t border-[var(--line)] pt-5">
        <button
          type="button"
          className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--teal)]"
          onClick={() => setShowSheet((v) => !v)}
        >
          {showSheet ? "Hide demo accounts" : "Show demo accounts"}
        </button>

        {showSheet && (
          <ul className="fade mt-4 space-y-3 text-sm text-[var(--ink-soft)]">
            {sheet.map((row) => (
              <li key={row.role}>
                <div className="font-semibold text-[var(--ink)]">
                  {ROLE_LABELS[row.role]}
                  <span className="ml-2 font-normal text-[var(--ink-soft)]">
                    · {row.password}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap gap-2">
                  {row.usernames.map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => fill(u, row.password)}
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
    </div>
  );
}
