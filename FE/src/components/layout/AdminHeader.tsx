"use client";

import React, { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { User, LogOut, ChevronDown, KeyRound, Menu } from "lucide-react";
import { ChangePasswordModal } from "@/components/shared/ChangePasswordModal";

interface AdminHeaderProps {
  onOpenMobileMenu?: () => void;
}

export function AdminHeader({ onOpenMobileMenu }: AdminHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [showDropdown, setShowDropdown] = useState(false);
  const [showChangePwd, setShowChangePwd] = useState(false);
  const [userName, setUserName] = useState("Quản trị viên");
  const [userRole, setUserRole] = useState("ADMIN");
  const [userEmail, setUserEmail] = useState("admin@heineken.vn");

  useEffect(() => {
    try {
      const raw = localStorage.getItem("smollan_user");
      const r = localStorage.getItem("smollan_role");
      if (raw) {
        const u = JSON.parse(raw);
        setUserName(u?.full_name || u?.username || "Quản trị viên");
        if (u?.email) setUserEmail(u.email);
      }
      if (r) setUserRole(r);
    } catch {
      // ignore
    }
  }, []);

  // Trang chi tiết tác vụ có thanh header ngữ cảnh riêng (có nút LƯU LẠI) nên ẩn header chung
  const isTaskDetail =
    pathname.startsWith("/admin/tasks/hvn-eoe/") &&
    pathname !== "/admin/tasks/hvn-eoe";

  if (isTaskDetail) {
    return null;
  }

  const handleLogout = () => {
    localStorage.removeItem("smollan_token");
    localStorage.removeItem("smollan_user");
    localStorage.removeItem("smollan_role");
    localStorage.removeItem("token");
    localStorage.removeItem("auth");
    router.replace("/login");
  };

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-800 bg-[#05132d] px-3 sm:px-6 text-white shadow-sm shrink-0">
      {/* Bên trái: Nút Hamburger (Mobile/Tablet) + Mã Module EOE */}
      <div className="flex items-center space-x-2.5 sm:space-x-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 -ml-1 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          aria-label="Mở menu quản trị"
        >
          <Menu className="w-5 h-5" />
        </button>
        <span className="font-extrabold tracking-widest text-sm bg-gradient-to-r from-blue-400 to-indigo-300 bg-clip-text text-transparent">
          SMOLLAN EOE
        </span>
      </div>

      {/* Bên phải: Ô tài khoản */}
      <div className="relative">
        <button
          onClick={() => setShowDropdown(!showDropdown)}
          className="flex items-center space-x-2 px-2.5 sm:px-3 py-1.5 rounded-lg hover:bg-slate-800/80 transition-colors text-slate-200 hover:text-white cursor-pointer"
        >
          <div className="w-6 h-6 rounded-full bg-slate-800 border border-slate-600 flex items-center justify-center text-[11px] font-bold text-slate-300">
            <User className="w-3.5 h-3.5" />
          </div>
          <span className="text-xs font-bold uppercase tracking-wider max-w-[100px] sm:max-w-[160px] truncate">
            {userRole}
          </span>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
        </button>

        {showDropdown && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setShowDropdown(false)} />
            <div className="absolute right-0 mt-2 w-52 rounded-xl bg-slate-900 border border-slate-800 shadow-xl py-1 z-50 text-xs">
              <div className="px-4 py-2.5 border-b border-slate-800">
                <p className="font-bold text-white truncate">{userName}</p>
                <p className="text-[11px] text-slate-400 truncate">{userEmail}</p>
              </div>
              <button
                onClick={() => {
                  setShowDropdown(false);
                  setShowChangePwd(true);
                }}
                className="w-full text-left px-4 py-2 text-slate-200 hover:bg-slate-800 flex items-center gap-2 transition-colors cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                <span>Đổi mật khẩu</span>
              </button>
              <button
                onClick={handleLogout}
                className="w-full text-left px-4 py-2 text-rose-400 hover:bg-slate-800 flex items-center gap-2 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Đăng xuất</span>
              </button>
            </div>
          </>
        )}
      </div>

      <ChangePasswordModal isOpen={showChangePwd} onClose={() => setShowChangePwd(false)} />
    </header>
  );
}
