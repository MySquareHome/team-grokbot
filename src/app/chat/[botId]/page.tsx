import { redirect } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { ChatClient } from "@/components/ChatClient";
import { getBot } from "@/lib/bots";
import { roleMayUseBot } from "@/lib/grants";
import { getSession } from "@/lib/session";
import { userCanAccessApp } from "@/lib/users";
import type { BotId } from "@/lib/types";

export default async function ChatPage({
  params,
}: {
  params: Promise<{ botId: string }>;
}) {
  const user = await getSession();
  if (!user) redirect("/");
  if (!userCanAccessApp(user)) redirect("/home");

  const { botId } = await params;
  const bot = getBot(botId);
  if (!bot) redirect("/home?notice=bot-missing");

  if (!roleMayUseBot(user.role, bot.id as BotId)) {
    redirect("/home?notice=bot-denied");
  }

  return (
    <div className="atmosphere min-h-screen">
      <AppHeader user={user} />
      <ChatClient bot={bot} displayName={user.displayName} />
    </div>
  );
}
