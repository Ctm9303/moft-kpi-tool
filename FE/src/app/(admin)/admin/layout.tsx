"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { AdminSidebar } from "@/components/layout/AdminSidebar";
import { AdminHeader } from "@/components/layout/AdminHeader";
import { AuthGuard } from "@/components/shared/AuthGuard";
import { cn } from "@/lib/utils";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // If on login page, don't show sidebar and header
  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  const isTaskDetail =
    pathname.startsWith("/admin/tasks/hvn-eoe/") &&
    pathname !== "/admin/tasks/hvn-eoe";

  return (
    <AuthGuard allowedRoles={["ADMIN", "AUDITOR"]}>
      <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-slate-950 font-sans">
        <AdminSidebar />
        <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden relative">
          <AdminHeader />
          <main
            className={cn(
              "flex-1 overflow-y-auto relative",
              isTaskDetail ? "p-0" : "p-6 md:p-8"
            )}
          >
            {children}
          </main>
        </div>
      </div>
    </AuthGuard>
  );
}
