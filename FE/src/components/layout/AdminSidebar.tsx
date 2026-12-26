"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  ClipboardList,
  Store,
  Sparkles,
  CalendarCheck,
  Lock,
  Sliders,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Layers,
  Package,
  Target,
  Users,
  Clock,
  ShieldAlert,
  HelpCircle,
} from "lucide-react";

const NAV_ITEMS = [
  {
    group: "ĐIỀU HÀNH & GIÁM SÁT",
    items: [
      { label: "Tổng quan điều hành", href: "/admin/dashboard", icon: LayoutDashboard },
      { label: "Tác vụ khảo sát (HVN EOE)", href: "/admin/tasks/hvn-eoe", icon: ClipboardList },
    ],
  },
  {
    group: "DANH MỤC & NHÂN SỰ",
    items: [
      {
        label: "Danh sách Nhân viên",
        href: "/admin/staffs",
        icon: Users,
        subItems: [
          { label: "Danh sách nhân viên", href: "/admin/staffs" },
          { label: "Bảng chấm công (GPS)", href: "/admin/attendances" },
          { label: "Cửa hàng làm việc", href: "/admin/staffs/stores" },
          { label: "Chức vụ làm việc", href: "/admin/staffs/positions" },
          { label: "Tổ chức", href: "/admin/staffs/organization" },
        ],
      },
      { label: "Bảng chấm công (GPS)", href: "/admin/attendances", icon: Clock },
      {
        label: "Danh mục Cửa hàng",
        href: "/admin/outlets",
        icon: Store,
        subItems: [
          { label: "Danh mục Cửa hàng", href: "/admin/outlets" },
          { label: "Chuẩn hóa Outlet List", href: "/admin/outlets/cleaner" },
        ],
      },
      { label: "Sản phẩm (Price Com)", href: "/admin/products", icon: Package },
      { label: "Quản lý Target (KPI)", href: "/admin/targets", icon: Target },
      { label: "Kế hoạch ToVisit (Greedy)", href: "/admin/tovisit", icon: CalendarCheck },
    ],
  },
  {
    group: "HỆ THỐNG",
    items: [
      { label: "Cấu hình bộ câu hỏi", href: "/admin/settings/questions", icon: Sliders },
      { label: "Nhật ký hệ thống (Audit Log)", href: "/admin/audit-logs", icon: ShieldAlert },
      { label: "Chính sách bảo mật & FAQ", href: "/privacy-faq", icon: HelpCircle },
    ],
  },
];

export function AdminSidebar() {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [role, setRole] = useState<string>("");

  React.useEffect(() => {
    setRole(localStorage.getItem("smollan_role") || "");
  }, []);

  const navItems = React.useMemo(() => {
    if (role !== "AUDITOR") return NAV_ITEMS;
    return [
      NAV_ITEMS[0],
      {
        group: "DANH MỤC & NHÂN SỰ",
        items: [
          NAV_ITEMS[1].items[0], // Danh sách Nhân viên
          {
            label: "Danh mục Cửa hàng",
            href: "/admin/outlets",
            icon: Store,
          },
        ],
      },
    ];
  }, [role]);
  const [flyout, setFlyout] = useState<{
    label: string;
    top: number;
    left: number;
    subItems: { label: string; href: string }[];
  } | null>(null);
  const closeTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const openFlyout = (e: React.MouseEvent<HTMLElement>, item: any) => {
    if (!item.subItems) return;
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    const rect = e.currentTarget.getBoundingClientRect();
    setFlyout({
      label: item.label,
      top: rect.top,
      left: rect.right + 6,
      subItems: item.subItems,
    });
  };

  const scheduleCloseFlyout = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => setFlyout(null), 120);
  };

  return (
    <aside
      className={cn(
        "sticky top-0 flex flex-col h-screen overflow-y-auto border-r border-slate-200/80 bg-slate-900 text-white transition-all duration-300 z-20 shrink-0",
        isCollapsed ? "w-20" : "w-64"
      )}
    >
      {/* Header / Brand */}
      <div className="flex h-16 items-center justify-between px-4 border-b border-slate-800">
        {!isCollapsed && (
          <div className="flex items-center space-x-3 overflow-hidden">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center font-bold text-white shadow-md">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sm tracking-tight text-white">SMOLLAN</span>
                <span className="text-[10px] bg-blue-500/20 text-blue-400 font-semibold px-1.5 py-0.5 rounded border border-blue-500/30">
                  EOE
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate">Heineken MOFT Ops</p>
            </div>
          </div>
        )}
        {isCollapsed && (
          <div className="w-9 h-9 mx-auto rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center font-bold text-white shadow-md">
            <Layers className="w-5 h-5" />
          </div>
        )}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="hidden md:flex p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          title={isCollapsed ? "Mở rộng sidebar" : "Thu gọn sidebar"}
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Nav Menu */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {navItems.map((group, idx) => (
          <div key={idx} className="space-y-1">
            {!isCollapsed && (
              <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                {group.group}
              </p>
            )}
            <div className="space-y-0.5 pt-1">
              {group.items.map((item: any) => {
                const isActive =
                  pathname === item.href ||
                  pathname.startsWith(item.href + "/") ||
                  (item.subItems && item.subItems.some((s: any) => pathname === s.href));
                const Icon = item.icon;

                return (
                  <div
                    key={item.href}
                    onMouseEnter={(e) => openFlyout(e, item)}
                    onMouseLeave={scheduleCloseFlyout}
                  >
                    <Link
                      href={item.href}
                      className={cn(
                        "flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-all group",
                        isActive
                          ? "bg-blue-600 text-white shadow-sm font-semibold"
                          : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                      )}
                      title={isCollapsed ? item.label : undefined}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Icon className={cn("w-5 h-5 shrink-0", isActive ? "text-white" : "text-slate-400 group-hover:text-white")} />
                        {!isCollapsed && <span className="truncate">{item.label}</span>}
                      </div>
                      {!isCollapsed && item.subItems && (
                        <ChevronRight className="w-4 h-4 shrink-0 text-slate-400 group-hover:text-white" />
                      )}
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>
        ))}

        {/* Portal Switcher */}
        <div className="pt-2 border-t border-slate-800/80 space-y-1">
          {!isCollapsed && (
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              ĐỐI TÁC HEINEKEN
            </p>
          )}
          <Link
            href="/heiview/dashboard"
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-emerald-400 hover:bg-emerald-950/40 hover:text-emerald-300 transition-all border border-emerald-800/30"
          >
            <ExternalLink className="w-5 h-5 shrink-0 text-emerald-400" />
            {!isCollapsed && <span className="truncate">Cổng HeiView Portal</span>}
          </Link>
        </div>
      </div>

      {/* Floating Flyout Submenu */}
      {flyout && (
        <div
          style={{ top: flyout.top, left: flyout.left }}
          onMouseEnter={() => {
            if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
          }}
          onMouseLeave={scheduleCloseFlyout}
          className="fixed z-50 min-w-[210px] rounded-xl bg-[#07152b] border border-slate-800 shadow-2xl p-2 space-y-1 animate-fade-in"
        >
          {flyout.subItems.map((sub) => {
            const subActive = pathname === sub.href;
            return (
              <Link
                key={sub.href}
                href={sub.href}
                onClick={() => setFlyout(null)}
                className={cn(
                  "block px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors",
                  subActive
                    ? "bg-indigo-600 text-white font-semibold"
                    : "text-slate-200 hover:bg-slate-800 hover:text-white"
                )}
              >
                {sub.label}
              </Link>
            );
          })}
        </div>
      )}
    </aside>
  );
}
