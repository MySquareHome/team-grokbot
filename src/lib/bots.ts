import type { Bot, BotId, Role, TeamRole } from "./types";

/**
 * Named company bots Dave uses day to day.
 * Psalm (personal) is intentionally omitted.
 */
export const BOT_CATALOG: Bot[] = [
  {
    id: "don",
    name: "Don · Chief of Staff",
    summary: "Dave's main assistant for priorities and follow-ups.",
    rolePack: "owner",
    sopRefs: ["Owner seat"],
  },
  {
    id: "sam",
    name: "Sam · Sales Manager",
    summary: "Sales pipeline, leads, proposals, and follow-up.",
    rolePack: "sales",
    sopRefs: ["Sales Operations", "SOP 01–06"],
  },
  {
    id: "frank",
    name: "Frank · Project Manager",
    summary: "Active jobs from contract through closeout.",
    rolePack: "pm",
    sopRefs: ["PM SOP", "SOP 11–16"],
  },
  {
    id: "sked",
    name: "Sked · Production Scheduler",
    summary: "Production schedule, crew and sub capacity, and slipping jobs.",
    rolePack: "pm",
    sopRefs: ["Production schedule"],
  },
  {
    id: "penny",
    name: "Penny · Job Costing Manager",
    summary: "Budget vs. actual per job and closeout costing.",
    rolePack: "admin",
    sopRefs: ["SOP 15A"],
  },
  {
    id: "carl",
    name: "Carl · Controller",
    summary: "Cash flow, AR/AP, P&L, payroll reconciliation, and tax deadlines.",
    rolePack: "owner",
    sopRefs: ["Owner finance"],
  },
  {
    id: "claire",
    name: "Claire · Customer Relations",
    summary: "Client communication, follow-ups, reviews, referrals, and warranty touchpoints.",
    rolePack: "admin",
    sopRefs: ["Customer messaging"],
  },
  {
    id: "max",
    name: "Max · Marketing Manager",
    summary: "Social media, website, ads, and lead sources.",
    rolePack: "admin",
    sopRefs: ["Ads ops"],
  },
  {
    id: "sophie",
    name: "Sophie · SOP & Compliance",
    summary: "SOPs, KPIs, and compliance guidance for the whole team.",
    rolePack: "admin",
    sopRefs: ["SOP library"],
  },
  {
    id: "rec",
    name: "Rec · Recordings Manager",
    summary: "Pocket and Zoom recordings into notes and summaries.",
    rolePack: "owner",
    sopRefs: ["Owner recordings"],
  },
  {
    id: "lex",
    name: "Lex · Legal Assistant",
    summary: "Contracts, change orders, subcontractor agreements, and legal notices.",
    rolePack: "owner",
    sopRefs: ["Owner legal"],
  },
  {
    id: "ty",
    name: "Ty · IT Support",
    summary: "Computers, printers, accounts, logins, and app connections.",
    rolePack: "admin",
    sopRefs: ["IT support"],
  },
];

/** Role defaults from the Dec 9 access map (Dave can override per person). */
export const DEFAULT_GRANTS: Record<TeamRole, BotId[]> = {
  sales: ["sam", "claire", "sophie", "ty"],
  design: ["frank", "claire", "sophie", "ty"],
  admin: ["sked", "frank", "claire", "penny", "max", "sophie", "ty"],
  pm: ["sked", "frank", "claire", "penny", "sophie", "ty"],
  field: ["sophie", "ty"],
};

/** Old SOP bot URLs → named bots. */
export const LEGACY_BOT_ALIASES: Record<string, BotId> = {
  "sales-lead-crm": "sam",
  "sales-estimate-coach": "sam",
  "sales-design-handoff": "sam",
  "design-selections": "frank",
  "design-preprod-co": "frank",
  "design-production-handoff": "frank",
  "admin-intake": "claire",
  "admin-invoicing": "penny",
  "admin-messaging": "claire",
  "admin-ads-ops": "max",
  "admin-job-costing": "penny",
  "pm-construction": "frank",
  "pm-construction-co": "frank",
  "pm-health-warranty": "frank",
};

export const ROLE_LABELS: Record<Role, string> = {
  sales: "Sales",
  design: "Design",
  admin: "Admin",
  pm: "Project Manager",
  field: "Field",
  dave: "Dave (Owner)",
  pending: "Awaiting access",
};

export const ROLE_BLURBS: Record<Role, string> = {
  sales: "Sam for pipeline work, plus Claire, Sophie, and Ty.",
  design: "Frank for production handoff, plus Claire, Sophie, and Ty.",
  admin: "Sked, Frank, Claire, Penny, Max, Sophie, and Ty.",
  pm: "Sked, Frank, Claire, Penny, Sophie, and Ty.",
  field: "Sophie for SOPs and Ty for IT help.",
  dave: "Owner: all company bots, people approval, and grants.",
  pending: "Dave must approve your account before bots unlock.",
};

export const TEAM_ROLES: TeamRole[] = [
  "sales",
  "design",
  "admin",
  "pm",
  "field",
];

export function resolveBotId(id: string): BotId | undefined {
  if (BOT_CATALOG.some((b) => b.id === id)) return id as BotId;
  return LEGACY_BOT_ALIASES[id];
}

export function getBot(id: string): Bot | undefined {
  const resolved = resolveBotId(id);
  if (!resolved) return undefined;
  return BOT_CATALOG.find((b) => b.id === resolved);
}
