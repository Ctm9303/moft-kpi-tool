"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Star,
  Filter,
  Search,
  LogOut,
  Download,
  KeyRound,
  X,
} from "lucide-react";
import { useHeiviewFilter } from "@/context/HeiviewFilterContext";
import { ExportFilterModal } from "@/components/shared/ExportFilterModal";
import { ChangePasswordModal } from "@/components/shared/ChangePasswordModal";

export function HeiviewHeader() {
  const router = useRouter();
  const { isFilterOpen, setIsFilterOpen, searchTerm, setSearchTerm, hasActiveFilters } = useHeiviewFilter();
  const [isExportKpiOpen, setIsExportKpiOpen] = useState(false);
  const [isChangePwdOpen, setIsChangePwdOpen] = useState(false);
  const [userName, setUserName] = useState("Client");
  const [userRole, setUserRole] = useState("CLIENT");

  useEffect(() => {
    try {
      const raw = localStorage.getItem("smollan_user");
      const role = localStorage.getItem("smollan_role");
      if (raw) {
        const parsed = JSON.parse(raw);
        setUserName(parsed?.full_name || parsed?.username || "Client");
      }
      if (role) setUserRole(role);
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("smollan_token");
    localStorage.removeItem("smollan_user");
    localStorage.removeItem("smollan_role");
    router.push("/login");
  };

  return (
    <header className="sticky top-0 z-30 bg-gradient-to-r from-[#020c1f] via-[#061a38] to-[#042419] text-white border-b border-emerald-500/20 shadow-lg backdrop-blur-md">
      {/* Subtle Heineken accent line */}
      <div className="h-[3px] w-full bg-gradient-to-r from-[#00702a] via-[#00a844] to-[#e31837]" />

      <div className="max-w-[1600px] mx-auto flex flex-col lg:flex-row lg:items-center justify-between px-4 sm:px-6 py-3 gap-3">
        {/* Left Brand */}
        <div className="flex items-center justify-between lg:justify-start gap-3">
          <Link href="/heiview/dashboard" className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#008233] to-[#004d1f] border border-emerald-400/30 flex items-center justify-center shadow-md shadow-emerald-950/50 group-hover:scale-105 transition-transform">
              <Star className="w-5 h-5 fill-[#e31837] text-[#e31837] drop-shadow-xs" />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="font-black text-base tracking-[0.14em] text-white leading-none">
                  HEINEKEN
                </span>
                <span className="text-emerald-400 font-bold text-sm leading-none">HeiView</span>
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-[10px] font-bold text-emerald-300 tracking-wide">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  LIVE
                </span>
              </div>
              <span className="text-[11px] text-slate-400 font-medium mt-0.5">
                Realtime Merchandising Report • Powered by Smollan
              </span>
            </div>
          </Link>
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 w-full lg:w-auto">
          {/* Search input */}
          <div className="relative w-full sm:w-auto sm:flex-initial">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm mã CH, tên cửa hàng, địa chỉ..."
              className="w-full sm:w-60 lg:w-64 pl-9 pr-8 py-2 text-xs rounded-xl bg-white/10 text-white placeholder-slate-400 border border-white/15 focus:bg-white focus:text-slate-900 focus:placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/60 transition-all font-medium"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                title="Xóa từ khóa"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between sm:justify-start gap-2 w-full sm:w-auto">
            <div className="flex items-center gap-2">
              {/* Filter button */}
              <button
                type="button"
                onClick={() => setIsFilterOpen(!isFilterOpen)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
                  hasActiveFilters
                    ? "bg-emerald-500 text-white border-emerald-400 shadow-md shadow-emerald-900/40"
                    : "bg-white/10 text-slate-100 border-white/15 hover:bg-white/20"
                }`}
              >
                <Filter className="w-3.5 h-3.5" />
                <span>Bộ lọc</span>
                {hasActiveFilters && (
                  <span className="w-2 h-2 rounded-full bg-amber-300 animate-pulse" />
                )}
              </button>

              {/* Export KPI */}
              <button
                type="button"
                onClick={() => setIsExportKpiOpen(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-[#008a36] to-[#00a844] hover:from-[#00702a] hover:to-[#008a36] text-white transition-all shadow-md shadow-emerald-950/40 cursor-pointer border border-emerald-400/30"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Xuất KPI</span>
              </button>
            </div>

            {/* User pill */}
            <div className="flex items-center gap-1.5 pl-2 ml-0.5 border-l border-white/15">
              <div className="hidden md:flex items-center gap-2 pr-1">
                <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-emerald-500 to-teal-400 text-[#021226] font-black text-[11px] flex items-center justify-center shadow-xs">
                  {userName.charAt(0).toUpperCase()}
                </div>
                <div className="flex flex-col leading-tight">
                  <span className="text-xs font-bold text-white max-w-[110px] truncate">{userName}</span>
                  <span className="text-[10px] text-emerald-300/90 font-semibold">{userRole}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsChangePwdOpen(true)}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/15 text-amber-300 hover:text-amber-200 transition-colors cursor-pointer"
                title="Đổi mật khẩu cá nhân"
              >
                <KeyRound className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="p-2 rounded-xl bg-white/5 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 transition-colors cursor-pointer"
                title="Đăng xuất"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <ExportFilterModal
        isOpen={isExportKpiOpen}
        onClose={() => setIsExportKpiOpen(false)}
        title="Xuất Báo cáo KPI Tổng hợp (HeiView)"
        endpoint="/portal-audits/export-kpi"
        fallbackFilename="BaoCao_KPI_TongHop.csv"
      />
      <ChangePasswordModal isOpen={isChangePwdOpen} onClose={() => setIsChangePwdOpen(false)} />
    </header>
  );
}
