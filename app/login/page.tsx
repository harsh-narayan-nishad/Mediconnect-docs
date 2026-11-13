import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginCard } from "@/components/Auth/LoginCard";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen w-full bg-canvas" />}>
      <LoginCard />
    </Suspense>
  );
}
