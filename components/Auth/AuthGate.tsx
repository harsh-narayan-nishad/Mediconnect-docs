"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { getSession } from "@/lib/auth/users";

/**
 * Front-end sign-in gate (replaces the old server middleware). Every page except /login needs a session in this
 * browser (lib/auth/users.ts); without one it goes to /login?next=…. A signed-in visit to /login goes home.
 * Nothing is shown until the check has run, so the docs never flash before the redirect.
 */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    const signedIn = !!getSession();
    if (pathname === "/login") {
      if (signedIn) window.location.replace("/");
      else setAllowed(true);
      return;
    }
    if (signedIn) {
      setAllowed(true);
      return;
    }
    setAllowed(false);
    const here = window.location.pathname + window.location.search + window.location.hash;
    window.location.replace(here === "/" ? "/login" : `/login?next=${encodeURIComponent(here)}`);
  }, [pathname]);

  return allowed ? <>{children}</> : <div className="min-h-screen w-full bg-canvas" />;
}
