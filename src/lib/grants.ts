import { DEFAULT_GRANTS, getBot, BOT_CATALOG } from "./bots";
import type { Bot, BotId, Role, SessionUser, TeamRole } from "./types";

/**
 * In-memory grant store for MVP.
 * Role packs + optional per-user bot overrides (true force on, false force off).
 */
let grants: Record<TeamRole, BotId[]> = structuredClone(DEFAULT_GRANTS);
let userOverrides: Record<string, Partial<Record<BotId, boolean>>> = {};

export function getGrantsSnapshot(): Record<TeamRole, BotId[]> {
  return structuredClone(grants);
}

export function getUserOverridesSnapshot(): Record<
  string,
  Partial<Record<BotId, boolean>>
> {
  return structuredClone(userOverrides);
}

export function resetGrants(): void {
  grants = structuredClone(DEFAULT_GRANTS);
  userOverrides = {};
}

export function setRoleGrants(role: TeamRole, botIds: BotId[]): void {
  const valid = botIds.filter((id) => Boolean(getBot(id)));
  grants[role] = [...new Set(valid)];
}

export function toggleGrant(
  role: TeamRole,
  botId: BotId,
  enabled: boolean,
): void {
  if (!getBot(botId)) return;
  const set = new Set(grants[role]);
  if (enabled) set.add(botId);
  else set.delete(botId);
  grants[role] = [...set];
}

export function setUserBotOverride(
  userId: string,
  botId: BotId,
  enabled: boolean | null,
): void {
  if (!getBot(botId)) return;
  const current = { ...(userOverrides[userId] ?? {}) };
  if (enabled === null) {
    delete current[botId];
  } else {
    current[botId] = enabled;
  }
  if (Object.keys(current).length === 0) {
    delete userOverrides[userId];
  } else {
    userOverrides[userId] = current;
  }
}

export function clearUserOverrides(userId: string): void {
  delete userOverrides[userId];
}

export function roleMayUseBot(role: Role, botId: BotId): boolean {
  if (role === "dave") return Boolean(getBot(botId));
  if (role === "pending") return false;
  return (grants[role] ?? []).includes(botId);
}

/** Effective access for a signed-in user (role pack + per-person overrides). */
export function userMayUseBot(user: SessionUser, botId: BotId): boolean {
  if (!getBot(botId)) return false;
  if (user.role === "dave") return true;
  if (user.role === "pending" || user.status !== "active") return false;

  const override = userOverrides[user.id]?.[botId];
  if (typeof override === "boolean") return override;
  return roleMayUseBot(user.role, botId);
}

export function botsForRole(role: Role): Bot[] {
  if (role === "dave") return [...BOT_CATALOG];
  if (role === "pending") return [];
  const ids = new Set(grants[role] ?? []);
  return BOT_CATALOG.filter((b) => ids.has(b.id));
}

export function botsForUser(user: SessionUser): Bot[] {
  if (user.role === "dave") return [...BOT_CATALOG];
  if (user.role === "pending" || user.status !== "active") return [];
  return BOT_CATALOG.filter((b) => userMayUseBot(user, b.id));
}
