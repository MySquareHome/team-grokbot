import { NextResponse } from "next/server";
import { isStrongEnoughPassword } from "@/lib/password";
import { takeToken } from "@/lib/rate-limit";
import {
  COOKIE_OPTIONS,
  getSessionSecret,
  SESSION_COOKIE,
  sessionCookieValue,
} from "@/lib/session";
import { AuthError, registerUser } from "@/lib/users";

export async function POST(req: Request) {
  let body: {
    username?: string;
    name?: string;
    displayName?: string;
    password?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const username = body.username?.trim() ?? "";
  const name = body.name?.trim() ?? "";
  const displayName = body.displayName?.trim() ?? "";
  const password = body.password ?? "";

  if (!username || !name || !password) {
    return NextResponse.json(
      { error: "Username, name, and password are required" },
      { status: 400 },
    );
  }

  const strength = isStrongEnoughPassword(password);
  if (strength) {
    return NextResponse.json({ error: strength }, { status: 400 });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!takeToken(`register:${ip}`, 8, 60_000)) {
    return NextResponse.json(
      { error: "Too many registrations from this network. Try again shortly." },
      { status: 429 },
    );
  }

  if (!getSessionSecret()) {
    return NextResponse.json(
      { error: "Server session secret is not configured" },
      { status: 503 },
    );
  }

  try {
    // Ignore any client-supplied role — accounts stay pending until Dave approves.
    const user = await registerUser({ username, name, displayName, password });
    const res = NextResponse.json({ user }, { status: 201 });
    res.cookies.set(SESSION_COOKIE, sessionCookieValue(user), COOKIE_OPTIONS);
    return res;
  } catch (err) {
    if (err instanceof AuthError) {
      const status =
        err.code === "username_taken"
          ? 409
          : err.code === "weak_password" || err.code === "invalid_input"
            ? 400
            : 400;
      return NextResponse.json({ error: err.message, code: err.code }, { status });
    }
    throw err;
  }
}
