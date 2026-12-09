"use client";

import { useMemo, useState, useTransition } from "react";
import { ROLE_LABELS, TEAM_ROLES } from "@/lib/bots";
import type { Bot, BotId, TeamRole } from "@/lib/types";

function packLabel(pack: Bot["rolePack"]): string {
  if (pack === "owner") return "Owner";
  return ROLE_LABELS[pack];
}

export function GrantsClient({
  initialGrants,
  catalog,
}: {
  initialGrants: Record<TeamRole, BotId[]>;
  catalog: Bot[];
}) {
  const [grants, setGrants] = useState(initialGrants);
  const [role, setRole] = useState<TeamRole>("sales");
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  const granted = useMemo(() => new Set(grants[role] ?? []), [grants, role]);

  function toggle(botId: BotId, enabled: boolean) {
    setMessage(null);
    startTransition(async () => {
      const res = await fetch("/api/grants", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle", role, botId, enabled }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || "Update failed");
        return;
      }
      setGrants(data.grants);
    });
  }

  function reset() {
    setMessage(null);
    startTransition(async () => {
      const res = await fetch("/api/grants", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || "Reset failed");
        return;
      }
      setGrants(data.grants);
      setMessage("Restored default role packs and cleared per-person overrides.");
    });
  }

  return (
    <div className="py-12">
      <header className="rise">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--teal)]">
          Dave only
        </p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl font-semibold tracking-tight">
          Role grants
        </h1>
        <p className="mt-3 max-w-xl text-[var(--ink-soft)]">
          Default bots for each role. You can still override one person at a
          time under People.
        </p>
      </header>

      <div className="rise rise-delay-1 mt-8 flex flex-wrap items-center gap-2">
        {TEAM_ROLES.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRole(r)}
            className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
              role === r
                ? "bg-[var(--teal)] text-[#f4fbfb]"
                : "border border-[var(--line)] bg-white/70 text-[var(--ink-soft)] hover:border-[var(--teal)]"
            }`}
          >
            {ROLE_LABELS[r]}
          </button>
        ))}
        <button
          type="button"
          className="btn-ghost ml-auto"
          onClick={reset}
          disabled={pending}
        >
          Reset defaults
        </button>
      </div>

      {message && (
        <p className="mt-4 text-sm text-[var(--teal-deep)]">{message}</p>
      )}

      <ul className="rise rise-delay-2 mt-6 border-y border-[var(--line)]">
        {catalog.map((bot) => {
          const on = granted.has(bot.id);
          return (
            <li
              key={bot.id}
              className="flex items-start justify-between gap-4 border-b border-[var(--line)] py-4 last:border-b-0"
            >
              <div>
                <div className="font-[family-name:var(--font-display)] text-lg font-semibold text-[var(--ink)]">
                  {bot.name}
                </div>
                <div className="mt-1 text-sm text-[var(--ink-soft)]">
                  {bot.summary}
                </div>
                <div className="mt-2 text-[11px] uppercase tracking-[0.12em] text-[var(--ink-soft)]">
                  Pack: {packLabel(bot.rolePack)} · {bot.id}
                </div>
              </div>
              <label className="flex shrink-0 cursor-pointer items-center gap-2 pt-1 text-sm font-semibold">
                <input
                  type="checkbox"
                  checked={on}
                  disabled={pending}
                  onChange={(e) => toggle(bot.id, e.target.checked)}
                />
                {on ? "On" : "Off"}
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
