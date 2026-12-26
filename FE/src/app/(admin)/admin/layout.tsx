"use client";

import React, { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { AdminSidebar } from "@/components/layout/AdminSidebar";
import { AdminHeader } from "@/components/layout/AdminHeader";
import { AuthGuard } from "@/components/shared/AuthGuard";
import { cn } from "@/lib/utils";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Tự đóng menu mobile mỗi khi chuyển trang
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // If on login page, don't show sidebar and header
  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  const isTaskDetail =
    pathname.startsWith("/admin/tasks/hvn-eoe/") &&
    pathname !== "/admin/tasks/hvn-eoe";

  return (
    <AuthGuard allowedRoles={["ADMIN", "AUDITOR"]}>
      <div className="flex h-[100dvh] overflow-hidden bg-slate-50 dark:bg-slate-950 font-sans">
        <AdminSidebar
          isMobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />
        <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden relative">
          <AdminHeader onOpenMobileMenu={() => setMobileMenuOpen(true)} />
          <main
            className={cn(
              "flex-1 overflow-y-auto relative",
              isTaskDetail ? "p-0" : "p-3 sm:p-5 lg:p-8"
            )}
          >
            {children}
          </main>
        </div>
      </div>
    </AuthGuard>
  );
}
