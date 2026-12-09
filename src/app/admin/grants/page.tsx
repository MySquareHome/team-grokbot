import { redirect } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { GrantsClient } from "@/components/GrantsClient";
import { UsersAdminClient } from "@/components/UsersAdminClient";
import { BOT_CATALOG } from "@/lib/bots";
import { getGrantsSnapshot, getUserOverridesSnapshot } from "@/lib/grants";
import { getSession } from "@/lib/session";
import { listManagedUsers } from "@/lib/users";

export default async function GrantsPage() {
  const user = await getSession();
  if (!user) redirect("/");
  if (user.role !== "dave") redirect("/home?notice=admin-only");

  const users = await listManagedUsers();
  const grants = getGrantsSnapshot();
  const userOverrides = getUserOverridesSnapshot();

  return (
    <div className="atmosphere min-h-screen">
      <AppHeader user={user} />
      <div className="mx-auto max-w-3xl px-5 pb-16 sm:px-6">
        <UsersAdminClient
          initialUsers={users}
          catalog={BOT_CATALOG}
          initialOverrides={userOverrides}
          roleGrants={grants}
        />
        <div className="mt-4 border-t border-[var(--line)] pt-4">
          <GrantsClient initialGrants={grants} catalog={BOT_CATALOG} />
        </div>
      </div>
    </div>
  );
}
