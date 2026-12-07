"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, MessageCircle, Send, Wifi, WifiOff } from "lucide-react";
import { toast } from "sonner";

import { UserAvatar } from "@/components/user-avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { POD_CAPACITY } from "@/lib/constants";
import type { Message, RealtimeEvent } from "@/lib/types";
import { cn, formatDay, formatTime, isSameDay } from "@/lib/utils";

type ChatRoomProps = {
  podId: string;
  podName: string;
  currentUser: { id: string; full_name: string; avatar_url: string | null };
  members: Array<{ id: string; full_name: string; avatar_url: string | null }>;
  initialMessages: Message[];
};

type ConnectionState = "connecting" | "live" | "offline";

export function ChatRoom({
  podId,
  podName,
  currentUser,
  members,
  initialMessages,
}: ChatRoomProps) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [connection, setConnection] = useState<ConnectionState>("connecting");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const source = new EventSource(`/api/realtime/pods/${podId}`);

    source.onopen = () => setConnection("live");
    source.onerror = () => {
      setConnection("offline");
      source.close();
    };

    const handleMessage = (event: MessageEvent<string>) => {
      try {
        const payload = JSON.parse(event.data) as RealtimeEvent;
        if (payload.type === "connected") {
          setConnection("live");
          return;
        }
        if (payload.type !== "message.created") return;
        setMessages((current) =>
          current.some((message) => message.id === payload.message.id)
            ? current
            : [...current, payload.message],
        );
      } catch {
        // Ignore malformed events; the next heartbeat or message will recover.
      }
    };

    source.addEventListener("message.created", handleMessage as EventListener);
    source.addEventListener("connected", handleMessage as EventListener);

    return () => {
      source.removeEventListener("message.created", handleMessage as EventListener);
      source.removeEventListener("connected", handleMessage as EventListener);
      source.close();
    };
  }, [podId]);

  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    node.scrollTop = node.scrollHeight;
  }, [messages.length]);

  async function handleSend() {
    const content = input.trim();
    if (!content || sending) return;

    const optimisticId = `optimistic-${Date.now()}`;
    const optimisticMessage: Message = {
      id: optimisticId,
      pod_id: podId,
      sender_id: currentUser.id,
      content,
      created_at: new Date().toISOString(),
      sender: currentUser,
    };
    setMessages((current) => [...current, optimisticMessage]);
    setInput("");
    setSending(true);
    try {
      const response = await fetch(`/api/pods/${podId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const payload = (await response.json()) as { message?: Message; error?: string };

      if (!response.ok || !payload.message) {
        setMessages((current) => current.filter((message) => message.id !== optimisticId));
        toast.error(payload.error ?? "Your message could not be sent.");
        return;
      }

      const sent = payload.message;
      setMessages((current) =>
        current
          .filter((message) => message.id !== optimisticId)
          .concat(current.some((message) => message.id === sent.id) ? [] : [sent]),
      );
      inputRef.current?.focus();
    } catch {
      setMessages((current) => current.filter((message) => message.id !== optimisticId));
      setInput(content);
      toast.error("Network error. Check your connection and try again.");
    } finally {
      setSending(false);
    }
  }

  const memberMap = new Map(members.map((member) => [member.id, member]));
  const remaining = Math.max(0, 2000 - input.length);

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-sand-50/60 px-4 py-3 sm:px-5">
        <div>
          <h2 className="text-sm font-bold text-ink">Pod chat</h2>
          <p className="text-[11px] text-muted-foreground">
            Visible to the {members.length} members of {podName}. History is kept.
          </p>
        </div>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em]",
            connection === "live" && "bg-arena-50 text-arena-700",
            connection === "connecting" && "bg-sand-100 text-muted-foreground",
            connection === "offline" && "bg-rose-50 text-rose-600",
          )}
          title={
            connection === "live"
              ? "Real-time connection active"
              : connection === "connecting"
                ? "Connecting to real-time updates"
                : "Reconnecting to real-time updates"
          }
        >
          {connection === "offline" ? (
            <WifiOff className="h-3 w-3" />
          ) : (
            <Wifi className="h-3 w-3" />
          )}
          {connection === "live" ? "Live" : connection === "connecting" ? "Connecting" : "Reconnecting"}
        </span>
      </div>

      <div
        ref={scrollRef}
        className="h-[52vh] min-h-[320px] overflow-y-auto overscroll-contain px-4 py-4 sm:px-5"
        aria-live="polite"
        aria-label="Pod chat messages"
      >
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-arena-50 text-arena-700">
              <MessageCircle className="h-5 w-5" />
            </div>
            <p className="mt-3 text-sm font-bold text-ink">No messages yet.</p>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
              Say what you are working on today. A small pod works because people show up.
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            {messages.map((message, index) => {
              const previous = messages[index - 1];
              const showDay =
                !previous || !isSameDay(previous.created_at, message.created_at);
              const mine = message.sender_id === currentUser.id;
              const sender = memberMap.get(message.sender_id) ?? message.sender;
              const grouped =
                previous &&
                !showDay &&
                previous.sender_id === message.sender_id &&
                new Date(message.created_at).getTime() -
                  new Date(previous.created_at).getTime() <
                  5 * 60_000;

              return (
                <div key={message.id}>
                  {showDay ? (
                    <div className="flex items-center gap-3 py-4">
                      <span className="h-px flex-1 bg-border" />
                      <span className="rounded-full bg-sand-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
                        {formatDay(message.created_at)}
                      </span>
                      <span className="h-px flex-1 bg-border" />
                    </div>
                  ) : null}

                  <div
                    className={cn(
                      "flex items-end gap-2.5",
                      mine ? "flex-row-reverse" : "flex-row",
                      grouped ? "mt-0.5" : "mt-3",
                    )}
                  >
                    <div className={cn("w-8 shrink-0", grouped && "opacity-0")}>
                      {!grouped ? (
                        <UserAvatar
                          name={sender.full_name}
                          src={sender.avatar_url}
                          size="sm"
                        />
                      ) : null}
                    </div>
                    <div className={cn("min-w-0 max-w-[82%]", mine ? "items-end" : "items-start")}>
                      {!grouped ? (
                        <div
                          className={cn(
                            "mb-1 flex items-baseline gap-2",
                            mine && "justify-end",
                          )}
                        >
                          <span className="text-[11px] font-bold text-ink">
                            {mine ? "You" : sender.full_name}
                          </span>
                          <span className="text-[10px] text-muted-foreground">
                            {formatTime(message.created_at)}
                          </span>
                        </div>
                      ) : null}
                      <p
                        className={cn(
                          "whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-[13px] leading-relaxed shadow-soft",
                          mine
                            ? "rounded-br-md bg-arena-700 text-white"
                            : "rounded-bl-md bg-sand-50 text-ink-soft",
                        )}
                      >
                        {message.content}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="border-t border-border bg-white p-3 sm:p-4">
        <div className="flex items-end gap-2">
          <Textarea
            ref={inputRef}
            value={input}
            onChange={(event) => setInput(event.target.value.slice(0, 2000))}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void handleSend();
              }
            }}
            rows={1}
            placeholder={`Message ${podName}…`}
            className="max-h-32 min-h-[44px] flex-1 resize-none rounded-2xl py-3"
            aria-label="Write a message"
          />
          <Button
            size="icon"
            className="h-11 w-11 shrink-0 rounded-full"
            onClick={() => void handleSend()}
            disabled={sending || input.trim().length === 0}
            aria-label="Send message"
          >
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </div>
        <div className="mt-1.5 flex items-center justify-between px-1 text-[10px] text-muted-foreground">
          <span>Enter to send · Shift + Enter for a new line</span>
          <span className={cn(remaining < 100 && "font-bold text-ember-700")}>{remaining}</span>
        </div>
      </div>
    </div>
  );
}

export function ChatSidebar({
  members,
  currentUserId,
}: {
  members: Array<{ id: string; full_name: string; avatar_url: string | null; role?: string }>;
  currentUserId: string;
}) {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-white p-4 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-ink">In this pod</h3>
          <span className="text-[11px] font-semibold text-muted-foreground">
            {members.length}/{POD_CAPACITY}
          </span>
        </div>
        <div className="mt-3 space-y-2">
          {members.map((member) => (
            <div key={member.id} className="flex items-center gap-2.5">
              <UserAvatar name={member.full_name} src={member.avatar_url} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-ink">
                  {member.full_name}
                  {member.id === currentUserId ? " (you)" : ""}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {member.role === "owner" ? "Pod owner" : "Member"}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-arena-900 p-4 text-white">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-arena-300">
          Chat etiquette
        </p>
        <ul className="mt-2 space-y-2 text-[11px] leading-relaxed text-arena-100/80">
          <li>Ask specific doubts. paste the question number.</li>
          <li>Keep it kind. Everyone is preparing for the same exam.</li>
          <li>No spam, no unsolicited DMs, no sharing member content outside the pod.</li>
        </ul>
      </div>
    </div>
  );
}
