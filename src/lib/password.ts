import { pbkdf2Sync, randomBytes, timingSafeEqual } from "crypto";

const PBKDF2_ITERATIONS = 210000;
const PBKDF2_KEYLEN = 32;

export function hashPassword(
  plain: string,
  salt = randomBytes(16).toString("base64url"),
): string {
  const hash = pbkdf2Sync(
    plain,
    salt,
    PBKDF2_ITERATIONS,
    PBKDF2_KEYLEN,
    "sha512",
  ).toString("base64url");
  return `pbkdf2$${PBKDF2_ITERATIONS}$${salt}$${hash}`;
}

export function verifyPassword(plain: string, stored: string): boolean {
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

export function isPbkdf2Hash(stored: string): boolean {
  return stored.startsWith("pbkdf2$");
}

export function isBcryptHash(stored: string): boolean {
  return (
    stored.startsWith("$2a$") ||
    stored.startsWith("$2b$") ||
    stored.startsWith("$2y$")
  );
}

export function isStrongEnoughPassword(plain: string): string | null {
  if (plain.length < 10) return "Password must be at least 10 characters.";
  if (plain.length > 200) return "Password is too long.";
  return null;
}
