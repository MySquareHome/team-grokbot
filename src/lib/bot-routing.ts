import type { BotId } from "./types";

/** Hosted Agent SDK deployment slug per Team Assist catalog bot. */
export const BOT_DEPLOYMENT_SLUG: Record<BotId, string> = {
  "sales-lead-crm": "msh-sales",
  "sales-estimate-coach": "msh-sales",
  "sales-design-handoff": "msh-sales",
  "design-selections": "msh-design",
  "design-preprod-co": "msh-design",
  "design-production-handoff": "msh-design",
  "admin-intake": "msh-admin",
  "admin-invoicing": "msh-admin",
  "admin-messaging": "msh-admin",
  "admin-ads-ops": "msh-admin",
  "admin-job-costing": "msh-admin",
  "pm-construction": "msh-pm",
  "pm-construction-co": "msh-pm",
  "pm-health-warranty": "msh-pm",
};

export function deploymentSlugForBot(botId: BotId): string {
  return BOT_DEPLOYMENT_SLUG[botId];
}
