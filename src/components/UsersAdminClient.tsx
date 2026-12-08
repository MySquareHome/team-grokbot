"use client";

import { useMemo, useState, useTransition } from "react";
import { ROLE_LABELS, TEAM_ROLES } from "@/lib/bots";
import type { ManagedUser, TeamRole } from "@/lib/types";

export function UsersAdminClient({ initialUsers }: { initialUsers: ManagedUser[] }) {
  const [users, setUsers] = useState(initialUsers);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [roleDrafts, setRoleDrafts] = useState<Record<string, TeamRole>>({});

  const pendingUsers = useMemo(
    () => users.filter((u) => u.status === "pending" || u.role === "pending"),
    [users],
  );
  const activeUsers = useMemo(
    () => users.filter((u) => u.status === "active" && u.role !== "pending"),
    [users],
  );

  function roleFor(user: ManagedUser): TeamRole {
    return roleDrafts[user.id] ?? (TEAM_ROLES.includes(user.role as TeamRole) ? (user.role as TeamRole) : "sales");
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

  return (
    <section className="rise mt-12">
      <header>
        <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
          People
        </h2>
        <p className="mt-2 max-w-xl text-sm text-[var(--ink-soft)]">
          Approve new accounts and assign a role. Pending users cannot open any
          bots until you approve them.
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
                  <div className="mt-1 text-sm text-[var(--ink-soft)]">
                    Prefers: {user.displayName}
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
                    onClick={() => approve(user)}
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
          {activeUsers.map((user) => (
            <li
              key={user.id}
              className="flex flex-col gap-3 border-b border-[var(--line)] py-4 last:border-b-0 sm:flex-row sm:items-center sm:justify-between"
            >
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
                      onClick={() => setStatus(user, "pending")}
                    >
                      Suspend
                    </button>
                  </>
                ) : (
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-soft)]">
                    Owner
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
