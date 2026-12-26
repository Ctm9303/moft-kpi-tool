"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { HeiviewHeader } from "@/components/layout/HeiviewHeader";
import { HeiviewFilterProvider } from "@/context/HeiviewFilterContext";
import { HeiviewFilterDrawer } from "@/components/heiview/HeiviewFilterDrawer";
import { AuthGuard } from "@/components/shared/AuthGuard";

export default function HeiviewLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // If on login page, don't show the header
  if (pathname === "/heiview/login") {
    return <>{children}</>;
  }

  return (
    <AuthGuard allowedRoles={["CLIENT", "ADMIN", "KAS", "AUDITOR"]}>
      <HeiviewFilterProvider>
        <div className="min-h-screen bg-[#f4f7f6] text-slate-900 flex flex-col font-sans selection:bg-[#00702a] selection:text-white relative">
          <HeiviewHeader />
          <HeiviewFilterDrawer />
          <main className="flex-1 w-full">{children}</main>
          <footer className="border-t border-slate-200/80 bg-white/90 backdrop-blur-sm py-3.5 px-6 text-center text-xs text-slate-500 flex flex-wrap items-center justify-center gap-4">
            <span className="font-medium">HeiView Realtime Report © 2026 Heineken Vietnam • Smollan Vietnam Operations</span>
            <Link href="/privacy-faq" className="text-emerald-700 hover:text-emerald-900 hover:underline font-semibold">
              Chính sách bảo mật &amp; FAQ
            </Link>
          </footer>
        </div>
      </HeiviewFilterProvider>
    </AuthGuard>
  );
}
