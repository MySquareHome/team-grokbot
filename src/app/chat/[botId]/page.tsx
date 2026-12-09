import { redirect } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { ChatClient } from "@/components/ChatClient";
import { getBot, resolveBotId } from "@/lib/bots";
import { userMayUseBot } from "@/lib/grants";
import { getSession } from "@/lib/session";
import { userCanAccessApp } from "@/lib/users";

export default async function ChatPage({
  params,
}: {
  params: Promise<{ botId: string }>;
}) {
  const user = await getSession();
  if (!user) redirect("/");
  if (!userCanAccessApp(user)) redirect("/home");

  const { botId } = await params;
  const resolved = resolveBotId(botId);
  const bot = resolved ? getBot(resolved) : undefined;
  if (!bot) redirect("/home?notice=bot-missing");

  // Keep named URLs canonical when an old SOP alias is opened.
  if (botId !== bot.id) redirect(`/chat/${bot.id}`);

  if (!userMayUseBot(user, bot.id)) {
    redirect("/home?notice=bot-denied");
  }

  return (
    <div className="atmosphere min-h-screen">
      <AppHeader user={user} />
      <ChatClient bot={bot} displayName={user.displayName} />
    </div>
  );
}
