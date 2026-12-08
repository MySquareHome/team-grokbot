import type { Bot, ChatMessage } from "./types";

type StreamEvent = {
  type?: string;
  data?: Record<string, unknown>;
};

function agentBaseUrl(slug: string): string {
  const root = (
    process.env.AGENT_SDK_BASE_URL?.trim() ||
    "https://api.cursor.com/v1/agent-sdk"
  ).replace(/\/$/, "");
  return `${root}/${slug}`;
}

function buildPrompt(bot: Bot, messages: ChatMessage[]): string {
  const history = messages
    .filter((m) => m.content?.trim())
    .slice(-12)
    .map((m) => `${m.role.toUpperCase()}: ${m.content.trim()}`)
    .join("\n\n");
  return [
    `Specialty lane: **${bot.name}**`,
    `SOP anchors: ${bot.sopRefs.join("; ")}`,
    ``,
    `Conversation so far:`,
    history || "(empty)",
    ``,
    `Answer as the My Square Home ${bot.rolePack} coach for this specialty lane.`,
  ].join("\n");
}

function extractReply(events: StreamEvent[]): string | null {
  const completed = [...events]
    .reverse()
    .find((e) => e.type === "message.completed");
  if (completed?.data) {
    const d = completed.data;
    for (const key of ["text", "content", "message", "reply"] as const) {
      const v = d[key];
      if (typeof v === "string" && v.trim()) return v.trim();
    }
    const parts = d.parts;
    if (Array.isArray(parts)) {
      const text = parts
        .map((p) =>
          typeof p === "string"
            ? p
            : p && typeof p === "object" && "text" in p
              ? String((p as { text?: unknown }).text ?? "")
              : "",
        )
        .join("")
        .trim();
      if (text) return text;
    }
  }

  const appended = events
    .filter((e) => e.type === "message.appended")
    .map((e) => {
      const d = e.data ?? {};
      return typeof d.text === "string"
        ? d.text
        : typeof d.delta === "string"
          ? d.delta
          : "";
    })
    .join("");
  return appended.trim() || null;
}

async function waitForReply(opts: {
  base: string;
  sessionId: string;
  token: string;
  timeoutMs: number;
}): Promise<string> {
  const started = Date.now();
  let lastError = "Timed out waiting for bot reply";

  while (Date.now() - started < opts.timeoutMs) {
    const res = await fetch(
      `${opts.base}/v1/session/${opts.sessionId}/events?format=json`,
      {
        headers: {
          Accept: "application/json",
          "X-Agent-Alias-Token": opts.token,
        },
        cache: "no-store",
      },
    );
    if (!res.ok) {
      lastError = `Events HTTP ${res.status}`;
      await new Promise((r) => setTimeout(r, 800));
      continue;
    }

    const body = (await res.json().catch(() => null)) as {
      events?: StreamEvent[];
    } | null;
    const events = Array.isArray(body?.events) ? body!.events! : [];
    const reply = extractReply(events);
    if (reply) return reply;

    const failed = events.find(
      (e) => e.type === "turn.failed" || e.type === "session.failed",
    );
    if (failed) {
      throw new Error(
        typeof failed.data?.message === "string"
          ? failed.data.message
          : "Hosted bot turn failed",
      );
    }

    await new Promise((r) => setTimeout(r, 900));
  }

  throw new Error(lastError);
}

/** Invoke a hosted Agent SDK deployment under Dave's owner-seat token. */
export async function invokeHostedAgent(opts: {
  slug: string;
  bot: Bot;
  messages: ChatMessage[];
  token: string;
}): Promise<string> {
  const base = agentBaseUrl(opts.slug);
  const message = buildPrompt(opts.bot, opts.messages);

  const start = await fetch(`${base}/v1/session`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "X-Agent-Alias-Token": opts.token,
    },
    body: JSON.stringify({
      message,
      title: `Team Assist · ${opts.bot.name}`,
    }),
  });

  const startBody = (await start.json().catch(() => ({}))) as {
    ok?: boolean;
    sessionId?: string;
    error?: string;
    message?: string;
  };

  if (!start.ok || !startBody.sessionId) {
    const detail =
      startBody.message ||
      startBody.error ||
      `HTTP ${start.status} starting session for ${opts.slug}`;
    throw new Error(detail);
  }

  return waitForReply({
    base,
    sessionId: startBody.sessionId,
    token: opts.token,
    timeoutMs: Number(process.env.AGENT_SDK_TIMEOUT_MS ?? 90_000),
  });
}

export function liveInvokeEnabled(): boolean {
  const flag = process.env.GROKBOT_LIVE_INVOKE?.trim();
  if (flag === "0" || flag === "false") return false;
  if (flag === "1" || flag === "true") return true;
  // Default on when an owner token is present.
  return Boolean(
    process.env.OWNER_AGENT_SDK_TOKEN?.trim() ||
      process.env.CURSOR_API_KEY?.trim(),
  );
}
