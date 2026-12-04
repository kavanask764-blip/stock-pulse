"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, LayoutDashboard, LogOut, Store } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { Avatar } from "@/components/ui";
import { ROLE_HOME, ROLE_LABELS, type Role } from "@/lib/constants";

export function UserMenu() {
  const { user, logout } = useAuth();
  const { success } = useToast();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  if (!user) return null;

  const home = ROLE_HOME[user.role as Role] ?? "/dashboard";

  const signOut = async () => {
    setBusy(true);
    await logout();
    setBusy(false);
    setOpen(false);
    success("You have been signed out.");
    router.push("/");
    router.refresh();
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-2 rounded-xl py-1 pl-1 pr-1.5 transition hover:bg-mist sm:pr-2"
        aria-expanded={open}
        aria-label="Account menu"
      >
        <Avatar name={user.name} src={user.avatarUrl} size="sm" />
        <span className="hidden text-left sm:block">
          <span className="block max-w-[9rem] truncate text-xs font-semibold leading-tight text-forest">
            {user.name}
          </span>
          <span className="block text-[10px] leading-tight text-ink/45">
            {ROLE_LABELS[user.role as Role] ?? user.role}
          </span>
        </span>
        <ChevronDown className="hidden h-3.5 w-3.5 text-ink/40 sm:block" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-forest/10 bg-white shadow-lift"
          >
            <div className="border-b border-forest/10 px-4 py-3">
              <p className="truncate text-sm font-semibold text-forest">{user.name}</p>
              <p className="truncate text-xs text-ink/50">{user.email}</p>
              <p className="mt-1 inline-flex rounded-full bg-mist px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-forest">
                {ROLE_LABELS[user.role as Role] ?? user.role}
              </p>
            </div>
            <div className="p-1.5">
              <Link
                href={home}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-ink/75 transition hover:bg-mist/60 hover:text-forest"
              >
                <LayoutDashboard className="h-4 w-4" /> Dashboard
              </Link>
              <Link
                href="/marketplace"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-ink/75 transition hover:bg-mist/60 hover:text-forest"
              >
                <Store className="h-4 w-4" /> Marketplace
              </Link>
              <button
                type="button"
                onClick={signOut}
                disabled={busy}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-red-600 transition hover:bg-red-50 disabled:opacity-60"
              >
                <LogOut className="h-4 w-4" /> {busy ? "Signing out…" : "Sign out"}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
