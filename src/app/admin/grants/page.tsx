import { redirect } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { GrantsClient } from "@/components/GrantsClient";
import { BOT_CATALOG } from "@/lib/bots";
import { getGrantsSnapshot } from "@/lib/grants";
import { getSession } from "@/lib/session";

export default async function GrantsPage() {
  const user = await getSession();
  if (!user) redirect("/");
  if (user.role !== "dave") redirect("/home");

  return (
    <div className="atmosphere min-h-screen">
      <AppHeader user={user} />
      <GrantsClient initialGrants={getGrantsSnapshot()} catalog={BOT_CATALOG} />
    </div>
  );
}
