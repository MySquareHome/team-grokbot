import { randomUUID } from "crypto";
import { sql } from "./db";
import { hashPassword, verifyPassword } from "./password";
import type {
  AccountStatus,
  ManagedUser,
  PublicUserHint,
  Role,
  SessionUser,
  TeamRole,
} from "./types";

/**
 * Bootstrap (seed) accounts remain for Dave + demo roles via AUTH_PASSWORD_*.
 * Registered teammates live in Postgres (PGlite locally) with their own hashes.
 * New registrations start pending until Dave approves a role.
 */

export class AuthError extends Error {
  constructor(
    message: string,
    readonly code:
      | "invalid_credentials"
      | "username_taken"
      | "weak_password"
      | "invalid_role"
      | "invalid_input"
      | "user_not_found"
      | "pending_approval" = "invalid_credentials",
  ) {
    super(message);
    this.name = "AuthError";
  }
}

type SeedUser = {
  id: string;
  username: string;
  name: string;
  displayName: string;
  role: Role;
  passwordRole: keyof typeof ENV_PASSWORD_KEYS;
};

const ENV_PASSWORD_KEYS = {
  dave: "AUTH_PASSWORD_DAVE",
  sales: "AUTH_PASSWORD_SALES",
  design: "AUTH_PASSWORD_DESIGN",
  admin: "AUTH_PASSWORD_ADMIN",
  pm: "AUTH_PASSWORD_PM",
} as const;

/** Local-preview only hashes — never used when AUTH_PASSWORD_* is bound. */
const LOCAL_FALLBACK_HASHES = {
  dave: "pbkdf2$210000$7IuQz6nk0sTGet4HQfxcYg$6z8Z6vXfSRnVVajZOuZOsfqJofdNKaeQcXqgBVkHgi8",
  sales: "pbkdf2$210000$5POeUAUblA8j5s5N_1RwNw$FO9lfK8WFcXRcKNVqMglkXXabBTQBT50FQMdVshDTLA",
  design: "pbkdf2$210000$aLJQsYCJ0VkdYQ2vRX6naA$lQ2K0QngUiCDe1NuJRs5uNaMIyV3L8Lx1ONg2p8eR2Y",
  admin: "pbkdf2$210000$hqPxj22Pk4m8OJWrNaKExw$PCPNY23stCRyJ2vIXV1ODREio-dIZ6zunc8C1oo5hso",
  pm: "pbkdf2$210000$dcKHnXzlxMeG89KTTgvrsQ$WFr9UT8GqdGsdhhq1Np00ol4n90dYV-DA5hvW2AfrsQ",
} as const;

const SEED: SeedUser[] = [
  {
    id: "u-dave",
    username: "dave",
    name: "Dave Booth",
    displayName: "Dave",
    role: "dave",
    passwordRole: "dave",
  },
  {
    id: "u-alex",
    username: "alex",
    name: "Alex Rivera",
    displayName: "Alex",
    role: "sales",
    passwordRole: "sales",
  },
  {
    id: "u-casey",
    username: "casey",
    name: "Casey Nguyen",
    displayName: "Casey",
    role: "sales",
    passwordRole: "sales",
  },
  {
    id: "u-jordan",
    username: "jordan",
    name: "Jordan Lee",
    displayName: "Jordan",
    role: "design",
    passwordRole: "design",
  },
  {
    id: "u-morgan",
    username: "morgan",
    name: "Morgan Park",
    displayName: "Morgan",
    role: "design",
    passwordRole: "design",
  },
  {
    id: "u-toni",
    username: "toni",
    name: "Toni Office",
    displayName: "Toni",
    role: "admin",
    passwordRole: "admin",
  },
  {
    id: "u-penny",
    username: "penny",
    name: "Penny Costing",
    displayName: "Penny",
    role: "admin",
    passwordRole: "admin",
  },
  {
    id: "u-sam",
    username: "sam",
    name: "Sam Carter",
    displayName: "Sam",
    role: "pm",
    passwordRole: "pm",
  },
  {
    id: "u-riley",
    username: "riley",
    name: "Riley Brooks",
    displayName: "Riley",
    role: "pm",
    passwordRole: "pm",
  },
];

const SEED_BY_ID = new Map(SEED.map((u) => [u.id, u]));
const SEED_BY_USERNAME = new Map(SEED.map((u) => [u.username, u]));

