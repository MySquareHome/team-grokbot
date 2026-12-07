import { notFound, redirect } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { ChatClient } from "@/components/ChatClient";
import { getBot } from "@/lib/bots";
import { roleMayUseBot } from "@/lib/grants";
import { getSession } from "@/lib/session";
import type { BotId } from "@/lib/types";

export default async function ChatPage({
  params,
}: {
  params: Promise<{ botId: string }>;
}) {
  const user = await getSession();
  if (!user) redirect("/");

  const { botId } = await params;
  const bot = getBot(botId);
  if (!bot) notFound();

  if (!roleMayUseBot(user.role, bot.id as BotId)) {
    redirect("/home");
  }

  return (
    <div className="atmosphere min-h-screen">
      <AppHeader user={user} />
      <ChatClient bot={bot} />
    </div>
  );
}
