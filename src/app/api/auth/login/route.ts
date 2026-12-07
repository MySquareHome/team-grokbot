import { NextResponse } from "next/server";
import { takeToken } from "@/lib/rate-limit";
import {
  COOKIE_OPTIONS,
  getSessionSecret,
  SESSION_COOKIE,
  sessionCookieValue,
} from "@/lib/session";
import { authenticate } from "@/lib/users";

export async function POST(req: Request) {
  let body: { username?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const username = body.username?.trim() ?? "";
  const password = body.password ?? "";
  if (!username || !password) {
    return NextResponse.json(
      { error: "Username and password required" },
      { status: 400 },
    );
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!takeToken(`login:${ip}`, 20, 60_000) || !takeToken(`login-user:${username.toLowerCase()}`, 8, 60_000)) {
    return NextResponse.json(
      { error: "Too many sign-in attempts. Try again in a minute." },
      { status: 429 },
    );
  }

  if (!getSessionSecret()) {
    return NextResponse.json(
      { error: "Server session secret is not configured" },
      { status: 503 },
    );
  }

  const user = await authenticate(username, password);
  if (!user) {
    return NextResponse.json(
      { error: "Invalid username or password" },
      { status: 401 },
    );
  }

  const res = NextResponse.json({ user });
  res.cookies.set(SESSION_COOKIE, sessionCookieValue(user), COOKIE_OPTIONS);
  return res;
}
