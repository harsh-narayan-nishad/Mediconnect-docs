"use client";

import React, { useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import CursorGrid from "@/components/ui/CursorGrid";
import { SocialButtons } from "@/components/Auth/SocialButtons";
import { BRAND_NAME } from "@/lib/brand";

/* Same look as the Pacewise sign-in screen: boxed fields, round ink button, split layout with a cursor-grid panel. */
const BOX = "block w-full rounded-lg border border-overlay/25 bg-transparent px-4 py-4 text-base text-ink outline-none transition-colors placeholder:text-ink-muted focus:border-ink";

/**
 * Sign-in for the docs. Only the accounts in lib/auth/users.ts exist; there is no sign-up. The password is checked
 * on the server (/api/auth/login), which sets an HttpOnly session cookie that middleware.ts verifies on every request.
 */
export function LoginCard() {
  const params = useSearchParams();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  /** After a successful sign-in: full navigation so the new cookie is sent with the very next request. Only same-site paths are allowed. */
  function goNext() {
    const next = params?.get("next") ?? "/";
    window.location.assign(next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/");
  }

  /** Google's button hands back a signed ID token; the server verifies it and checks the account is on the team list. */
  async function onGoogle(credential: string) {
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/google", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ credential }) });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? "Google sign-in failed.");
        return;
      }
      goNext();
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password }) });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? "Could not sign in.");
        return;
      }
      goNext();
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid h-screen h-dvh w-full grid-rows-[minmax(0,1fr)] overflow-hidden lg:grid-cols-[2fr_3fr]">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="flex h-full min-h-0 flex-col overflow-y-auto px-6 py-6 sm:px-12 sm:py-10 lg:px-[8vw]">
        <div className="my-auto">
          <div className="mb-3 font-display text-xl tracking-[-0.02em] text-ink-muted">{BRAND_NAME} docs</div>
          <h1 className="mb-10 font-display text-4xl leading-[1.08] tracking-[-0.03em] text-ink sm:text-5xl">Sign in to continue.</h1>
          <div className="w-full max-w-sm">
            <SocialButtons disabled={submitting} onGoogleToken={(t) => void onGoogle(t)} onUnavailable={(m) => setError(m)} />
            <form onSubmit={onSubmit} className="flex flex-col gap-4">
              <label className="block">
                <span className="sr-only">Username</span>
                <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Username" autoComplete="username" autoCapitalize="none" spellCheck={false} required className={BOX} />
              </label>
              <label className="block">
                <span className="sr-only">Password</span>
                <div className="relative">
                  <input value={password} onChange={(e) => setPassword(e.target.value)} type={visible ? "text" : "password"} placeholder="Password" autoComplete="current-password" required className={`${BOX} pr-10`} />
                  <button
                    type="button"
                    onClick={() => setVisible((v) => !v)}
                    onMouseDown={(e) => e.preventDefault()}
                    aria-label={visible ? "Hide password" : "Show password"}
                    aria-pressed={visible}
                    className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-ink-muted transition-colors hover:text-ink"
                  >
                    {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </label>

              {error && <p role="alert" className="text-sm text-accent-extreme">{error}</p>}

              <button type="submit" disabled={submitting} className="mt-1 inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-ink text-base font-medium text-canvas transition-colors duration-150 hover:bg-ink/90 disabled:pointer-events-none disabled:opacity-40">
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {submitting ? "Please wait…" : "Sign in"}
              </button>
              <p className="text-center text-sm text-ink-muted">Access is limited to the Mediconnect team.</p>
            </form>
          </div>
        </div>
        <p className="pt-6 text-xs text-ink-faint">&copy; {new Date().getFullYear()} {BRAND_NAME}</p>
      </motion.div>
      {/* The original gradient panel and cursor grid, with the Mediconnect doctors app sign-up logo (231px wide). */}
      <div className="auth-logo-panel relative hidden h-full select-none overflow-hidden lg:block" style={{ background: "radial-gradient(60% 55% at 12% 12%, #5f7a5c 0%, transparent 70%), radial-gradient(55% 50% at 92% 25%, #8da586 0%, transparent 70%), radial-gradient(70% 55% at 70% 85%, #b88a2e 0%, transparent 70%), radial-gradient(60% 60% at 30% 60%, #8f8333 0%, transparent 75%), #a99b57" }}>
        <CursorGrid cellSize={56} color="#ffffff" gridColor="#ffffff" highlight="area" gridStyle="lines" radius={140} holdTime={400} fadeDuration={800} fillOpacity={0.14} gridOpacity={0.07} maxOpacity={0.3} spotlight={0} hover={false} edgeFade={0} restBlocks={0.07} restLevel={0.8} clickPulse>
          <div className="flex h-full w-full items-center justify-center">
            <div className="flex max-w-xs flex-col items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/logo/auth-logo.svg" width={231} height={144} alt={BRAND_NAME} className="h-auto w-[231px]" />
            </div>
          </div>
        </CursorGrid>
      </div>
    </div>
  );
}
