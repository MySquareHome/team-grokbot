import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";

/** Owner hub entry — Dave lands on people + grants; everyone else is sent home. */
export default async function AdminIndexPage() {
  const user = await getSession();
  if (!user) redirect("/");
  if (user.role !== "dave") redirect("/home?notice=admin-only");
  redirect("/admin/grants");
}
