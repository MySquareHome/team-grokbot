import { cookies } from "next/headers";
import { findUserById } from "./users";
import type { SessionUser } from "./types";

export const SESSION_COOKIE = "msh_tg_session";

type CookiePayload = { id: string };

export function parseSessionValue(raw: string | undefined): SessionUser | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as CookiePayload;
    if (!data?.id) return null;
    return findUserById(data.id);
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionUser | null> {
  const jar = await cookies();
  return parseSessionValue(jar.get(SESSION_COOKIE)?.value);
}

export function sessionCookieValue(user: SessionUser): string {
  return JSON.stringify({ id: user.id } satisfies CookiePayload);
}

export const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  secure: process.env.NODE_ENV === "production",
  maxAge: 60 * 60 * 24 * 14,
};
