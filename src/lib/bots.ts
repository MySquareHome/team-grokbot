import type { Bot, BotId, Role, TeamRole } from "./types";

/** Role-pack bots for Team Assist (hosted under Dave's owner seat). */
export const BOT_CATALOG: Bot[] = [
  {
    id: "sales-lead-crm",
    name: "Lead & CRM Checklist",
    summary: "Qualify leads, keep JobTread CRM current, and avoid unconfirmed promises.",
    rolePack: "sales",
    sopRefs: ["SOP 01–05", "Sales Operations Manual"],
  },
  {
    id: "sales-estimate-coach",
    name: "Estimate & Proposal Coach",
    summary: "Coach estimates and proposals at ≥65% GP; escalate margin cuts to Dave.",
    rolePack: "sales",
    sopRefs: ["SOP 04", "Sales Framework", "CoS Playbook"],
  },
  {
    id: "sales-design-handoff",
    name: "Sales → Design Handoff",
    summary: "Complete the sales-to-design handoff package (Steps 1–4) before design owns the client.",
    rolePack: "sales",
    sopRefs: ["SOP 06"],
  },
  {
    id: "design-selections",
    name: "Selections & Specs",
    summary: "Selections, specs, and production-ready package guidance after Client Won.",
    rolePack: "design",
    sopRefs: ["Interior Designer SOP", "SOP 07–10"],
  },
  {
    id: "design-preprod-co",
    name: "Preproduction Change Orders",
    summary: "Initial design/selection COs in preproduction — no verbal-only approvals.",
    rolePack: "design",
    sopRefs: ["Interior Designer SOP", "Change Order SOP"],
  },
  {
    id: "design-production-handoff",
    name: "Design → Production Handoff",
    summary: "Design-to-production handoff checklist before PM owns the job.",
    rolePack: "design",
    sopRefs: ["SOP 11"],
  },
  {
    id: "admin-intake",
    name: "Intake & Assign",
    summary: "Lead intake, CRM entry, and assigning Interior Designer & PM in JobTread.",
    rolePack: "admin",
    sopRefs: ["Admin SOP", "SOP 06/11 assign steps"],
  },
  {
    id: "admin-invoicing",
    name: "Invoicing & Closeout",
    summary: "Deposits, progress/final billing, SOP 15 closeout — never Close with open balance.",
    rolePack: "admin",
    sopRefs: ["Admin SOP", "SOP 15"],
  },
  {
    id: "admin-messaging",
    name: "Office Messaging",
    summary: "Customer-thread invite list and visibility rules (no field on pricing threads).",
    rolePack: "admin",
    sopRefs: ["Process Note: Customer Messaging"],
  },
  {
    id: "admin-ads-ops",
    name: "Ads Ops",
    summary: "Facebook Ads operations without payment-settings access.",
    rolePack: "admin",
    sopRefs: ["Facebook Ad Management SOP"],
  },
  {
    id: "admin-job-costing",
    name: "Job Costing",
    summary: "SOP 15A / Penny path — job financial closeout and cost reporting under Admin pack.",
    rolePack: "admin",
    sopRefs: ["SOP 15A"],
  },
  {
    id: "pm-construction",
    name: "Construction / JobTread",
    summary: "Schedule, logs, POs, budget, and JobTread currency through active construction.",
    rolePack: "pm",
    sopRefs: ["PM SOP", "SOP 11–14"],
  },
  {
    id: "pm-construction-co",
    name: "Construction Change Orders",
    summary: "Construction-phase COs — no extra work without signed CO unless ownership authorizes.",
    rolePack: "pm",
    sopRefs: ["Change Order SOP", "PM SOP"],
  },
  {
    id: "pm-health-warranty",
    name: "Weekly Health & Warranty",
    summary: "Weekly job health reports and warranty follow-through after closeout.",
    rolePack: "pm",
    sopRefs: ["PM SOP", "SOP 15–16"],
  },
];

/** Default role → bot grants (Dave can tweak on /admin/grants; in-memory for MVP). */
export const DEFAULT_GRANTS: Record<TeamRole, BotId[]> = {
  sales: ["sales-lead-crm", "sales-estimate-coach", "sales-design-handoff"],
  design: ["design-selections", "design-preprod-co", "design-production-handoff"],
  admin: [
    "admin-intake",
    "admin-invoicing",
    "admin-messaging",
    "admin-ads-ops",
    "admin-job-costing",
  ],
  pm: ["pm-construction", "pm-construction-co", "pm-health-warranty"],
};

export const ROLE_LABELS: Record<Role, string> = {
  sales: "Sales",
  design: "Design",
  admin: "Admin",
  pm: "Project Manager",
  dave: "Dave (Owner)",
  pending: "Awaiting access",
};

export const ROLE_BLURBS: Record<Role, string> = {
  sales: "Leads, estimates ≥65% GP, and sales-to-design handoff.",
  design: "Selections, preproduction COs, and production handoff.",
  admin: "Intake, invoicing, messaging, ads ops, and Job Costing.",
  pm: "Construction JobTread, COs, weekly health & warranty.",
  dave: "Owner: grants, margin exceptions, full bot list.",
  pending: "Dave must approve your account before bots unlock.",
};

export const TEAM_ROLES: TeamRole[] = ["sales", "design", "admin", "pm"];

export function getBot(id: string): Bot | undefined {
  return BOT_CATALOG.find((b) => b.id === id);
}
