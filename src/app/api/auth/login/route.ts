import { NextResponse } from "next/server";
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

  if (!getSessionSecret()) {
    return NextResponse.json(
      { error: "Server session secret is not configured" },
      { status: 503 },
    );
  }

  const user = authenticate(username, password);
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
