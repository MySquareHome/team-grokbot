import { DEFAULT_GRANTS, getBot, BOT_CATALOG } from "./bots";
import type { Bot, BotId, Role } from "./types";

/**
 * In-memory grant store for MVP.
 * Survives within a warm process; resets on cold start to DEFAULT_GRANTS.
 * Structure ready to swap for Postgres / owner KV later.
 */
let grants: Record<Exclude<Role, "dave">, BotId[]> = structuredClone(DEFAULT_GRANTS);

export function getGrantsSnapshot(): Record<Exclude<Role, "dave">, BotId[]> {
  return structuredClone(grants);
}

export function resetGrants(): void {
  grants = structuredClone(DEFAULT_GRANTS);
}

export function setRoleGrants(role: Exclude<Role, "dave">, botIds: BotId[]): void {
  const valid = botIds.filter((id) => Boolean(getBot(id)));
  grants[role] = [...new Set(valid)];
}

export function toggleGrant(role: Exclude<Role, "dave">, botId: BotId, enabled: boolean): void {
  if (!getBot(botId)) return;
  const set = new Set(grants[role]);
  if (enabled) set.add(botId);
  else set.delete(botId);
  grants[role] = [...set];
}

/** Bots a role may see. Dave sees the full catalog; others only grants. */
export function botsForRole(role: Role): Bot[] {
  if (role === "dave") return [...BOT_CATALOG];
  const ids = new Set(grants[role] ?? []);
  return BOT_CATALOG.filter((b) => ids.has(b.id));
}

export function roleMayUseBot(role: Role, botId: BotId): boolean {
  if (role === "dave") return Boolean(getBot(botId));
  return (grants[role] ?? []).includes(botId);
}
