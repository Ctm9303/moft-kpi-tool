"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  ClipboardList,
  Store,
  CalendarCheck,
  Sliders,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Layers,
  Package,
  Target,
  Users,
  Clock,
  ShieldAlert,
  HelpCircle,
  X,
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

interface AdminSidebarProps {
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function AdminSidebar({ isMobileOpen = false, onCloseMobile }: AdminSidebarProps) {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [role, setRole] = useState<string>("");
  const [expandedMobileGroups, setExpandedMobileGroups] = useState<Record<string, boolean>>({});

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
          NAV_ITEMS[1].items[0],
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

  const toggleMobileSub = (href: string) => {
    setExpandedMobileGroups((prev) => ({ ...prev, [href]: !prev[href] }));
  };

  const renderSidebarBody = (mobileMode: boolean) => (
    <>
      {/* Header / Brand */}
      <div className="flex h-14 sm:h-16 items-center justify-between px-4 border-b border-slate-800 shrink-0">
        {(!isCollapsed || mobileMode) && (
          <div className="flex items-center space-x-3 overflow-hidden">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center font-bold text-white shadow-md shrink-0">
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
        {isCollapsed && !mobileMode && (
          <div className="w-9 h-9 mx-auto rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center font-bold text-white shadow-md">
            <Layers className="w-5 h-5" />
          </div>
        )}
        {mobileMode ? (
          <button
            type="button"
            onClick={onCloseMobile}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Đóng menu"
          >
            <X className="w-5 h-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            title={isCollapsed ? "Mở rộng sidebar" : "Thu gọn sidebar"}
          >
            {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* Nav Menu */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {navItems.map((group, idx) => (
          <div key={idx} className="space-y-1">
            {(!isCollapsed || mobileMode) && (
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
                const mobileSubOpen = Boolean(expandedMobileGroups[item.href]);

                return (
                  <div
                    key={item.href}
                    onMouseEnter={!mobileMode ? (e) => openFlyout(e, item) : undefined}
                    onMouseLeave={!mobileMode ? scheduleCloseFlyout : undefined}
                  >
                    <div className="flex items-center gap-1">
                      <Link
                        href={item.href}
                        onClick={mobileMode ? onCloseMobile : undefined}
                        className={cn(
                          "flex-1 flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-all group",
                          isActive
                            ? "bg-blue-600 text-white shadow-sm font-semibold"
                            : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                        )}
                        title={isCollapsed && !mobileMode ? item.label : undefined}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Icon className={cn("w-5 h-5 shrink-0", isActive ? "text-white" : "text-slate-400 group-hover:text-white")} />
                          {(!isCollapsed || mobileMode) && <span className="truncate">{item.label}</span>}
                        </div>
                        {!isCollapsed && !mobileMode && item.subItems && (
                          <ChevronRight className="w-4 h-4 shrink-0 text-slate-400 group-hover:text-white" />
                        )}
                      </Link>
                      {mobileMode && item.subItems && (
                        <button
                          type="button"
                          onClick={() => toggleMobileSub(item.href)}
                          className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                          aria-label="Mở menu con"
                        >
                          <ChevronDown className={cn("w-4 h-4 transition-transform", mobileSubOpen && "rotate-180")} />
                        </button>
                      )}
                    </div>

                    {/* Accordion submenu for touch devices */}
                    {mobileMode && item.subItems && mobileSubOpen && (
                      <div className="mt-1 ml-6 pl-3 border-l border-slate-700 space-y-0.5">
                        {item.subItems.map((sub: any) => (
                          <Link
                            key={sub.href}
                            href={sub.href}
                            onClick={onCloseMobile}
                            className={cn(
                              "block px-3 py-2 rounded-lg text-xs font-medium transition-colors",
                              pathname === sub.href
                                ? "bg-indigo-600 text-white font-semibold"
                                : "text-slate-300 hover:bg-slate-800 hover:text-white"
                            )}
                          >
                            {sub.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}

        {/* Portal Switcher */}
        <div className="pt-2 border-t border-slate-800/80 space-y-1">
          {(!isCollapsed || mobileMode) && (
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              ĐỐI TÁC HEINEKEN
            </p>
          )}
          <Link
            href="/heiview/dashboard"
            onClick={mobileMode ? onCloseMobile : undefined}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-emerald-400 hover:bg-emerald-950/40 hover:text-emerald-300 transition-all border border-emerald-800/30"
          >
            <ExternalLink className="w-5 h-5 shrink-0 text-emerald-400" />
            {(!isCollapsed || mobileMode) && <span className="truncate">Cổng HeiView Portal</span>}
          </Link>
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden lg:flex sticky top-0 flex-col h-[100dvh] overflow-y-auto border-r border-slate-200/80 bg-slate-900 text-white transition-all duration-300 z-20 shrink-0",
          isCollapsed ? "w-20" : "w-64"
        )}
      >
        {renderSidebarBody(false)}

        {/* Desktop Floating Flyout Submenu */}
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

      {/* Mobile / Tablet Slide-Over Drawer Sidebar */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-[100dvh] bg-slate-900 text-white flex flex-col shadow-2xl border-r border-slate-800">
            {renderSidebarBody(true)}
          </aside>
        </div>
      )}
    </>
  );
}
