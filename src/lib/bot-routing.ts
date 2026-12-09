import type { BotId } from "./types";

/**
 * Map named bots onto hosted role-pack deployments until dedicated agents exist.
 * Owner-only lanes use msh-admin as a temporary live seat.
 */
export const BOT_DEPLOYMENT_SLUG: Record<BotId, string> = {
  don: "msh-admin",
  sam: "msh-sales",
  frank: "msh-pm",
  sked: "msh-pm",
  penny: "msh-admin",
  carl: "msh-admin",
  claire: "msh-admin",
  max: "msh-admin",
  sophie: "msh-admin",
  rec: "msh-admin",
  lex: "msh-admin",
  ty: "msh-admin",
};

export function deploymentSlugForBot(botId: BotId): string {
  return BOT_DEPLOYMENT_SLUG[botId];
}
