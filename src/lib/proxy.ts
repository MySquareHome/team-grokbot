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
 * MOCK path: SOP-aligned coaching replies when live is off or unavailable.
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
    `**${bot.name}** (sample response · owner-seat proxy stub)`,
    ``,
    `You're chatting as **${opts.role}**. This reply is mocked — set GROKBOT_LIVE_INVOKE=1 and deploy role-pack bots to go live.`,
    ``,
    `**Your question:** ${prompt}`,
    ``,
    `**SOP anchors:** ${bot.sopRefs.join("; ")}`,
    ``,
    coachingBlurb(opts.botId, opts.role),
    ``,
    `Hard rules: no inventing permissions; escalate money / margin (<65%) to Dave; JobTread is system of record; Archive docs are never live policy.`,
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
    "sales-lead-crm":
      "Keep Lead Source filled, own the lead until transfer, and never promise price/start/duration you haven't confirmed.",
    "sales-estimate-coach":
      "Target ≥65% GP. Document Dave's OK in JobTread before any margin exception.",
    "sales-design-handoff":
      "Finish handoff Steps 1–4; stay cc'd until the first design meeting.",
    "design-selections":
      "Own the client after 50% deposit / Client Won; keep truth in JobTread, not only personal email.",
    "design-preprod-co":
      "Initial design/selection COs only in preproduction — no verbal-only approvals.",
    "design-production-handoff":
      "Ship a production-ready package; post-handoff you clarify/substitute, PM owns the job.",
    "admin-intake":
      "Intake → CRM → assign Interior Designer & PM in JobTread.",
    "admin-invoicing":
      "Invoice/closeout per SOP 15. Never Close a job with an open balance.",
    "admin-messaging":
      "Invite Customer + Dave + Toni + Estimator + relevant sales/design. Never field. Turn OFF Visible to Internal roles.",
    "admin-ads-ops":
      "Run ads ops only — no payment-settings access.",
    "admin-job-costing":
      "Job Costing (SOP 15A) is included in the Admin pack for Team Grokbot. Financial record changes escalate to Owner.",
    "pm-construction":
      "Keep schedule, logs, photos, POs, budget current in JobTread.",
    "pm-construction-co":
      "No additional work without a signed CO unless ownership authorizes.",
    "pm-health-warranty":
      "Weekly health reports + warranty follow-through after closeout support.",
  };

  return tips[botId] ?? `Stay inside the ${role} allowlist and escalate edge cases to Dave.`;
}
