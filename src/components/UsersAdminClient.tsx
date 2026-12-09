"use client";

import { useMemo, useState, useTransition } from "react";
import { ROLE_LABELS, TEAM_ROLES } from "@/lib/bots";
import type { Bot, BotId, ManagedUser, TeamRole } from "@/lib/types";

type Overrides = Record<string, Partial<Record<BotId, boolean>>>;

export function UsersAdminClient({
  initialUsers,
  catalog,
  initialOverrides,
  roleGrants,
}: {
  initialUsers: ManagedUser[];
  catalog: Bot[];
  initialOverrides: Overrides;
  roleGrants: Record<TeamRole, BotId[]>;
}) {
  const [users, setUsers] = useState(initialUsers);
  const [overrides, setOverrides] = useState(initialOverrides);
  const [grants] = useState(roleGrants);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [roleDrafts, setRoleDrafts] = useState<Record<string, TeamRole>>({});
  const [nameDrafts, setNameDrafts] = useState<Record<string, string>>({});

  const pendingUsers = useMemo(
    () => users.filter((u) => u.status === "pending" || u.role === "pending"),
    [users],
  );
  const activeUsers = useMemo(
    () => users.filter((u) => u.status === "active" && u.role !== "pending"),
    [users],
  );

  function roleFor(user: ManagedUser): TeamRole {
    return (
      roleDrafts[user.id] ??
      (TEAM_ROLES.includes(user.role as TeamRole)
        ? (user.role as TeamRole)
        : "sales")
    );
  }

  function effectiveOn(user: ManagedUser, botId: BotId): boolean {
    if (user.role === "dave") return true;
    const override = overrides[user.id]?.[botId];
    if (typeof override === "boolean") return override;
    if (!TEAM_ROLES.includes(user.role as TeamRole)) return false;
    return (grants[user.role as TeamRole] ?? []).includes(botId);
  }

  function overrideState(
    user: ManagedUser,
    botId: BotId,
  ): "inherit" | "on" | "off" {
    const override = overrides[user.id]?.[botId];
    if (override === true) return "on";
    if (override === false) return "off";
    return "inherit";
  }

  function approve(user: ManagedUser) {
    setMessage(null);
    const role = roleFor(user);
    startTransition(async () => {
      const res = await fetch("/api/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "approve",
          userId: user.id,
          role,
          displayName: user.displayName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || "Could not approve user");
        return;
      }
      setUsers((prev) => prev.map((u) => (u.id === user.id ? data.user : u)));
      setMessage(`Approved @${user.username} as ${ROLE_LABELS[role]}.`);
    });
  }

  function setStatus(user: ManagedUser, status: "pending" | "active") {
    setMessage(null);
    startTransition(async () => {
      const res = await fetch("/api/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "set_status", userId: user.id, status }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || "Could not update status");
        return;
      }
      setUsers((prev) => prev.map((u) => (u.id === user.id ? data.user : u)));
    });
  }

  function cycleBot(user: ManagedUser, botId: BotId) {
    if (user.role === "dave") return;
    const state = overrideState(user, botId);
    const nextEnabled =
      state === "inherit" ? true : state === "on" ? false : null;
    setMessage(null);
    startTransition(async () => {
      const res = await fetch("/api/grants", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "toggle_user",
          userId: user.id,
          botId,
          enabled: nextEnabled,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || "Could not update bot access");
        return;
      }
      setOverrides(data.userOverrides ?? {});
    });
  }

  function saveDisplayName(user: ManagedUser) {
    const displayName = (nameDrafts[user.id] ?? user.displayName).trim();
    setMessage(null);
    startTransition(async () => {
      const res = await fetch("/api/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "set_display_name",
          userId: user.id,
          displayName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || "Could not update preferred name");
        return;
      }
      setUsers((prev) =>
        prev.map((u) =>
          u.id === user.id
            ? {
                ...u,
                displayName: data.user.displayName,
                name: data.user.name ?? u.name,
              }
            : u,
        ),
      );
      setMessage(`Updated preferred name for @${user.username}.`);
    });
  }

  function clearOverrides(user: ManagedUser) {
    setMessage(null);
    startTransition(async () => {
      const res = await fetch("/api/grants", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "clear_user", userId: user.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || "Could not clear overrides");
        return;
      }
      setOverrides(data.userOverrides ?? {});
      setMessage(`Cleared per-person overrides for @${user.username}.`);
    });
  }

  return (
    <section className="rise mt-12">
      <header>
        <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
          People
        </h2>
        <p className="mt-2 max-w-xl text-sm text-[var(--ink-soft)]">
          Approve accounts, assign a role, and optionally override bots for one
          person. Inherit uses the role pack; On/Off force that bot for them.
        </p>
      </header>

      {message ? (
        <p className="mt-4 text-sm text-[var(--teal-deep)]" role="status">
          {message}
        </p>
      ) : null}

      <div className="mt-6">
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-soft)]">
          Waiting for approval ({pendingUsers.length})
        </h3>
        {pendingUsers.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--ink-soft)]">No pending accounts.</p>
        ) : (
          <ul className="mt-3 border-y border-[var(--line)]">
            {pendingUsers.map((user) => (
              <li
                key={user.id}
                className="flex flex-col gap-3 border-b border-[var(--line)] py-4 last:border-b-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="font-semibold text-[var(--ink)]">
                    {user.name}{" "}
                    <span className="font-normal text-[var(--ink-soft)]">
                      (@{user.username})
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <label className="sr-only" htmlFor={`pref-${user.id}`}>
                      Preferred first name
                    </label>
                    <input
                      id={`pref-${user.id}`}
                      className="input max-w-[10rem] py-2"
                      value={nameDrafts[user.id] ?? user.displayName}
                      disabled={pending}
                      onChange={(e) =>
                        setNameDrafts((prev) => ({
                          ...prev,
                          [user.id]: e.target.value,
                        }))
                      }
                      placeholder="Preferred first name"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    className="input max-w-[11rem] py-2"
                    value={roleFor(user)}
                    disabled={pending}
                    onChange={(e) =>
                      setRoleDrafts((prev) => ({
                        ...prev,
                        [user.id]: e.target.value as TeamRole,
                      }))
                    }
                    aria-label={`Role for ${user.username}`}
                  >
                    {TEAM_ROLES.map((role) => (
                      <option key={role} value={role}>
                        {ROLE_LABELS[role]}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={pending}
                    onClick={() =>
                      approve({
                        ...user,
                        displayName: nameDrafts[user.id] ?? user.displayName,
                      })
                    }
                  >
                    Approve
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-10">
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-soft)]">
          Active ({activeUsers.length})
        </h3>
        <ul className="mt-3 border-y border-[var(--line)]">
          {activeUsers.map((user) => {
            const open = expanded === user.id;
            return (
              <li
                key={user.id}
                className="border-b border-[var(--line)] py-4 last:border-b-0"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="font-semibold text-[var(--ink)]">
                      {user.displayName}{" "}
                      <span className="font-normal text-[var(--ink-soft)]">
                        (@{user.username})
                      </span>
                    </div>
                    <div className="mt-1 text-sm text-[var(--ink-soft)]">
                      {ROLE_LABELS[user.role]} · {user.name}
                    </div>
                    {user.role !== "dave" &&
                    /^u-[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(user.id) ? (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <input
                          className="input max-w-[10rem] py-2"
                          value={nameDrafts[user.id] ?? user.displayName}
                          disabled={pending}
                          onChange={(e) =>
                            setNameDrafts((prev) => ({
                              ...prev,
                              [user.id]: e.target.value,
                            }))
                          }
                          aria-label={`Preferred first name for ${user.username}`}
                        />
                        <button
                          type="button"
                          className="btn-ghost"
                          disabled={pending}
                          onClick={() => saveDisplayName(user)}
                        >
                          Save name
                        </button>
                      </div>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {user.role !== "dave" ? (
                      <>
                        <select
                          className="input max-w-[11rem] py-2"
                          value={roleFor(user)}
                          disabled={pending}
                          onChange={(e) =>
                            setRoleDrafts((prev) => ({
                              ...prev,
                              [user.id]: e.target.value as TeamRole,
                            }))
                          }
                          aria-label={`Change role for ${user.username}`}
                        >
                          {TEAM_ROLES.map((role) => (
                            <option key={role} value={role}>
                              {ROLE_LABELS[role]}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="btn-ghost"
                          disabled={pending}
                          onClick={() => approve(user)}
                        >
                          Update role
                        </button>
                        <button
                          type="button"
                          className="btn-ghost"
                          disabled={pending}
                          onClick={() =>
                            setExpanded(open ? null : user.id)
                          }
                        >
                          {open ? "Hide bots" : "Bots"}
                        </button>
                        <button
                          type="button"
                          className="btn-ghost"
                          disabled={pending}
                          onClick={() => setStatus(user, "pending")}
                        >
                          Suspend
                        </button>
                      </>
                    ) : (
                      <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-soft)]">
                        Owner · all company bots
                      </span>
                    )}
                  </div>
                </div>

                {open && user.role !== "dave" ? (
                  <div className="mt-4 rounded-xl border border-[var(--line)] bg-white/60 p-4">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm text-[var(--ink-soft)]">
                        Tap a bot to cycle Inherit → On → Off. Role default is
                        shown in parentheses.
                      </p>
                      <button
                        type="button"
                        className="btn-ghost"
                        disabled={pending}
                        onClick={() => clearOverrides(user)}
                      >
                        Clear overrides
                      </button>
                    </div>
                    <ul className="space-y-2">
                      {catalog.map((bot) => {
                        const state = overrideState(user, bot.id);
                        const roleDefault =
                          TEAM_ROLES.includes(user.role as TeamRole) &&
                          (grants[user.role as TeamRole] ?? []).includes(bot.id);
                        return (
                          <li
                            key={bot.id}
                            className="flex items-center justify-between gap-3 text-sm"
                          >
                            <div className="min-w-0">
                              <div className="font-medium text-[var(--ink)]">
                                {bot.name}
                              </div>
                              <div className="text-[11px] text-[var(--ink-soft)]">
                                Role default: {roleDefault ? "on" : "off"} ·
                                Effective: {effectiveOn(user, bot.id) ? "on" : "off"}
                              </div>
                            </div>
                            <button
                              type="button"
                              className={`shrink-0 rounded-md border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] ${
                                state === "on"
                                  ? "border-[var(--teal)] bg-[var(--teal-soft)] text-[var(--teal-deep)]"
                                  : state === "off"
                                    ? "border-[var(--line)] text-[var(--warn)]"
                                    : "border-[var(--line)] text-[var(--ink-soft)]"
                              }`}
                              disabled={pending}
                              onClick={() => cycleBot(user, bot.id)}
                            >
                              {state === "inherit"
                                ? "Inherit"
                                : state === "on"
                                  ? "On"
                                  : "Off"}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