type DbUserRow = {
  id: string;
  username: string;
  name: string;
  display_name: string | null;
  role: Role;
  status: AccountStatus | null;
  password_hash: string;
  created_at?: string | Date | null;
};

let schemaReady: Promise<void> | null = null;

function normalizeDisplayName(raw: string | undefined | null, fallback: string): string {
  const trimmed = (raw ?? "").trim();
  if (trimmed) return trimmed.slice(0, 64);
  const first = fallback.trim().split(/\s+/)[0];
  return first || "there";
}

function isTeamRole(value: string): value is TeamRole {
  return (
    value === "sales" ||
    value === "design" ||
    value === "admin" ||
    value === "pm" ||
    value === "field"
  );
}

function toSession(user: {
  id: string;
  username: string;
  name: string;
  displayName?: string;
  role: Role;
  status?: AccountStatus;
}): SessionUser {
  return {
    id: user.id,
    username: user.username,
    name: user.name,
    displayName: normalizeDisplayName(user.displayName, user.name),
    role: user.role,
    status: user.status ?? "active",
  };
}

function seedToSession(seed: SeedUser): SessionUser {
  return toSession({
    id: seed.id,
    username: seed.username,
    name: seed.name,
    displayName: seed.displayName,
    role: seed.role,
    status: "active",
  });
}

function rowToSession(row: DbUserRow): SessionUser {
  const status = row.status === "active" ? "active" : row.status === "pending" ? "pending" : "active";
  // Legacy rows without status/role pending treatment
  const role = row.role;
  const effectiveStatus =
    role === "pending" ? "pending" : status === "pending" ? "pending" : "active";
  return toSession({
    id: row.id,
    username: row.username,
    name: row.name,
    displayName: normalizeDisplayName(row.display_name, row.name),
    role,
    status: effectiveStatus,
  });
}

function rowToManaged(row: DbUserRow): ManagedUser {
  const created =
    row.created_at == null
      ? null
      : typeof row.created_at === "string"
        ? row.created_at
        : row.created_at.toISOString();
  return { ...rowToSession(row), createdAt: created };
}

function seedPasswordHash(role: keyof typeof ENV_PASSWORD_KEYS): string | null {
  const fromEnv = process.env[ENV_PASSWORD_KEYS[role]]?.trim();
  if (fromEnv) return hashPassword(fromEnv);
  if (process.env.ALLOW_DEV_SESSION_FALLBACK === "1") {
    return LOCAL_FALLBACK_HASHES[role];
  }
  return null;
}

async function ensureUserColumns(): Promise<void> {
  if (schemaReady) return schemaReady;
  schemaReady = (async () => {
    // Production Postgres does not auto-run migrations; keep columns current.
    await sql(`
      alter table app_users drop constraint if exists app_users_role_check
    `).catch(() => undefined);
    await sql(`
      alter table app_users
        add constraint app_users_role_check
        check (role in ('sales', 'design', 'admin', 'pm', 'field', 'dave', 'pending'))
    `).catch(() => undefined);
    await sql(`
      alter table app_users
        add column if not exists status text not null default 'active'
    `).catch(() => undefined);
    await sql(`
      alter table app_users
        add column if not exists display_name text
    `).catch(() => undefined);
    await sql(`
      update app_users
      set display_name = split_part(name, ' ', 1)
      where display_name is null or display_name = ''
    `).catch(() => undefined);
    await sql(`
      alter table app_users drop constraint if exists app_users_status_check
    `).catch(() => undefined);
    await sql(`
      alter table app_users
        add constraint app_users_status_check
        check (status in ('pending', 'active'))
    `).catch(() => undefined);
  })().catch((error) => {
    schemaReady = null;
    throw error;
  });
  return schemaReady;
}

export async function findUserById(id: string): Promise<SessionUser | null> {
  const seed = SEED_BY_ID.get(id);
  if (seed) return seedToSession(seed);

  await ensureUserColumns();
  const rows = await sql<DbUserRow>(
    `select id, username, name, display_name, role, status, password_hash, created_at
     from app_users where id = $1 limit 1`,
    [id],
  );
  const row = rows[0];
  return row ? rowToSession(row) : null;
}

