import { createHash, timingSafeEqual } from "crypto";
import type { PublicUserHint, Role, SessionUser } from "./types";

/**
 * Seeded demo accounts (server-only).
 * Passwords are hashed at module load; plaintext lives only in DEMO_PASSWORD
 * constants below for Dave's try-it sheet — swap this module for OAuth / IdP later.
 */
const DEMO_PASSWORD = {
  dave: "booth-owner",
  sales: "sales-demo",
  design: "design-demo",
  admin: "admin-demo",
  pm: "pm-demo",
} as const;

type SeedUser = {
  id: string;
  username: string;
  name: string;
  role: Role;
  passwordPlain: string;
};

const SEED: SeedUser[] = [
  {
    id: "u-dave",
    username: "dave",
    name: "Dave Booth",
    role: "dave",
    passwordPlain: DEMO_PASSWORD.dave,
  },
  {
    id: "u-alex",
    username: "alex",
    name: "Alex Rivera",
    role: "sales",
    passwordPlain: DEMO_PASSWORD.sales,
  },
  {
    id: "u-casey",
    username: "casey",
    name: "Casey Nguyen",
    role: "sales",
    passwordPlain: DEMO_PASSWORD.sales,
  },
  {
    id: "u-jordan",
    username: "jordan",
    name: "Jordan Lee",
    role: "design",
    passwordPlain: DEMO_PASSWORD.design,
  },
  {
    id: "u-morgan",
    username: "morgan",
    name: "Morgan Park",
    role: "design",
    passwordPlain: DEMO_PASSWORD.design,
  },
  {
    id: "u-toni",
    username: "toni",
    name: "Toni Office",
    role: "admin",
    passwordPlain: DEMO_PASSWORD.admin,
  },
  {
    id: "u-penny",
    username: "penny",
    name: "Penny Costing",
    role: "admin",
    passwordPlain: DEMO_PASSWORD.admin,
  },
  {
    id: "u-sam",
    username: "sam",
    name: "Sam Carter",
    role: "pm",
    passwordPlain: DEMO_PASSWORD.pm,
  },
  {
    id: "u-riley",
    username: "riley",
    name: "Riley Brooks",
    role: "pm",
    passwordPlain: DEMO_PASSWORD.pm,
  },
];

const PEPPER = "msh-team-assist-demo-v1";

function hashPassword(plain: string): string {
  return createHash("sha256").update(`${PEPPER}:${plain}`).digest("hex");
}

type StoredUser = Omit<SeedUser, "passwordPlain"> & { passwordHash: string };

const USERS: StoredUser[] = SEED.map(({ passwordPlain, ...rest }) => ({
  ...rest,
  passwordHash: hashPassword(passwordPlain),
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

/** Verify username + password. Ready to swap for IdP / bcrypt later. */
export function authenticate(
  username: string,
  password: string,
): SessionUser | null {
  const key = username.trim().toLowerCase();
  const user = USERS.find((u) => u.username === key);
  if (!user) return null;

  const attempt = Buffer.from(hashPassword(password), "hex");
  const expected = Buffer.from(user.passwordHash, "hex");
  if (attempt.length !== expected.length) return null;
  if (!timingSafeEqual(attempt, expected)) return null;
  return toSession(user);
}

/** Safe hints for the login page (no passwords). */
export function listPublicUserHints(): PublicUserHint[] {
  return USERS.map(({ username, name, role }) => ({ username, name, role }));
}

/** Dave try-it sheet — passwords by role (also documented in internal notes). */
export const DEMO_LOGIN_SHEET: {
  role: Role;
  password: string;
  usernames: string[];
}[] = [
  { role: "dave", password: DEMO_PASSWORD.dave, usernames: ["dave"] },
  { role: "sales", password: DEMO_PASSWORD.sales, usernames: ["alex", "casey"] },
  {
    role: "design",
    password: DEMO_PASSWORD.design,
    usernames: ["jordan", "morgan"],
  },
  {
    role: "admin",
    password: DEMO_PASSWORD.admin,
    usernames: ["toni", "penny"],
  },
  { role: "pm", password: DEMO_PASSWORD.pm, usernames: ["sam", "riley"] },
];
