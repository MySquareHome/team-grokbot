import { NextResponse } from "next/server";
import { getBot, resolveBotId } from "@/lib/bots";
import { userMayUseBot } from "@/lib/grants";
import { invokeBotProxy } from "@/lib/proxy";
import { takeToken } from "@/lib/rate-limit";
import { getSession } from "@/lib/session";
import { userCanAccessApp } from "@/lib/users";
import type { BotId, ChatMessage } from "@/lib/types";

const MAX_CONTENT = 4000;

function sanitizeMessages(raw: unknown): ChatMessage[] {
  if (!Array.isArray(raw)) return [];
  const out: ChatMessage[] = [];
  for (const item of raw.slice(-20)) {
    if (!item || typeof item !== "object") continue;
    const role = (item as { role?: string }).role;
    const content = (item as { content?: unknown }).content;
    if (role !== "user" && role !== "assistant") continue;
    if (typeof content !== "string") continue;
    const trimmed = content.trim().slice(0, MAX_CONTENT);
    if (!trimmed) continue;
    // Clients may only inject user turns into the proxy transcript for spend control;
    // keep assistant history for context but drop system/role spoofing.
    out.push({ role, content: trimmed });
  }
  return out;
}

export async function POST(req: Request) {
  const user = await getSession();
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  if (!userCanAccessApp(user)) {
    return NextResponse.json(
      { error: "Your account is waiting for Dave to approve access.", code: "PENDING" },
      { status: 403 },
    );
  }

  if (
    !takeToken(`chat:${user.id}`, 30, 60_000) ||
    !takeToken(`chat-ip:${req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local"}`, 60, 60_000)
  ) {
    return NextResponse.json(
      { error: "Too many messages. Try again in a minute." },
      { status: 429 },
    );
  }

  let body: { botId?: string; messages?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const botId = resolveBotId(String(body.botId ?? "")) as BotId | undefined;
  if (!botId || !getBot(botId)) {
    return NextResponse.json({ error: "Unknown bot" }, { status: 404 });
  }

  if (!userMayUseBot(user, botId)) {
    return NextResponse.json(
      {
        error: "That bot isn't available to your role",
        code: "NOT_GRANTED",
      },
      { status: 403 },
    );
  }

  const messages = sanitizeMessages(body.messages);
  if (!messages.some((m) => m.role === "user")) {
    return NextResponse.json({ error: "Message required" }, { status: 400 });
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