export async function findUserByUsername(
  username: string,
): Promise<SessionUser | null> {
  const key = username.trim().toLowerCase();
  const seed = SEED_BY_USERNAME.get(key);
  if (seed) return seedToSession(seed);

  await ensureUserColumns();
  const rows = await sql<DbUserRow>(
    `select id, username, name, display_name, role, status, password_hash, created_at
     from app_users where username = $1 limit 1`,
    [key],
  );
  const row = rows[0];
  return row ? rowToSession(row) : null;
}

export async function usernameTaken(username: string): Promise<boolean> {
  const key = username.trim().toLowerCase();
  if (SEED_BY_USERNAME.has(key)) return true;
  await ensureUserColumns();
  const rows = await sql<{ id: string }>(
    "select id from app_users where username = $1 limit 1",
    [key],
  );
  return rows.length > 0;
}

/** Verify username + password against registered DB users, then seed bootstraps. */
export async function authenticate(
  username: string,
  password: string,
): Promise<SessionUser> {
  const key = username.trim().toLowerCase();
  if (!key || !password) {
    throw new AuthError("Username and password are required.", "invalid_input");
  }

  await ensureUserColumns();
  const rows = await sql<DbUserRow>(
    `select id, username, name, display_name, role, status, password_hash, created_at
     from app_users where username = $1 limit 1`,
    [key],
  );
  const registered = rows[0];
  if (registered) {
    if (!verifyPassword(password, registered.password_hash)) {
      throw new AuthError("Invalid username or password.", "invalid_credentials");
    }
    return rowToSession(registered);
  }

  const seed = SEED_BY_USERNAME.get(key);
  if (!seed) {
    verifyPassword(password, hashPassword("timing-pad"));
    throw new AuthError("Invalid username or password.", "invalid_credentials");
  }

  const hash = seedPasswordHash(seed.passwordRole);
  if (!hash || !verifyPassword(password, hash)) {
    throw new AuthError("Invalid username or password.", "invalid_credentials");
  }
  return seedToSession(seed);
}

export async function registerUser(input: {
  username: string;
  name: string;
  displayName?: string;
  password: string;
}): Promise<SessionUser> {
  const username = input.username.trim().toLowerCase();
  const name = input.name.trim();
  const displayName = normalizeDisplayName(input.displayName, name || username);

  if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
    throw new AuthError(
      "Username must be 3–32 characters: letters, numbers, . _ -",
      "invalid_input",
    );
  }
  if (name.length < 2 || name.length > 80) {
    throw new AuthError("Please enter your name (2–80 characters).", "invalid_input");
  }
  if (input.password.length < 10) {
    throw new AuthError("Password must be at least 10 characters.", "weak_password");
  }
  if (await usernameTaken(username)) {
    throw new AuthError("That username is already taken.", "username_taken");
  }

  await ensureUserColumns();
  const id = `u-${randomUUID()}`;
  const passwordHash = hashPassword(input.password);
  try {
    await sql(
      `insert into app_users (id, username, name, display_name, role, status, password_hash)
       values ($1, $2, $3, $4, $5, $6, $7)`,
      [id, username, name, displayName, "pending", "pending", passwordHash],
    );
  } catch {
    throw new AuthError(
      "Could not create account. Try another username.",
      "username_taken",
    );
  }

  return toSession({
    id,
    username,
    name,
    displayName,
    role: "pending",
    status: "pending",
  });
}

export async function listManagedUsers(): Promise<ManagedUser[]> {
  await ensureUserColumns();
  const rows = await sql<DbUserRow>(
    `select id, username, name, display_name, role, status, password_hash, created_at
     from app_users
     order by
       case when status = 'pending' or role = 'pending' then 0 else 1 end,
       created_at desc nulls last,
       username asc`,
  );

  const dbUsers = rows.map(rowToManaged);
  const seedUsers: ManagedUser[] = SEED.map((seed) => ({
    ...seedToSession(seed),
    createdAt: null,
  }));

  // Seeds first for owner visibility, then DB accounts (skip username collisions).
  const seen = new Set(seedUsers.map((u) => u.username));
  return [...seedUsers, ...dbUsers.filter((u) => !seen.has(u.username))];
}

