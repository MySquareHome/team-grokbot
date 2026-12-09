import { NextResponse } from "next/server";
import { botsForUser } from "@/lib/grants";
import { getSession } from "@/lib/session";
import { userCanAccessApp } from "@/lib/users";

export async function GET() {
  const user = await getSession();
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  if (!userCanAccessApp(user)) {
    return NextResponse.json({
      role: user.role,
      status: user.status,
      bots: [],
      catalogScope: "pending",
    });
  }

  // Non-Dave never get a full catalog dump — only their effective grants.
  const bots = botsForUser(user);
  return NextResponse.json({
    role: user.role,
    bots,
    catalogScope: user.role === "dave" ? "full-owner" : "granted-only",
  });
}
