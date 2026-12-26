"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import { ShieldAlert } from "lucide-react";

interface AuthGuardProps {
  allowedRoles: string[]; // e.g. ["ADMIN", "AUDITOR"] or ["KAS", "ADMIN", "AUDITOR"] or ["CLIENT", "ADMIN", "KAS"]
  children: React.ReactNode;
  idleTimeoutMinutes?: number; // Default 30 minutes
}

export function AuthGuard({
  allowedRoles,
  children,
  idleTimeoutMinutes = 30,
}: AuthGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [status, setStatus] = useState<"CHECKING" | "AUTHORIZED" | "DENIED">("CHECKING");

  const forceLogout = useCallback(
    (reason?: string) => {
      if (typeof window === "undefined") return;
      localStorage.removeItem("smollan_token");
      localStorage.removeItem("smollan_user");
      localStorage.removeItem("smollan_role");
      localStorage.removeItem("token");
      localStorage.removeItem("auth");
      const q = reason ? `?reason=${encodeURIComponent(reason)}` : "";
      router.replace(`/login${q}`);
    },
    [router]
  );

  // 1. Kiểm tra đăng nhập & phân quyền Role (Security #6, #7, #13)
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (pathname.endsWith("/login")) {
      setStatus("AUTHORIZED");
      return;
    }

    const token = localStorage.getItem("smollan_token");
    const role = (localStorage.getItem("smollan_role") || "").toUpperCase();

    if (!token || !role) {
      setStatus("DENIED");
      router.replace("/login");
      return;
    }

    const normalizedAllowed = allowedRoles.map((r) => r.toUpperCase());
    if (!normalizedAllowed.includes(role)) {
      setStatus("DENIED");
      if (role === "CLIENT") {
        router.replace("/heiview/dashboard");
      } else if (role === "KAS") {
        router.replace("/portal");
      } else {
        router.replace("/admin/dashboard");
      }
      return;
    }

    setStatus("AUTHORIZED");
  }, [pathname, allowedRoles, router]);

  // 2. Tự động đăng xuất khi hết thời gian chờ không thao tác (Functional #12 & Security #6)
  useEffect(() => {
    if (status !== "AUTHORIZED" || typeof window === "undefined") return;

    const timeoutMs = idleTimeoutMinutes * 60 * 1000;
    let timer = setTimeout(() => forceLogout("session_timeout"), timeoutMs);

    const resetTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(() => forceLogout("session_timeout"), timeoutMs);
    };

    const events = ["mousemove", "keydown", "click", "scroll", "touchstart"];
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));

    // 3. Ngăn thao tác Xem mã nguồn (Ctrl+U) & chuột phải bảo vệ giao diện (Security #8)
    const preventViewSource = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "u") {
        e.preventDefault();
      }
    };
    const preventContextMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      e.preventDefault();
    };

    window.addEventListener("keydown", preventViewSource);
    window.addEventListener("contextmenu", preventContextMenu);

    return () => {
      clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
      window.removeEventListener("keydown", preventViewSource);
      window.removeEventListener("contextmenu", preventContextMenu);
    };
  }, [status, idleTimeoutMinutes, forceLogout]);

  if (status === "CHECKING") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 text-xs font-semibold">
        Đang xác thực phiên làm việc...
      </div>
    );
  }

  if (status === "DENIED") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-700 p-6 text-center space-y-3">
        <ShieldAlert className="w-10 h-10 text-rose-600" />
        <h2 className="text-base font-extrabold text-slate-900">Không có quyền truy cập</h2>
        <p className="text-xs text-slate-500 max-w-sm">
          Phiên làm việc chưa hợp lệ hoặc tài khoản của bạn không được cấp quyền truy cập khu vực này. Đang chuyển hướng...
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
