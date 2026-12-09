import { redirect } from "next/navigation";
import { userMayUseBot } from "@/lib/grants";
import { getSession } from "@/lib/session";
import { userCanAccessApp } from "@/lib/users";

/**
 * Shortcut for Penny · Job Costing. Keeps the old /job-costing URL useful.
 */
export default async function JobCostingPage() {
  const user = await getSession();
  if (!user) redirect("/");
  if (!userCanAccessApp(user)) redirect("/home");
  if (!userMayUseBot(user, "penny")) {
    redirect("/home?notice=bot-denied");
  }
  redirect("/chat/penny");
}
