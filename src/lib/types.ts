export type Role = "sales" | "design" | "admin" | "pm" | "dave" | "pending";

export type TeamRole = Exclude<Role, "dave" | "pending">;

export type AccountStatus = "pending" | "active";

export type BotId =
  | "sales-lead-crm"
  | "sales-estimate-coach"
  | "sales-design-handoff"
  | "design-selections"
  | "design-preprod-co"
  | "design-production-handoff"
  | "admin-intake"
  | "admin-invoicing"
  | "admin-messaging"
  | "admin-ads-ops"
  | "admin-job-costing"
  | "pm-construction"
  | "pm-construction-co"
  | "pm-health-warranty";

export interface Bot {
  id: BotId;
  name: string;
  summary: string;
  rolePack: TeamRole;
  sopRefs: string[];
}

export interface SessionUser {
  id: string;
  username: string;
  name: string;
  displayName: string;
  role: Role;
  status: AccountStatus;
}

export interface ManagedUser {
  id: string;
  username: string;
  name: string;
  displayName: string;
  role: Role;
  status: AccountStatus;
  createdAt: string | null;
}

export interface PublicUserHint {
  username: string;
  name: string;
  role: Role;
}

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface ChatProxyResult {
  reply: string;
  mode: "mock" | "live";
  botId: BotId;
  invokedAsOwnerSeat: true;
}
