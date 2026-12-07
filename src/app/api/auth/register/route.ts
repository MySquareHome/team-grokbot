import { NextResponse } from "next/server";
import { isStrongEnoughPassword } from "@/lib/password";
import { takeToken } from "@/lib/rate-limit";
import {
  COOKIE_OPTIONS,
  getSessionSecret,
  SESSION_COOKIE,
  sessionCookieValue,
} from "@/lib/session";
import { registerUser } from "@/lib/users";
import type { Role } from "@/lib/types";

export async function POST(req: Request) {
  let body: {
    username?: string;
    name?: string;
    password?: string;
    role?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const username = body.username?.trim() ?? "";
  const name = body.name?.trim() ?? "";
  const password = body.password ?? "";
  const role = body.role as Exclude<Role, "dave"> | undefined;

  if (!username || !name || !password || !role) {
    return NextResponse.json(
      { error: "Username, name, password, and role are required" },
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

  const result = await registerUser({ username, name, password, role });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  const res = NextResponse.json({ user: result.user }, { status: 201 });
  res.cookies.set(
    SESSION_COOKIE,
    sessionCookieValue(result.user),
    COOKIE_OPTIONS,
  );
  return res;
}
