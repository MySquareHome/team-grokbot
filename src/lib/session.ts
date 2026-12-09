import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { findUserById } from "./users";
import type { SessionUser } from "./types";

export const SESSION_COOKIE = "msh_tg_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 14;

type CookiePayload = { id: string; v: 2; iat: number; exp: number };

/**
 * Session HMAC key from env. Required unless ALLOW_DEV_SESSION_FALLBACK=1
 * (local preview only — never rely on this for published hosts).
 */
export function getSessionSecret(): string | null {
  const fromEnv = process.env.SESSION_SECRET?.trim();
  if (fromEnv) return fromEnv;
  if (process.env.ALLOW_DEV_SESSION_FALLBACK === "1") {
    return "local-dev-only-session-secret";
  }
  return null;
}

function sign(payloadB64: string, secret: string): string {
  return createHmac("sha256", secret).update(payloadB64).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

/** Build a signed, time-bounded session cookie value. */
export function sessionCookieValue(user: SessionUser): string {
  const secret = getSessionSecret();
  if (!secret) {
    throw new Error("SESSION_SECRET is required to create sessions");
  }
  const now = Math.floor(Date.now() / 1000);
  const payload: CookiePayload = {
    id: user.id,
    v: 2,
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  return `${payloadB64}.${sign(payloadB64, secret)}`;
}

/**
 * Parse and verify a signed session cookie.
 * Rejects missing, unsigned, tampered, or expired values.
 */
export async function parseSessionValue(
  raw: string | undefined,
): Promise<SessionUser | null> {
  if (!raw) return null;
  const secret = getSessionSecret();
  if (!secret) return null;

  const dot = raw.indexOf(".");
  if (dot <= 0 || dot === raw.length - 1) return null;

  const payloadB64 = raw.slice(0, dot);
  const signature = raw.slice(dot + 1);
  if (!safeEqual(sign(payloadB64, secret), signature)) return null;

  try {
    const data = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8"),
    ) as CookiePayload;
    if (!data?.id || data.v !== 2) return null;
    if (
      typeof data.iat !== "number" ||
      typeof data.exp !== "number" ||
      data.exp <= data.iat
    ) {
      return null;
    }
    const now = Math.floor(Date.now() / 1000);
    if (now >= data.exp) return null;
    return findUserById(data.id);
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionUser | null> {
  const jar = await cookies();
  return parseSessionValue(jar.get(SESSION_COOKIE)?.value);
}

export const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  // Published hosts are HTTPS. Local `next start` previews are HTTP, so skip
  // Secure when ALLOW_DEV_SESSION_FALLBACK is on (otherwise browsers drop the cookie).
  secure:
    process.env.NODE_ENV === "production" &&
    process.env.ALLOW_DEV_SESSION_FALLBACK !== "1",
  maxAge: SESSION_TTL_SECONDS,
};
