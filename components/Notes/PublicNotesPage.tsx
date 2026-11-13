"use client";

import React from "react";
import Link from "next/link";
import { FileText } from "lucide-react";
import { NotesView } from "@/components/Notes/NotesView";
import { PublicShell } from "@/components/Notes/PublicShell";
import { BRAND_BLUE, BRAND_NAME } from "@/lib/brand";
import { docFolders, docUrl } from "@/lib/docs/library";
import { useDocsLang } from "@/lib/docs/lang";
import { ui } from "@/lib/docs/i18n";

/** The docs home: the Core CSE notes (how CN, OS, OOP and DBMS show up in Mediconnect), then every document. */
export function PublicNotesPage() {
  const lang = useDocsLang();
  const t = (k: Parameters<typeof ui>[1]) => ui(lang, k);
  return (
    <PublicShell>
      <h1 className="font-display text-[40px] leading-[1.1] tracking-[-0.035em] text-ink sm:text-5xl sm:leading-tight sm:tracking-[-0.03em]">{t("notesTitle")}.</h1>
      <p className="mb-8 mt-2 text-ink-muted">
        {lang === "hi" ? <>{t("notesIntro")} {BRAND_NAME}, ट्रेडऑफ़ के साथ।</> : <>How CN, OS, OOP and DBMS are used in {BRAND_NAME}, with the tradeoffs.</>}
      </p>
      <NotesView />

      <h2 className="mb-2 mt-20 font-display text-[34px] leading-[1.1] tracking-[-0.035em] text-ink sm:text-5xl sm:leading-tight sm:tracking-[-0.03em]">{t("documentsTitle")}.</h2>
      <p className="mb-8 text-ink-muted">{t("documentsIntro")}</p>
      <div className="space-y-6">
        {docFolders(lang).map((f) => (
          <section key={f.id || "root"} className="rounded-[32px] border border-overlay/10 bg-canvas-raised px-5 pb-5 pt-8 sm:px-10 sm:pt-10">
            <h3 className="font-display text-2xl leading-tight tracking-[-0.03em] text-ink sm:text-3xl">{f.label}</h3>
            <ul className="mt-4 divide-y divide-overlay/10">
              {f.docs.map((d) => (
                <li key={d.slug}>
                  <Link href={docUrl(d.slug)} className="flex items-center gap-3 py-3.5 text-base text-ink transition-colors hover:opacity-70">
                    <FileText className="h-4 w-4 shrink-0 text-ink-muted" />
                    <span className="min-w-0 flex-1">{d.title}</span>
                    <span className="shrink-0 text-sm" style={{ color: BRAND_BLUE }}>{t("read")}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </PublicShell>
  );
}
