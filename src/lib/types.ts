export type Role =
  | "sales"
  | "design"
  | "admin"
  | "pm"
  | "field"
  | "dave"
  | "pending";

export type TeamRole = Exclude<Role, "dave" | "pending">;

export type AccountStatus = "pending" | "active";

/** Dave's named company bots (Psalm stays out of Team Assist). */
export type BotId =
  | "don"
  | "sam"
  | "frank"
  | "sked"
  | "penny"
  | "carl"
  | "claire"
  | "max"
  | "sophie"
  | "rec"
  | "lex"
  | "ty";

export interface Bot {
  id: BotId;
  name: string;
  summary: string;
  /** Primary lane for labeling / live routing. */
  rolePack: TeamRole | "owner";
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
