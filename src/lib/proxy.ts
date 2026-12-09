import { getBot } from "./bots";
import { deploymentSlugForBot } from "./bot-routing";
import { invokeHostedAgent, liveInvokeEnabled } from "./live-invoke";
import type { BotId, ChatMessage, ChatProxyResult, Role } from "./types";

/**
 * Owner-seat bot proxy.
 *
 * LIVE path: server-only OWNER_AGENT_SDK_TOKEN calls Dave's hosted Agent SDK
 * role-pack deployments (msh-sales / msh-design / msh-admin / msh-pm).
 *
 * MOCK path: coaching replies when live is off or unavailable.
 */
export async function invokeBotProxy(opts: {
  botId: BotId;
  role: Role;
  messages: ChatMessage[];
  userId: string;
}): Promise<ChatProxyResult> {
  const bot = getBot(opts.botId);
  if (!bot) {
    throw new Error("Unknown bot");
  }

  const ownerToken =
    process.env.OWNER_AGENT_SDK_TOKEN?.trim() ||
    process.env.CURSOR_API_KEY?.trim() ||
    "";

  if (liveInvokeEnabled()) {
    if (!ownerToken) {
      throw new Error(
        "Live invoke is on but OWNER_AGENT_SDK_TOKEN is not configured.",
      );
    }
    const slug = deploymentSlugForBot(opts.botId);
    const reply = await invokeHostedAgent({
      slug,
      bot,
      messages: opts.messages,
      token: ownerToken,
    });
    return {
      reply,
      mode: "live",
      botId: opts.botId,
      invokedAsOwnerSeat: true,
    };
  }

  const lastUser = [...opts.messages].reverse().find((m) => m.role === "user");
  const prompt = lastUser?.content?.trim() || "(empty)";

  const reply = [
    `**${bot.name}**`,
    ``,
    `You're chatting as **${opts.role}**.`,
    ``,
    `**Your question:** ${prompt}`,
    ``,
    `**Anchors:** ${bot.sopRefs.join("; ")}`,
    ``,
    coachingBlurb(opts.botId, opts.role),
    ``,
    `Hard rules: stay inside your allowlist; escalate money / margin / legal to Dave; JobTread is system of record.`,
  ].join("\n");

  return {
    reply,
    mode: "mock",
    botId: opts.botId,
    invokedAsOwnerSeat: true,
  };
}

function coachingBlurb(botId: BotId, role: Role): string {
  const tips: Partial<Record<BotId, string>> = {
    don: "Protect Dave's priorities, track follow-ups, and escalate only what needs the owner.",
    sam: "Own the pipeline: qualify leads, keep CRM current, and hold ≥65% GP unless Dave approves.",
    frank: "Keep active jobs current in JobTread from contract through closeout.",
    sked: "Watch crew/sub capacity and flag slipping jobs early.",
    penny: "Compare budget vs. actual; never Close a job with an open balance.",
    carl: "Cash, AR/AP, P&L, and tax deadlines stay with the owner seat.",
    claire: "Client threads stay clear and kind; invite the right people, not field staff on pricing.",
    max: "Ads and lead sources without payment-settings access.",
    sophie: "Point people to live SOPs and KPIs; Archive docs are never live policy.",
    rec: "Turn recordings into notes and action items for Dave.",
    lex: "Contracts, COs, and legal notices — escalate gray areas to counsel/Dave.",
    ty: "Help with devices, logins, and app connections without sharing secrets in chat.",
  };

  return tips[botId] ?? `Stay inside the ${role} allowlist and escalate edge cases to Dave.`;
}
