"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

type Mode = "login" | "register";

export function AuthForms() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const body =
        mode === "login"
          ? { username, password }
          : { username, name, displayName, password };
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
        return;
      }
      router.push("/home");
      router.refresh();
    } catch {
      setError("Network error — try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="mb-5 flex gap-1 rounded-lg border border-[var(--line)] bg-white/50 p-1">
        <button
          type="button"
          className={`flex-1 rounded-md px-3 py-2 text-sm font-semibold transition ${
            mode === "login"
              ? "bg-[var(--teal)] text-[#f4fbfb]"
              : "text-[var(--ink-soft)] hover:text-[var(--ink)]"
          }`}
          onClick={() => {
            setMode("login");
            setError(null);
          }}
        >
          Sign in
        </button>
        <button
          type="button"
          className={`flex-1 rounded-md px-3 py-2 text-sm font-semibold transition ${
            mode === "register"
              ? "bg-[var(--teal)] text-[#f4fbfb]"
              : "text-[var(--ink-soft)] hover:text-[var(--ink)]"
          }`}
          onClick={() => {
            setMode("register");
            setError(null);
          }}
        >
          Create account
        </button>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        {mode === "register" ? (
          <>
            <div>
              <label className="label" htmlFor="auth-name">
                Full name
              </label>
              <input
                id="auth-name"
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                required
                minLength={2}
                maxLength={80}
              />
            </div>
            <div>
              <label className="label" htmlFor="auth-display">
                Preferred first name
              </label>
              <input
                id="auth-display"
                className="input"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                autoComplete="nickname"
                placeholder="What bots should call you"
                maxLength={64}
              />
            </div>
          </>
        ) : null}

        <div>
          <label className="label" htmlFor="auth-username">
            Username
          </label>
          <input
            id="auth-username"
            className="input"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            required
            minLength={3}
            maxLength={32}
            pattern="[A-Za-z0-9._\-]+"
          />
        </div>

        <div>
          <label className="label" htmlFor="auth-password">
            Password
          </label>
          <input
            id="auth-password"
            className="input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            required
            minLength={mode === "register" ? 10 : 1}
          />
        </div>

        {mode === "register" ? (
          <p className="text-sm leading-relaxed text-[var(--ink-soft)]">
            After you register, Dave approves your account and assigns a role
            before bots unlock. There is no self-serve Admin access.
          </p>
        ) : null}

        {error ? (
          <p className="text-sm text-[var(--warn)]" role="alert">
            {error}
          </p>
        ) : null}

        <button type="submit" className="btn-primary w-full" disabled={busy}>
          {busy
            ? mode === "login"
              ? "Signing in…"
              : "Creating account…"
            : mode === "login"
              ? "Sign in"
              : "Create account"}
        </button>
      </form>
    </div>
  );
}
