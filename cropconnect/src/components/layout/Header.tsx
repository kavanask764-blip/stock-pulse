"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Globe, Menu, Sprout, X } from "lucide-react";
import { Logo } from "./Logo";
import { NotificationBell } from "./NotificationBell";
import { UserMenu } from "./UserMenu";
import { Button } from "@/components/ui";
import { useAuth } from "@/components/providers/AuthProvider";
import { useLanguage, type Language } from "@/components/providers/LanguageProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { cn } from "@/lib/utils";

const LANGUAGES: Array<{ value: Language; label: string }> = [
  { value: "en", label: "English" },
  { value: "kn", label: "ಕನ್ನಡ" },
  { value: "hi", label: "हिन्दी" }
];

export function Header() {
  const pathname = usePathname();
  const { user, loading } = useAuth();
  const { t, language, setLanguage, note } = useLanguage();
  const { toast } = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const nav = [
    { href: "/marketplace", label: t("marketplace") },
    { href: "/market-prices", label: t("prices") },
    { href: "/transport", label: t("transport") },
    { href: "/storage", label: t("storage") },
    { href: "/about", label: t("about") }
  ];

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-50">
      <div className="bg-forest text-white">
        <div className="container-page flex h-9 items-center justify-between gap-4 text-[11px]">
          <p className="flex items-center gap-2 truncate text-white/80">
            <Sprout className="h-3.5 w-3.5 shrink-0 text-harvest" />
            <span className="truncate">Direct farmer-to-buyer trade · Market prices shown as clearly-labelled sample data</span>
          </p>
          <label className="flex shrink-0 items-center gap-1.5 text-white/75">
            <Globe className="h-3.5 w-3.5" />
            <span className="sr-only">Language</span>
            <select
              value={language}
              onChange={(event) => {
                setLanguage(event.target.value as Language);
                toast(note, "info");
              }}
              className="cursor-pointer rounded-md border border-white/20 bg-forest px-1.5 py-0.5 text-[11px] text-white outline-none transition hover:border-white/40"
            >
              {LANGUAGES.map((item) => (
                <option key={item.value} value={item.value} className="bg-white text-ink">
                  {item.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="border-b border-forest/10 bg-white/90 shadow-[0_2px_18px_-12px_rgba(23,77,43,0.35)] backdrop-blur-xl">
        <div className="container-page flex h-[68px] items-center justify-between gap-4">
          <Logo />

          <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Main navigation">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative rounded-lg px-3 py-2 text-sm font-medium transition",
                  isActive(item.href) ? "text-forest" : "text-ink/65 hover:bg-mist/60 hover:text-forest"
                )}
              >
                {item.label}
                {isActive(item.href) && (
                  <motion.span
                    layoutId="nav-underline"
                    className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-leaf"
                  />
                )}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {!loading && !user && (
              <>
                <Button href="/login" variant="ghost" size="sm" className="hidden sm:inline-flex">
                  {t("signIn")}
                </Button>
                <Button href="/register" size="sm" className="hidden sm:inline-flex">
                  {t("register")}
                </Button>
              </>
            )}
            {!loading && user && (
              <>
                <NotificationBell />
                <UserMenu />
              </>
            )}
            {loading && <div className="hidden h-9 w-24 skeleton sm:block" />}
            <button
              type="button"
              className="grid h-10 w-10 place-items-center rounded-xl text-forest transition hover:bg-mist lg:hidden"
              onClick={() => setMobileOpen((value) => !value)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden border-b border-forest/10 bg-white shadow-card lg:hidden"
          >
            <div className="container-page space-y-1 py-4">
              {nav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "block rounded-xl px-3 py-2.5 text-sm font-medium",
                    isActive(item.href) ? "bg-mist text-forest" : "text-ink/70 hover:bg-mist/50"
                  )}
                >
                  {item.label}
                </Link>
              ))}
              <div className="divider my-2" />
              {user ? (
                <>
                  <Link href="/dashboard" className="block rounded-xl px-3 py-2.5 text-sm font-medium text-ink/70 hover:bg-mist/50">
                    {t("dashboard")}
                  </Link>
                  <Link href="/dashboard" className="sr-only">
                    Open dashboard
                  </Link>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Button href="/login" variant="secondary" size="sm">
                    {t("signIn")}
                  </Button>
                  <Button href="/register" size="sm">
                    {t("register")}
                  </Button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
