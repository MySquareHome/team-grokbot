import { NextResponse } from "next/server";
import { getBot } from "@/lib/bots";
import { roleMayUseBot } from "@/lib/grants";
import { invokeBotProxy } from "@/lib/proxy";
import { getSession } from "@/lib/session";
import type { BotId, ChatMessage } from "@/lib/types";

export async function POST(req: Request) {
  const user = await getSession();
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  let body: { botId?: string; messages?: ChatMessage[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const botId = body.botId as BotId | undefined;
  if (!botId || !getBot(botId)) {
    return NextResponse.json({ error: "Unknown bot" }, { status: 404 });
  }

  if (!roleMayUseBot(user.role, botId)) {
    return NextResponse.json(
      {
        error: "Bot not granted to your role",
        code: "NOT_GRANTED",
      },
      { status: 403 },
    );
  }

  const messages = Array.isArray(body.messages) ? body.messages.slice(-20) : [];
  if (!messages.some((m) => m.role === "user" && m.content?.trim())) {
    return NextResponse.json({ error: "Message required" }, { status: 400 });
  }

  // Soft rate limit for mock/live proxy — avoid unbounded spend when live.
  if (messages.length > 40) {
    return NextResponse.json({ error: "Too many messages" }, { status: 400 });
  }

  try {
    const result = await invokeBotProxy({
      botId,
      role: user.role,
      messages,
      userId: user.id,
    });
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Proxy failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
