import { randomUUID } from "crypto";
import { sql } from "./db";
import { hashPassword, verifyPassword } from "./password";
import type { PublicUserHint, Role, SessionUser } from "./types";

/**
 * Bootstrap (seed) accounts remain for Dave + demo roles via AUTH_PASSWORD_*.
 * Registered teammates live in Postgres (PGlite locally) with their own hashes.
 */

type SeedUser = {
  id: string;
  username: string;
  name: string;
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
    role: "dave",
    passwordRole: "dave",
  },
  {
    id: "u-alex",
    username: "alex",
    name: "Alex Rivera",
    role: "sales",
    passwordRole: "sales",
  },
  {
    id: "u-casey",
    username: "casey",
    name: "Casey Nguyen",
    role: "sales",
    passwordRole: "sales",
  },
  {
    id: "u-jordan",
    username: "jordan",
    name: "Jordan Lee",
    role: "design",
    passwordRole: "design",
  },
  {
    id: "u-morgan",
    username: "morgan",
    name: "Morgan Park",
    role: "design",
    passwordRole: "design",
  },
  {
    id: "u-toni",
    username: "toni",
    name: "Toni Office",
    role: "admin",
    passwordRole: "admin",
  },
  {
    id: "u-penny",
    username: "penny",
    name: "Penny Costing",
    role: "admin",
    passwordRole: "admin",
  },
  {
    id: "u-sam",
    username: "sam",
    name: "Sam Carter",
    role: "pm",
    passwordRole: "pm",
  },
  {
    id: "u-riley",
    username: "riley",
    name: "Riley Brooks",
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
  role: Role;
  password_hash: string;
};

function toSession(user: {
  id: string;
  username: string;
  name: string;
  role: Role;
}): SessionUser {
  return {
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
  };
}

function seedPasswordHash(role: keyof typeof ENV_PASSWORD_KEYS): string | null {
  const fromEnv = process.env[ENV_PASSWORD_KEYS[role]]?.trim();
  if (fromEnv) return hashPassword(fromEnv);
  // Published hosts should bind AUTH_PASSWORD_*. Local preview may use fallbacks.
  if (process.env.ALLOW_DEV_SESSION_FALLBACK === "1") {
    return LOCAL_FALLBACK_HASHES[role];
  }
  return null;
}

export async function findUserById(id: string): Promise<SessionUser | null> {
  const seed = SEED_BY_ID.get(id);
  if (seed) return toSession(seed);

  const rows = await sql<DbUserRow>(
    "select id, username, name, role, password_hash from app_users where id = $1 limit 1",
    [id],
  );
  const row = rows[0];
  return row ? toSession(row) : null;
}

export async function findUserByUsername(
  username: string,
): Promise<SessionUser | null> {
  const key = username.trim().toLowerCase();
  const seed = SEED_BY_USERNAME.get(key);
  if (seed) return toSession(seed);

  const rows = await sql<DbUserRow>(
    "select id, username, name, role, password_hash from app_users where username = $1 limit 1",
    [key],
  );
  const row = rows[0];
  return row ? toSession(row) : null;
}

export async function usernameTaken(username: string): Promise<boolean> {
  const key = username.trim().toLowerCase();
  if (SEED_BY_USERNAME.has(key)) return true;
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
): Promise<SessionUser | null> {
  const key = username.trim().toLowerCase();

  const rows = await sql<DbUserRow>(
    "select id, username, name, role, password_hash from app_users where username = $1 limit 1",
    [key],
  );
  const registered = rows[0];
  if (registered) {
    if (!verifyPassword(password, registered.password_hash)) return null;
    return toSession(registered);
  }

  const seed = SEED_BY_USERNAME.get(key);
  if (!seed) {
    verifyPassword(password, hashPassword("timing-pad"));
    return null;
  }

  const hash = seedPasswordHash(seed.passwordRole);
  if (!hash) {
    // Seed accounts require bound AUTH_PASSWORD_* in production-style deploys.
    return null;
  }
  if (!verifyPassword(password, hash)) return null;
  return toSession(seed);
}

export type RegisterInput = {
  username: string;
  name: string;
  password: string;
  role: Exclude<Role, "dave">;
};

export async function registerUser(
  input: RegisterInput,
): Promise<{ ok: true; user: SessionUser } | { ok: false; error: string }> {
  const username = input.username.trim().toLowerCase();
  const name = input.name.trim();
  if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
    return {
      ok: false,
      error: "Username must be 3–32 characters: letters, numbers, . _ -",
    };
  }
  if (name.length < 2 || name.length > 80) {
    return { ok: false, error: "Please enter your name (2–80 characters)." };
  }
  if (!["sales", "design", "admin", "pm"].includes(input.role)) {
    return { ok: false, error: "Pick a valid team role." };
  }
  if (await usernameTaken(username)) {
    return { ok: false, error: "That username is already taken." };
  }

  const id = `u-${randomUUID()}`;
  const passwordHash = hashPassword(input.password);
  try {
    await sql(
      `insert into app_users (id, username, name, role, password_hash)
       values ($1, $2, $3, $4, $5)`,
      [id, username, name, input.role, passwordHash],
    );
  } catch {
    return { ok: false, error: "Could not create account. Try another username." };
  }

  return {
    ok: true,
    user: { id, username, name, role: input.role },
  };
}

export function listPublicUserHints(): PublicUserHint[] {
  return SEED.map(({ username, name, role }) => ({ username, name, role }));
}

/** Bootstrap account directory for the login UI — usernames only. */
export const DEMO_ACCOUNT_SHEET: {
  role: Role;
  usernames: string[];
}[] = [
  { role: "dave", usernames: ["dave"] },
  { role: "sales", usernames: ["alex", "casey"] },
  { role: "design", usernames: ["jordan", "morgan"] },
  { role: "admin", usernames: ["toni", "penny"] },
  { role: "pm", usernames: ["sam", "riley"] },
];
