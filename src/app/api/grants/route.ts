import { NextResponse } from "next/server";
import { BOT_CATALOG, TEAM_ROLES } from "@/lib/bots";
import {
  clearUserOverrides,
  getGrantsSnapshot,
  getUserOverridesSnapshot,
  resetGrants,
  setRoleGrants,
  setUserBotOverride,
  toggleGrant,
} from "@/lib/grants";
import { getSession } from "@/lib/session";
import type { BotId, TeamRole } from "@/lib/types";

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
    userOverrides: getUserOverridesSnapshot(),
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
    action?:
      | "toggle"
      | "set"
      | "reset"
      | "toggle_user"
      | "clear_user";
    role?: string;
    botId?: string;
    enabled?: boolean | null;
    botIds?: string[];
    userId?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (body.action === "reset") {
    resetGrants();
    return NextResponse.json({
      grants: getGrantsSnapshot(),
      userOverrides: getUserOverridesSnapshot(),
    });
  }

  if (body.action === "clear_user") {
    const userId = body.userId?.trim();
    if (!userId) {
      return NextResponse.json({ error: "userId required" }, { status: 400 });
    }
    clearUserOverrides(userId);
    return NextResponse.json({
      grants: getGrantsSnapshot(),
      userOverrides: getUserOverridesSnapshot(),
    });
  }

  if (body.action === "toggle_user") {
    const userId = body.userId?.trim();
    const botId = body.botId as BotId | undefined;
    if (!userId || !botId) {
      return NextResponse.json(
        { error: "userId and botId required" },
        { status: 400 },
      );
    }
    const enabled =
      body.enabled === null || body.enabled === undefined
        ? null
        : Boolean(body.enabled);
    setUserBotOverride(userId, botId, enabled);
    return NextResponse.json({
      grants: getGrantsSnapshot(),
      userOverrides: getUserOverridesSnapshot(),
    });
  }

  const role = body.role as TeamRole | undefined;
  if (!role || !TEAM_ROLES.includes(role)) {
    return NextResponse.json({ error: "Invalid role" }, { status: 400 });
  }

  if (body.action === "set" && Array.isArray(body.botIds)) {
    setRoleGrants(role, body.botIds as BotId[]);
  } else if (body.action === "toggle" && body.botId) {
    toggleGrant(role, body.botId as BotId, Boolean(body.enabled));
  } else {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  return NextResponse.json({
    grants: getGrantsSnapshot(),
    userOverrides: getUserOverridesSnapshot(),
  });
}
