"use client";

import React, { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { User, LogOut, ChevronDown, KeyRound } from "lucide-react";
import { ChangePasswordModal } from "@/components/shared/ChangePasswordModal";

export function AdminHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [showDropdown, setShowDropdown] = useState(false);
  const [showChangePwd, setShowChangePwd] = useState(false);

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
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-800 bg-[#05132d] px-6 text-white shadow-sm shrink-0">
      {/* Bên trái: Mã Module EOE */}
      <div className="flex items-center space-x-3">
        <span className="font-extrabold tracking-widest text-sm bg-gradient-to-r from-blue-400 to-indigo-300 bg-clip-text text-transparent">
          EOE
        </span>
      </div>

      {/* Bên phải: Ô tài khoản ADMIN theo đúng ảnh chụp thực tế */}
      <div className="relative">
        <button
          onClick={() => setShowDropdown(!showDropdown)}
          className="flex items-center space-x-2 px-3 py-1.5 rounded hover:bg-slate-800/80 transition-colors text-slate-200 hover:text-white"
        >
          <div className="w-6 h-6 rounded-full bg-slate-800 border border-slate-600 flex items-center justify-center text-[11px] font-bold text-slate-300">
            <User className="w-3.5 h-3.5" />
          </div>
          <span className="text-xs font-bold uppercase tracking-wider">ADMIN</span>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
        </button>

        {showDropdown && (
          <div className="absolute right-0 mt-2 w-48 rounded-lg bg-slate-900 border border-slate-800 shadow-xl py-1 z-50 text-xs">
            <div className="px-4 py-2 border-b border-slate-800">
              <p className="font-bold text-white">Quản trị viên</p>
              <p className="text-[11px] text-slate-400">admin@heineken.vn</p>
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
        )}
      </div>

      <ChangePasswordModal isOpen={showChangePwd} onClose={() => setShowChangePwd(false)} />
    </header>
  );
}
