import React from "react";
import type { Metadata } from "next";
import { AuthGuard } from "@/components/shared/AuthGuard";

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
      <div className="min-h-screen bg-[#dce9f8] flex justify-center selection:bg-purple-600 selection:text-white">
        {/* Mobile-first wrapper constrained to mobile container or responsive on mobile devices */}
        <div className="w-full max-w-md sm:max-w-lg min-h-screen bg-[#f4f8fd] shadow-2xl flex flex-col relative border-x border-slate-200">
          {children}
        </div>
      </div>
    </AuthGuard>
  );
}
