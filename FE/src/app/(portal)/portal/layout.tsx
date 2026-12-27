import React from "react";
import type { Metadata } from "next";
import { AuthGuard } from "@/components/shared/AuthGuard";
import { OfflineSyncBanner } from "@/components/portal/OfflineSyncBanner";

export const metadata: Metadata = {
  title: "Cổng Tác Vụ Đi Tuyến (Portal KAS / Auditor) - Smollan MOFT",
  description: "Giao diện Portal dành cho KAS và Giám sát viên / Nhân viên MER thực hiện tác vụ kiểm tra cửa hàng.",
};

export default function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard allowedRoles={["KAS", "ADMIN", "AUDITOR", "MER"]}>
      <div className="min-h-[100dvh] bg-slate-100 sm:bg-[#dce9f8] flex justify-center selection:bg-emerald-600 selection:text-white">
        {/* Responsive mobile-first container: full width on phone, centered app card on tablet/desktop */}
        <div className="w-full sm:max-w-lg md:max-w-2xl min-h-[100dvh] bg-[#f4f8fd] sm:shadow-2xl flex flex-col relative sm:border-x border-slate-200">
          <OfflineSyncBanner />
          {children}
        </div>
      </div>
    </AuthGuard>
  );
}
