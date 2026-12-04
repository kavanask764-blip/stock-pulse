"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, CheckCheck, Loader2 } from "lucide-react";
import { apiFetch, withBasePath } from "@/lib/client";
import { useAuth } from "@/components/providers/AuthProvider";
import { timeAgo } from "@/lib/utils";
import type { Notification } from "@/types";
import { cn } from "@/lib/utils";

export function NotificationBell() {
  const { user } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const load = async () => {
    try {
      const data = await apiFetch<{ items: Notification[]; unread: number }>("/api/notifications?limit=12");
      setItems(data.items);
      setUnread(data.unread);
    } catch {
      /* polling fallback will retry */
    }
  };

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setLoading(true);
    void load().finally(() => {
      if (!cancelled) setLoading(false);
    });

    const interval = setInterval(() => {
      void load();
    }, 30000);

    let source: EventSource | null = null;
    try {
      source = new EventSource(withBasePath("/api/events"));
      const refresh = () => void load();
      source.addEventListener("notification", refresh);
      source.addEventListener("message", refresh);
      source.addEventListener("order", refresh);
    } catch {
      /* SSE unavailable, polling continues */
    }

    return () => {
      cancelled = true;
      clearInterval(interval);
      source?.close();
    };
  }, [user]);

  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  if (!user) return null;

  const markAll = async () => {
    try {
      await apiFetch("/api/notifications", { method: "PATCH", body: JSON.stringify({ all: true }) });
      setItems((current) => current.map((item) => ({ ...item, read: true })));
      setUnread(0);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="relative grid h-10 w-10 place-items-center rounded-xl text-forest transition hover:bg-mist"
        aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`}
        aria-expanded={open}
      >
        <Bell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white ring-2 ring-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            className="absolute right-0 mt-2 w-[min(92vw,22rem)] overflow-hidden rounded-2xl border border-forest/10 bg-white shadow-lift"
          >
            <div className="flex items-center justify-between border-b border-forest/10 px-4 py-3">
              <p className="font-display text-sm font-semibold text-forest">Notifications</p>
              {unread > 0 && (
                <button
                  type="button"
                  onClick={markAll}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-leaf hover:underline"
                >
                  <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                </button>
              )}
            </div>
            <div className="max-h-[22rem] overflow-y-auto">
              {loading && items.length === 0 ? (
                <div className="flex items-center justify-center py-10 text-ink/40">
                  <Loader2 className="h-5 w-5 animate-spin" />
                </div>
              ) : items.length === 0 ? (
                <p className="px-4 py-10 text-center text-sm text-ink/50">No notifications yet.</p>
              ) : (
                items.map((item) => (
                  <Link
                    key={item.id}
                    href={item.link || "/dashboard"}
                    onClick={() => {
                      setOpen(false);
                      if (!item.read) {
                        void apiFetch("/api/notifications", {
                          method: "PATCH",
                          body: JSON.stringify({ id: item.id })
                        }).catch(() => undefined);
                        setItems((current) =>
                          current.map((row) => (row.id === item.id ? { ...row, read: true } : row))
                        );
                        setUnread((value) => Math.max(0, value - 1));
                      }
                    }}
                    className={cn(
                      "flex gap-3 border-b border-forest/5 px-4 py-3 transition last:border-0 hover:bg-mist/40",
                      !item.read && "bg-mist/25"
                    )}
                  >
                    <span
                      className={cn(
                        "mt-1 h-2 w-2 shrink-0 rounded-full",
                        item.read ? "bg-forest/15" : "bg-leaf"
                      )}
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-forest">{item.title}</span>
                      <span className="mt-0.5 block text-xs leading-snug text-ink/60">{item.body}</span>
                      <span className="mt-1 block text-[10px] font-medium uppercase tracking-wide text-ink/35">
                        {timeAgo(item.createdAt)}
                      </span>
                    </span>
                  </Link>
                ))
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                router.push(user.role === "ADMIN" ? "/dashboard/admin" : `/dashboard/${user.role.toLowerCase()}`);
              }}
              className="block w-full border-t border-forest/10 bg-canvas/60 px-4 py-2.5 text-center text-xs font-semibold text-forest transition hover:bg-mist"
            >
              Open dashboard
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