export async function approveUser(input: {
  userId: string;
  role: TeamRole;
  displayName?: string;
}): Promise<ManagedUser> {
  if (!isTeamRole(input.role)) {
    throw new AuthError(
      "Pick sales, design, admin, project manager, or field.",
      "invalid_role",
    );
  }
  if (SEED_BY_ID.has(input.userId)) {
    throw new AuthError("Bootstrap accounts already have a fixed role.", "invalid_role");
  }

  await ensureUserColumns();
  const rows = await sql<DbUserRow>(
    `select id, username, name, display_name, role, status, password_hash, created_at
     from app_users where id = $1 limit 1`,
    [input.userId],
  );
  const row = rows[0];
  if (!row) throw new AuthError("User not found.", "user_not_found");
  if (row.role === "dave") {
    throw new AuthError("Cannot change the owner account this way.", "invalid_role");
  }

  const displayName = normalizeDisplayName(
    input.displayName,
    row.display_name || row.name,
  );

  await sql(
    `update app_users
     set role = $1, status = 'active', display_name = $2
     where id = $3`,
    [input.role, displayName, row.id],
  );

  const updated = await sql<DbUserRow>(
    `select id, username, name, display_name, role, status, password_hash, created_at
     from app_users where id = $1 limit 1`,
    [row.id],
  );
  if (!updated[0]) throw new AuthError("User not found.", "user_not_found");
  return rowToManaged(updated[0]);
}

export async function updateDisplayName(input: {
  userId: string;
  displayName: string;
}): Promise<SessionUser> {
  if (SEED_BY_ID.has(input.userId)) {
    throw new AuthError(
      "Bootstrap accounts keep a fixed preferred name.",
      "invalid_input",
    );
  }

  const trimmed = input.displayName.trim();
  if (trimmed.length < 1 || trimmed.length > 64) {
    throw new AuthError(
      "Preferred first name must be 1–64 characters.",
      "invalid_input",
    );
  }

  await ensureUserColumns();
  const rows = await sql<DbUserRow>(
    `select id, username, name, display_name, role, status, password_hash, created_at
     from app_users where id = $1 limit 1`,
    [input.userId],
  );
  const row = rows[0];
  if (!row) throw new AuthError("User not found.", "user_not_found");

  const displayName = normalizeDisplayName(trimmed, row.name);
  await sql(`update app_users set display_name = $1 where id = $2`, [
    displayName,
    row.id,
  ]);

  const updated = await sql<DbUserRow>(
    `select id, username, name, display_name, role, status, password_hash, created_at
     from app_users where id = $1 limit 1`,
    [row.id],
  );
  if (!updated[0]) throw new AuthError("User not found.", "user_not_found");
  return rowToSession(updated[0]);
}

export async function setUserStatus(
  userId: string,
  status: AccountStatus,
): Promise<ManagedUser> {
  if (SEED_BY_ID.has(userId)) {
    throw new AuthError("Cannot suspend bootstrap accounts.", "invalid_role");
  }

  await ensureUserColumns();
  const rows = await sql<DbUserRow>(
    `select id, username, name, display_name, role, status, password_hash, created_at
     from app_users where id = $1 limit 1`,
    [userId],
  );
  const row = rows[0];
  if (!row) throw new AuthError("User not found.", "user_not_found");
  if (row.role === "dave") {
    throw new AuthError("Cannot suspend the owner account.", "invalid_role");
  }

  const nextRole =
    status === "pending"
      ? "pending"
      : row.role === "pending"
        ? "sales"
        : row.role;

  await sql(
    `update app_users set status = $1, role = $2 where id = $3`,
    [status, nextRole, userId],
  );

  const updated = await sql<DbUserRow>(
    `select id, username, name, display_name, role, status, password_hash, created_at
     from app_users where id = $1 limit 1`,
    [userId],
  );
  if (!updated[0]) throw new AuthError("User not found.", "user_not_found");
  return rowToManaged(updated[0]);
}

/** Public bootstrap hints are disabled on the sign-in page. */
export function listPublicUserHints(): PublicUserHint[] {
  return [];
}

export async function listPublicUsers(): Promise<PublicUserHint[]> {
  return [];
}

export function userCanAccessApp(user: SessionUser): boolean {
  return user.status === "active" && user.role !== "pending";
}

/** @deprecated kept only so accidental imports fail closed empty */
export const DEMO_ACCOUNT_SHEET: { role: Role; usernames: string[] }[] = [];
