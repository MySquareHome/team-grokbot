import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import {
  AuthError,
  approveUser,
  listManagedUsers,
  setUserStatus,
  updateDisplayName,
} from "@/lib/users";
import type { AccountStatus, TeamRole } from "@/lib/types";

function requireDave() {
  return getSession().then((user) => {
    if (!user) return { error: NextResponse.json({ error: "Sign in required" }, { status: 401 }) };
    if (user.role !== "dave") {
      return { error: NextResponse.json({ error: "Owner only" }, { status: 403 }) };
    }
    return { user };
  });
}

export async function GET() {
  const gate = await requireDave();
  if ("error" in gate && gate.error) return gate.error;
  const users = await listManagedUsers();
  return NextResponse.json({ users });
}

export async function PATCH(req: Request) {
  const gate = await requireDave();
  if ("error" in gate && gate.error) return gate.error;

  let body: {
    userId?: string;
    action?: "approve" | "set_status" | "set_display_name";
    role?: string;
    displayName?: string;
    status?: AccountStatus;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const userId = body.userId?.trim();
  if (!userId) {
    return NextResponse.json({ error: "userId required" }, { status: 400 });
  }

  try {
    if (body.action === "set_status") {
      if (body.status !== "pending" && body.status !== "active") {
        return NextResponse.json({ error: "status must be pending or active" }, { status: 400 });
      }
      const user = await setUserStatus(userId, body.status);
      return NextResponse.json({ user });
    }

    if (body.action === "set_display_name") {
      const user = await updateDisplayName({
        userId,
        displayName: body.displayName ?? "",
      });
      return NextResponse.json({ user });
    }

    // Default: approve / assign role
    const role = body.role as TeamRole | undefined;
    if (!role) {
      return NextResponse.json({ error: "role required" }, { status: 400 });
    }
    const user = await approveUser({
      userId,
      role,
      displayName: body.displayName,
    });
    return NextResponse.json({ user });
  } catch (err) {
    if (err instanceof AuthError) {
      const status = err.code === "user_not_found" ? 404 : 400;
      return NextResponse.json({ error: err.message, code: err.code }, { status });
    }
    throw err;
  }
}
