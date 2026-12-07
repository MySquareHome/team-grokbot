import { pbkdf2Sync, timingSafeEqual, randomBytes } from "crypto";
import type { PublicUserHint, Role, SessionUser } from "./types";

/**
 * Seeded demo accounts (server-only).
 * Passwords are never stored in plaintext. Baked-in values are PBKDF2 hashes.
 * Optional env overrides (bound secrets) replace a role's password at runtime:
 *   AUTH_PASSWORD_DAVE, AUTH_PASSWORD_SALES, AUTH_PASSWORD_DESIGN,
 *   AUTH_PASSWORD_ADMIN, AUTH_PASSWORD_PM
 */

type SeedUser = {
  id: string;
  username: string;
  name: string;
  role: Role;
  /** Role key used for env password overrides + default hash lookup */
  passwordRole: keyof typeof DEFAULT_PASSWORD_HASHES;
};

/** Salted PBKDF2 hashes only — no plaintext demo passwords in this file. */
const DEFAULT_PASSWORD_HASHES = {
  dave: "pbkdf2$210000$7IuQz6nk0sTGet4HQfxcYg$6z8Z6vXfSRnVVajZOuZOsfqJofdNKaeQcXqgBVkHgi8",
  sales: "pbkdf2$210000$5POeUAUblA8j5s5N_1RwNw$FO9lfK8WFcXRcKNVqMglkXXabBTQBT50FQMdVshDTLA",
  design: "pbkdf2$210000$aLJQsYCJ0VkdYQ2vRX6naA$lQ2K0QngUiCDe1NuJRs5uNaMIyV3L8Lx1ONg2p8eR2Y",
  admin: "pbkdf2$210000$hqPxj22Pk4m8OJWrNaKExw$PCPNY23stCRyJ2vIXV1ODREio-dIZ6zunc8C1oo5hso",
  pm: "pbkdf2$210000$dcKHnXzlxMeG89KTTgvrsQ$WFr9UT8GqdGsdhhq1Np00ol4n90dYV-DA5hvW2AfrsQ",
} as const;

const ENV_PASSWORD_KEYS: Record<keyof typeof DEFAULT_PASSWORD_HASHES, string> = {
  dave: "AUTH_PASSWORD_DAVE",
  sales: "AUTH_PASSWORD_SALES",
  design: "AUTH_PASSWORD_DESIGN",
  admin: "AUTH_PASSWORD_ADMIN",
  pm: "AUTH_PASSWORD_PM",
};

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

const PBKDF2_ITERATIONS = 210000;
const PBKDF2_KEYLEN = 32;

function hashPassword(plain: string, salt = randomBytes(16).toString("base64url")): string {
  const hash = pbkdf2Sync(
    plain,
    salt,
    PBKDF2_ITERATIONS,
    PBKDF2_KEYLEN,
    "sha512",
  ).toString("base64url");
  return `pbkdf2$${PBKDF2_ITERATIONS}$${salt}$${hash}`;
}

function verifyPassword(plain: string, stored: string): boolean {
  const parts = stored.split("$");
  if (parts.length !== 4 || parts[0] !== "pbkdf2") return false;
  const iterations = Number(parts[1]);
  const salt = parts[2];
  const expected = parts[3];
  if (!Number.isFinite(iterations) || !salt || !expected) return false;

  const attempt = pbkdf2Sync(
    plain,
    salt,
    iterations,
    PBKDF2_KEYLEN,
    "sha512",
  ).toString("base64url");

  const a = Buffer.from(attempt);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

type StoredUser = SeedUser & { passwordHash: string };

function resolvePasswordHash(
  role: keyof typeof DEFAULT_PASSWORD_HASHES,
): string {
  const envName = ENV_PASSWORD_KEYS[role];
  const fromEnv = process.env[envName]?.trim();
  if (fromEnv) return hashPassword(fromEnv);
  return DEFAULT_PASSWORD_HASHES[role];
}

const USERS: StoredUser[] = SEED.map((user) => ({
  ...user,
  passwordHash: resolvePasswordHash(user.passwordRole),
}));

function toSession(user: StoredUser): SessionUser {
  return {
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
  };
}

export function findUserById(id: string): SessionUser | null {
  const user = USERS.find((u) => u.id === id);
  return user ? toSession(user) : null;
}

export function findUserByUsername(username: string): SessionUser | null {
  const key = username.trim().toLowerCase();
  const user = USERS.find((u) => u.username === key);
  return user ? toSession(user) : null;
}

/** Verify username + password. Ready to swap for IdP later. */
export function authenticate(
  username: string,
  password: string,
): SessionUser | null {
  const key = username.trim().toLowerCase();
  const user = USERS.find((u) => u.username === key);
  if (!user) {
    // Constant-time-ish work to avoid username oracle timing.
    verifyPassword(password, DEFAULT_PASSWORD_HASHES.dave);
    return null;
  }
  if (!verifyPassword(password, user.passwordHash)) return null;
  return toSession(user);
}

/** Safe hints for the login page (no passwords). */
export function listPublicUserHints(): PublicUserHint[] {
  return USERS.map(({ username, name, role }) => ({ username, name, role }));
}

/** Demo account directory for the login UI — usernames only, never passwords. */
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
