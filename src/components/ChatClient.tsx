"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import type { Bot, ChatMessage } from "@/lib/types";

function renderLiteMarkdown(text: string) {
  const escaped = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  const withBold = escaped.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  return withBold.replace(/\n/g, "<br />");
}

export function ChatClient({
  bot,
  displayName,
}: {
  bot: Bot;
  displayName: string;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content: `Hi ${displayName} — I'm **${bot.name}**. I can help with ${bot.sopRefs.join(", ")}. Ask a question to get started.`,
    },
  ]);
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"mock" | "live" | null>(null);
  const [pending, startTransition] = useTransition();
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, pending]);

  function send() {
    const content = input.trim();
    if (!content || pending) return;
    setError(null);
    const next: ChatMessage[] = [...messages, { role: "user", content }];
    setMessages(next);
    setInput("");

    startTransition(async () => {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ botId: bot.id, messages: next }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Chat failed");
        return;
      }
      setMode(data.mode === "live" ? "live" : "mock");
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.reply },
      ]);
      inputRef.current?.focus();
    });
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4.25rem)] max-w-3xl flex-col px-5 py-8 sm:px-6">
      <header className="rise mb-6">
        <Link
          href="/home"
          className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--teal)]"
        >
          ← All bots
        </Link>
        <div className="mt-3 flex items-start justify-between gap-4">
          <div>
            <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
              {bot.name}
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--ink-soft)]">
              {bot.summary}
            </p>
          </div>
          {mode === "live" ? (
            <span className="shrink-0 rounded-md border border-[var(--line)] bg-white/70 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--teal-deep)]">
              Live
            </span>
          ) : null}
        </div>
      </header>

      <div className="rise rise-delay-1 flex min-h-0 flex-1 flex-col">
        <div className="flex-1 space-y-5 overflow-y-auto pb-4">
          {messages.map((m, idx) => (
            <div
              key={`${idx}-${m.role}`}
              className={`fade max-w-[90%] text-[15px] leading-relaxed ${
                m.role === "user"
                  ? "ml-auto rounded-2xl rounded-br-md bg-[var(--teal)] px-4 py-3 text-[#f4fbfb]"
                  : "text-[var(--ink)]"
              }`}
            >
              {m.role === "assistant" ? (
                <div
                  dangerouslySetInnerHTML={{
                    __html: renderLiteMarkdown(m.content),
                  }}
                />
              ) : (
                m.content
              )}
            </div>
          ))}
          {pending && (
            <div
              className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-soft)]"
              style={{ animation: "pulse-soft 1.2s ease-in-out infinite" }}
            >
              Thinking…
            </div>
          )}
          <div ref={endRef} />
        </div>

        <form
          className="sticky bottom-4 surface mt-auto rounded-2xl p-3"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          {error && (
            <p className="mb-2 px-1 text-sm text-[var(--warn)]" role="alert">
              {error}
            </p>
          )}
          <div className="flex items-end gap-2">
            <textarea
              ref={inputRef}
              className="input min-h-[48px] resize-none border-0 bg-transparent shadow-none focus:shadow-none"
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              placeholder="Ask this bot…"
              aria-label="Message"
              disabled={pending}
            />
            <button
              type="submit"
              className="btn-primary shrink-0"
              disabled={pending || !input.trim()}
            >
              Send
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
