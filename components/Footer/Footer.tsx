"use client";

import React from "react";
import { Check, ExternalLink, Share2 } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { APP_URL, BRAND_NAME } from "@/lib/brand";
import { docsFooterColumns } from "@/lib/docs/library";

/** Footer of the docs: link columns into the docs, round action icons, legal row and the big faded wordmark. */
export function Footer() {
  const [copied, setCopied] = React.useState(false);
  const pathname = usePathname();
  const columns = docsFooterColumns();
  if (pathname === "/login") return null; // the sign-in screen shows nothing from the docs

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable: nothing to do */
    }
  }

  const round = "flex h-12 w-12 items-center justify-center rounded-full bg-overlay/[0.08] text-ink-muted transition-colors hover:bg-overlay/[0.14] hover:text-ink";

  return (
    <footer className="relative overflow-hidden border-t border-overlay/10 bg-canvas-raised transition-colors">
      <div className="mx-auto max-w-6xl px-6 pt-16 sm:px-8">
        <div className="grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-5">
          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <div className="mb-6 text-sm text-ink-muted">{col.title}</div>
              <ul className="space-y-4">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-lg text-ink transition-colors hover:text-ink-muted">{l.label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          <div className="md:text-right">
            <div className="mb-6 text-sm text-ink-muted">Quick actions</div>
            <div className="flex gap-3 md:justify-end">
              <a href={APP_URL} target="_blank" rel="noopener noreferrer" aria-label={`Open ${BRAND_NAME}`} title={`Open ${BRAND_NAME}`} className={round}><ExternalLink className="h-5 w-5" /></a>
              <button onClick={copyLink} aria-label="Copy link to this page" title={copied ? "Link copied" : "Copy link"} className={round}>
                {copied ? <Check className="h-5 w-5" /> : <Share2 className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>

        <div className="mt-24 flex flex-col gap-3 text-base text-ink-muted sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} {BRAND_NAME}. All rights reserved.</span>
          <span>Find a doctor. Book a slot. Own your records.</span>
        </div>
      </div>

      {/* Big wordmark that melts into an accent gradient at the bottom edge. */}
      <div aria-hidden className="pointer-events-none relative mt-6 select-none">
        <div className="whitespace-nowrap text-center font-display text-[13vw] !font-black uppercase leading-[0.8] tracking-[-0.05em] text-ink/[0.07] sm:text-[12vw]">
          {BRAND_NAME}
        </div>
        <div className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-b from-transparent to-accent-slow/40" />
      </div>
    </footer>
  );
}
