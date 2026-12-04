"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Leaf, Lock, Mail, ShieldCheck, Sprout } from "lucide-react";
import { Button, Field, Input } from "@/components/ui";
import { Logo } from "@/components/layout/Logo";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { apiFetch, formatApiError } from "@/lib/client";
import { ROLE_HOME, type Role } from "@/lib/constants";
import { SmartImage } from "@/components/ui/SmartImage";

const DEMOS = [
  { label: "Farmer", email: "farmer@cropconnect.in", password: "Farmer@123" },
  { label: "Buyer", email: "buyer@cropconnect.in", password: "Buyer@123" },
  { label: "Transport", email: "transport@cropconnect.in", password: "Transport@123" },
  { label: "Storage", email: "storage@cropconnect.in", password: "Storage@123" },
  { label: "Admin", email: "admin@cropconnect.in", password: "Admin@123" }
];

export function LoginClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refresh } = useAuth();
  const { success, error: toastError } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setBusy(true);
    try {
      const data = await apiFetch<{ user: { name: string; role: Role }; redirectTo: string }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password })
      });
      await refresh();
      success(`Welcome back, ${data.user.name.split(" ")[0]}.`);
      const next = searchParams.get("next");
      router.push(next || data.redirectTo || ROLE_HOME[data.user.role] || "/");
      router.refresh();
    } catch (err) {
      const message = formatApiError(err);
      setFormError(message);
      toastError(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-[calc(100vh-7rem)] lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-forest lg:block">
        <SmartImage
          src="/assets/people/story-1.jpg"
          alt="Indian farmer holding harvested crops"
          className="absolute inset-0 h-full w-full object-cover opacity-70"
          eager
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0c2416] via-[#0c2416]/60 to-transparent" />
        <div className="relative flex h-full flex-col justify-between p-10 text-white">
          <Logo light />
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-harvest">Direct. Fair. Transparent.</p>
            <h2 className="mt-3 max-w-md font-display text-3xl font-semibold leading-tight text-white">
              One account for the whole harvest journey.
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-white/65">
              Negotiate price offers, confirm an order, chat, share a live location only when you choose, and arrange
              transport or storage — from the same dashboard.
            </p>
            <div className="mt-6 space-y-2 text-xs text-white/55">
              <p className="flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5 text-harvest" /> Password hashed with bcrypt; httpOnly session cookie.</p>
              <p className="flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5 text-harvest" /> Phone only revealed after an offer is accepted.</p>
              <p className="flex items-center gap-2"><Leaf className="h-3.5 w-3.5 text-harvest" /> Sample prices are always labelled.</p>
            </div>
          </div>
          <p className="text-[10px] text-white/35">Demonstration project · CropConnect</p>
        </div>
      </div>

      <div className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <div className="lg:hidden">
            <Logo />
          </div>
          <div className="mt-6 lg:mt-0">
            <p className="eyebrow mb-2">Welcome back</p>
            <h1 className="font-display text-3xl font-semibold text-forest">Sign in to CropConnect</h1>
            <p className="mt-2 text-sm text-ink/55">
              Use your email and password. New here?{" "}
              <Link href="/register" className="link-underline">Create an account</Link>
            </p>
          </div>

          <form onSubmit={submit} className="mt-7 space-y-4">
            <Field label="Email address" htmlFor="login-email" required>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-forest/35" />
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  className="pl-9"
                  required
                />
              </div>
            </Field>
            <Field label="Password" htmlFor="login-password" required>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-forest/35" />
                <Input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Your password"
                  className="pl-9 pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-md text-ink/40 hover:bg-mist"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </Field>

            {formError && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{formError}</p>
            )}

            <Button type="submit" full size="lg" loading={busy}>
              Sign in <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <div className="mt-6 rounded-2xl border border-forest/10 bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-forest">
                <Sprout className="h-3.5 w-3.5 text-leaf" /> Demo accounts
              </p>
              <span className="text-[9px] uppercase tracking-wide text-ink/35">One tap to fill</span>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {DEMOS.map((demo) => (
                <button
                  key={demo.email}
                  type="button"
                  onClick={() => {
                    setEmail(demo.email);
                    setPassword(demo.password);
                    setFormError(null);
                  }}
                  className="rounded-lg border border-forest/10 bg-canvas px-2 py-1.5 text-[10px] font-semibold text-forest transition hover:border-leaf/40 hover:bg-mist"
                >
                  {demo.label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[10px] leading-relaxed text-ink/40">
              Demo accounts use a non-dialable placeholder phone number. Register a real account to test calling and
              live location.
            </p>
          </div>

          <p className="mt-5 text-center text-xs text-ink/45">
            By signing in you agree to use sample market data responsibly.{" "}
            <Link href="/about#data" className="font-semibold text-leaf hover:underline">Data policy</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
