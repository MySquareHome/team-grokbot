import { redirect } from "next/navigation";
import { roleMayUseBot } from "@/lib/grants";
import { getSession } from "@/lib/session";
import { userCanAccessApp } from "@/lib/users";

/**
 * Shortcut for the Job Costing bot. Keeps the old /job-costing URL useful
 * instead of a bare 404.
 */
export default async function JobCostingPage() {
  const user = await getSession();
  if (!user) redirect("/");
  if (!userCanAccessApp(user)) redirect("/home");
  if (!roleMayUseBot(user.role, "admin-job-costing")) {
    redirect("/home?notice=bot-denied");
  }
  redirect("/chat/admin-job-costing");
}
