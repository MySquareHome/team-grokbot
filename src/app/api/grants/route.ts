import { NextResponse } from "next/server";
import { BOT_CATALOG } from "@/lib/bots";
import {
  getGrantsSnapshot,
  resetGrants,
  setRoleGrants,
  toggleGrant,
} from "@/lib/grants";
import { getSession } from "@/lib/session";
import type { BotId, Role } from "@/lib/types";

const ROLE_KEYS: Exclude<Role, "dave">[] = ["sales", "design", "admin", "pm"];

export async function GET() {
  const user = await getSession();
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  if (user.role !== "dave") {
    return NextResponse.json(
      { error: "Only Dave can view or edit grants" },
      { status: 403 },
    );
  }

  return NextResponse.json({
    grants: getGrantsSnapshot(),
    catalog: BOT_CATALOG,
  });
}

export async function PUT(req: Request) {
  const user = await getSession();
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  if (user.role !== "dave") {
    return NextResponse.json(
      { error: "Only Dave can edit grants" },
      { status: 403 },
    );
  }

  let body: {
    action?: "toggle" | "set" | "reset";
    role?: string;
    botId?: string;
    enabled?: boolean;
    botIds?: string[];
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (body.action === "reset") {
    resetGrants();
    return NextResponse.json({ grants: getGrantsSnapshot() });
  }

  const role = body.role as Exclude<Role, "dave"> | undefined;
  if (!role || !ROLE_KEYS.includes(role)) {
    return NextResponse.json({ error: "Invalid role" }, { status: 400 });
  }

  if (body.action === "set" && Array.isArray(body.botIds)) {
    setRoleGrants(role, body.botIds as BotId[]);
  } else if (body.action === "toggle" && body.botId) {
    toggleGrant(role, body.botId as BotId, Boolean(body.enabled));
  } else {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  return NextResponse.json({ grants: getGrantsSnapshot() });
}
