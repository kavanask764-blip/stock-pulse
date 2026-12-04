"use client";

import { useEffect, useRef, useState } from "react";
import { Send, ShieldCheck } from "lucide-react";
import { Avatar, Spinner } from "@/components/ui";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { apiFetch, formatApiError } from "@/lib/client";
import { timeAgo } from "@/lib/utils";
import type { Message } from "@/types";

export function ChatPanel({ orderId }: { orderId: string }) {
  const { user } = useAuth();
  const { error } = useToast();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [body, setBody] = useState("");
  const bottom = useRef<HTMLDivElement>(null);

  const load = async () => {
    try {
      const data = await apiFetch<{ messages: Message[] }>(`/api/messages/${orderId}`);
      setMessages(data.messages);
    } catch {
      /* keep previous messages */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    setMessages([]);
    void load();
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 4000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    const text = body.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      const message = await apiFetch<Message>("/api/messages", {
        method: "POST",
        body: JSON.stringify({ orderId, body: text })
      });
      setMessages((current) => [...current, message]);
      setBody("");
    } catch (err) {
      error(formatApiError(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div id="chat" className="flex h-[28rem] scroll-mt-24 flex-col overflow-hidden rounded-2xl border border-forest/10 bg-white shadow-card">
      <div className="flex items-center justify-between border-b border-forest/10 px-4 py-3">
        <div>
          <p className="font-display text-sm font-semibold text-forest">Order chat</p>
          <p className="text-[10px] text-ink/40">Messages refresh automatically</p>
        </div>
        <ShieldCheck className="h-4 w-4 text-leaf" />
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto bg-canvas/60 px-3 py-4">
        {loading ? (
          <div className="flex h-full items-center justify-center">
            <Spinner />
          </div>
        ) : messages.length === 0 ? (
          <p className="mt-8 text-center text-xs text-ink/45">
            No messages yet. Say hello and confirm grading, packing or pickup.
          </p>
        ) : (
          messages.map((message) => {
            if (message.type === "SYSTEM") {
              return (
                <p
                  key={message.id}
                  className="mx-auto max-w-[85%] rounded-full bg-mist px-3 py-1.5 text-center text-[10px] font-medium leading-snug text-forest/65"
                >
                  {message.body}
                </p>
              );
            }
            const mine = message.senderId === user?.id;
            return (
              <div key={message.id} className={`flex items-end gap-2 ${mine ? "flex-row-reverse" : ""}`}>
                {!mine && <Avatar name={message.sender.name} src={message.sender.avatarUrl} size="xs" />}
                <div className={`max-w-[78%] ${mine ? "items-end" : "items-start"}`}>
                  {!mine && (
                    <p className="mb-0.5 px-1 text-[10px] font-semibold text-forest/60">{message.sender.name}</p>
                  )}
                  <div
                    className={`rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                      mine
                        ? "rounded-br-sm bg-forest text-white"
                        : "rounded-bl-sm border border-forest/10 bg-white text-ink/80"
                    }`}
                  >
                    {message.body}
                  </div>
                  <p className={`mt-0.5 px-1 text-[9px] text-ink/35 ${mine ? "text-right" : ""}`}>
                    {timeAgo(message.createdAt)}
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottom} />
      </div>

      <form onSubmit={send} className="flex items-center gap-2 border-t border-forest/10 p-2.5">
        <input
          value={body}
          onChange={(event) => setBody(event.target.value)}
          maxLength={2000}
          placeholder="Write a message…"
          className="h-10 flex-1 rounded-xl border border-forest/15 bg-canvas/60 px-3 text-sm outline-none transition placeholder:text-ink/35 focus:border-leaf focus:bg-white"
          aria-label="Message"
        />
        <button
          type="submit"
          disabled={!body.trim() || sending}
          className="grid h-10 w-10 place-items-center rounded-xl bg-forest text-white transition hover:bg-[#123d22] disabled:opacity-40"
          aria-label="Send message"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
