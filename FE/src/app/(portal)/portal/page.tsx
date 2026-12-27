"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Store,
  Camera,
  BarChart3,
  History,
  LogOut,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Clock,
  CheckCircle2,
  FileEdit,
  Trash2,
  Home,
  MapPin,
  Sparkles,
  User,
  KeyRound,
  Bell,
  AlertTriangle,
  Calendar,
  MessageSquare,
  Navigation,
  X,
} from "lucide-react";
import { auditStore, HistoryAuditItem } from "@/lib/auditStore";
import { staffOrgApi, feedbackApi } from "@/lib/api";
import { ChangePasswordModal } from "@/components/shared/ChangePasswordModal";
import { useToast } from "@/components/ui/Toast";

interface AssignedOutlet {
  id: string;
  name: string;
  address: string;
  tier: string;
}

interface PortalNotification {
  id: string;
  type: "REJECTED" | "REVISIT" | "FEEDBACK";
  outletId: string;
  outletName: string;
  title: string;
  message: string;
  time?: string;
}

export default function PortalHomePage() {
  const router = useRouter();
  const { success, info } = useToast();
  const [userName, setUserName] = useState("ĐOÀN ANH QUÂN");
  const [userCode, setUserCode] = useState("80704164");
  const [assignedOutlets, setAssignedOutlets] = useState<AssignedOutlet[]>([]);
  const [historyList, setHistoryList] = useState<HistoryAuditItem[]>([]);
  const [notifications, setNotifications] = useState<PortalNotification[]>([]);
  const [showNotifPanel, setShowNotifPanel] = useState(false);
  const [notifSeenCount, setNotifSeenCount] = useState(0);
  const [showHistoryDropdown, setShowHistoryDropdown] = useState(false);
  const [showChangePwd, setShowChangePwd] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [stats, setStats] = useState({ total: 0, approved: 0, pending: 0, rejected: 0, drafts: 0, remaining: 0 });

  const buildNotifications = (outlets: AssignedOutlet[], rawFeedbacks: any[] = []) => {
    const validIds = new Set(outlets.map((o) => o.id));
    const nameMap = new Map(outlets.map((o) => [o.id, o.name]));
    const audits = auditStore.getAll();
    const list: PortalNotification[] = [];

    // 1. Phiếu bị QC Từ chối (REJECTED) -> Ưu tiên cao nhất
    Object.values(audits).forEach((a) => {
      if (validIds.size > 0 && !validIds.has(a.outletId)) return;
      if (a.status === "REJECTED" && !a.replacedByOutletId) {
        list.push({
          id: `rej-${a.outletId}`,
          type: "REJECTED",
          outletId: a.outletId,
          outletName: nameMap.get(a.outletId) || a.outletName || `CH #${a.outletId}`,
          title: "QC từ chối phiếu — Cần sửa & nộp lại",
          message: a.rejectReason || a.noteText || "Vui lòng kiểm tra lại ảnh trưng bày và số liệu KPI.",
          time: a.updatedAt,
        });
      }
      if (a.revisitDate) {
        list.push({
          id: `rev-${a.outletId}`,
          type: "REVISIT",
          outletId: a.outletId,
          outletName: nameMap.get(a.outletId) || a.outletName || `CH #${a.outletId}`,
          title: `Lịch hẹn Revisit: ${a.revisitDate}`,
          message: a.revisitReason || "Quay lại khảo sát điểm bán theo lịch hẹn.",
          time: a.updatedAt,
        });
      }
    });

    // 2. Phản hồi mới từ Khách hàng (HeiView) hoặc Admin
    rawFeedbacks
      .filter((fb) => fb && fb.sender_role !== "KAS")
      .filter((fb) => validIds.size === 0 || validIds.has(String(fb.outlet_id)))
      .slice(0, 8)
      .forEach((fb) => {
        const oid = String(fb.outlet_id);
        list.push({
          id: `fb-${fb.id}`,
          type: "FEEDBACK",
          outletId: oid,
          outletName: nameMap.get(oid) || `CH #${oid}`,
          title: `${fb.sender_role === "CLIENT" ? "Khách hàng HeiView" : "Admin QC"} (${fb.sender_name || fb.sender_role})`,
          message: fb.content || "",
          time: fb.created_at,
        });
      });

    setNotifications(list);
  };

  const refreshData = (outletsSource?: AssignedOutlet[], rawFeedbacks?: any[]) => {
    const list = outletsSource ?? assignedOutlets;
    const validIds = new Set(list.map((o) => o.id));
    const audits = auditStore.getAll();
    const drafts = auditStore.getAllDrafts();
    const hist = auditStore.getHistoryList().filter((h) => (validIds.size === 0 ? false : validIds.has(h.outletId)));
    setHistoryList(hist);

    const validAudits = Object.values(audits).filter((a) => validIds.has(a.outletId));
    const validDrafts = Object.values(drafts).filter((d) => validIds.has(d.outletId));
    const approved = validAudits.filter((a) => a.status === "APPROVED").length;
    const pending = validAudits.filter((a) => a.status === "PENDING_QC" || a.status === "DISPUTED").length;
    const rejected = validAudits.filter((a) => a.status === "REJECTED" && !a.replacedByOutletId).length;
    const draftCount = validDrafts.length;
    const total = list.length;
    const doneCount = approved + pending;
    setStats({
      total,
      approved,
      pending,
      rejected,
      drafts: draftCount,
      remaining: Math.max(0, total - doneCount),
    });
    if (rawFeedbacks !== undefined) {
      buildNotifications(list, rawFeedbacks);
    } else {
      buildNotifications(list, []);
    }
  };

  useEffect(() => {
    setMounted(true);
    if (typeof window !== "undefined") {
      try {
        const u = JSON.parse(localStorage.getItem("smollan_user") || "{}");
        if (u.full_name || u.name) setUserName(String(u.full_name || u.name).toUpperCase());
        if (u.username) setUserCode(String(u.username));
      } catch {}
    }

    const loadAll = async () => {
      let liveOutlets: AssignedOutlet[] = [];
      let liveFeedbacks: any[] = [];
      const fetchStoresWithRetry = async () => {
        try {
          const r1 = await staffOrgApi.getPortalMyStores();
          if (r1?.success && Array.isArray(r1.data)) return r1;
        } catch {
          // Render cold-start retry
        }
        await new Promise((r) => setTimeout(r, 2500));
        return await staffOrgApi.getPortalMyStores();
      };
      try {
        const [storesRes, , fbRes] = await Promise.all([
          fetchStoresWithRetry(),
          auditStore.syncFromServer(),
          feedbackApi.list({}).catch(() => ({ success: false, data: [] })),
        ]);
        if (storesRes.success && Array.isArray(storesRes.data)) {
          liveOutlets = storesRes.data.map((s: any) => ({
            id: String(s.outlet_code || s.outlet_id),
            name: s.outlet_name || `Cửa hàng ${s.outlet_id}`,
            address: s.address || "",
            tier: s.tier || "Gold",
          }));
          auditStore.pruneDrafts(new Set(liveOutlets.map((o) => o.id)));
        }
        if (fbRes?.success) {
          if (Array.isArray(fbRes.data?.items)) {
            liveFeedbacks = fbRes.data.items;
          } else if (Array.isArray(fbRes.data)) {
            liveFeedbacks = fbRes.data;
          }
        }
      } catch {
        liveOutlets = [];
      }
      setAssignedOutlets(liveOutlets);
      refreshData(liveOutlets, liveFeedbacks);
    };

    loadAll();
    const handler = (e?: Event) => {
      const detail = (e as CustomEvent)?.detail;
      if (detail?.synced) {
        refreshData();
        return;
      }
      loadAll();
    };
    window.addEventListener("moft_audit_updated", handler);
    window.addEventListener("focus", handler);
    return () => {
      window.removeEventListener("moft_audit_updated", handler);
      window.removeEventListener("focus", handler);
    };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("smollan_token");
    localStorage.removeItem("smollan_user");
    localStorage.removeItem("smollan_role");
    router.push("/login");
  };

  const handleDeleteHistoryItem = (item: HistoryAuditItem) => {
    if (item.status === "APPROVED") {
      info("Không thể xóa", "Phiếu khảo sát đã được QC phê duyệt nên không thể xóa.");
      return;
    }
    if (!confirm(`Bạn có chắc chắn muốn xóa ${item.status === "DRAFT" ? "bản nháp chưa lưu" : "phiếu khảo sát"} của cửa hàng ${item.outletName}?`)) {
      return;
    }
    if (item.status === "DRAFT") {
      auditStore.deleteDraft(item.outletId);
      success("Đã xóa bản nháp", `Đã gỡ bản nháp của cửa hàng ${item.outletName}.`);
    } else {
      auditStore.deleteAudit(item.outletId);
      success("Đã xóa phiếu khảo sát", `Đã gỡ phiếu khảo sát chưa duyệt của ${item.outletName}.`);
    }
    refreshData();
  };

  const formatTime = (iso: string) => {
    try {
      const d = new Date(iso);
      return d.toLocaleString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return iso;
    }
  };

  const progressPct = stats.total > 0 ? Math.min(100, Math.round(((stats.approved + stats.pending) / stats.total) * 100)) : 0;
  const nextOutlet =
    historyList.find((h) => h.status === "DRAFT") ||
    assignedOutlets.find((o) => !(mounted && auditStore.getByOutletId(o.id))) ||
    assignedOutlets[0] ||
    null;

  const nextOutletId = nextOutlet ? ("outletId" in nextOutlet ? nextOutlet.outletId : nextOutlet.id) : null;
  const nextOutletName = nextOutlet ? ("outletName" in nextOutlet ? nextOutlet.outletName : nextOutlet.name) : "";
  const nextOutletAddr = nextOutlet ? ("outletAddress" in nextOutlet ? nextOutlet.outletAddress : nextOutlet.address) : "";
  const isNextDraft = Boolean(nextOutlet && "status" in nextOutlet && nextOutlet.status === "DRAFT");

  return (
    <div className="flex-1 flex flex-col justify-between bg-slate-50 min-h-[100dvh] pb-20">
      {/* =====================================================================
          HEADER EMERALD PRO (PHƯƠNG ÁN A - HEINEKEN EMERALD PRO)
      ===================================================================== */}
      <header className="bg-gradient-to-br from-[#064e3b] via-[#047857] to-[#059669] text-white px-4 pt-4 pb-6 rounded-b-3xl shadow-lg sticky top-0 z-20">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/15 border-2 border-emerald-300/60 flex items-center justify-center font-bold text-sm shadow-inner">
              <User className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-extrabold text-xs tracking-wide">{userName}</div>
              <div className="text-[11px] text-emerald-100 flex items-center gap-1.5 mt-0.5">
                <span className="w-2 h-2 rounded-full bg-lime-300 inline-block" />
                <span>KAS • {userCode}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setShowNotifPanel((v) => !v);
                setNotifSeenCount(notifications.length);
              }}
              title="Trung tâm thông báo (QC từ chối, Revisit, Phản hồi)"
              className="relative p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white transition cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {notifications.length > 0 && notifications.length > notifSeenCount && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-extrabold flex items-center justify-center shadow-xs">
                  {notifications.length > 9 ? "9+" : notifications.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setShowChangePwd(true)}
              title="Đổi mật khẩu cá nhân"
              className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-amber-200 transition cursor-pointer"
            >
              <KeyRound className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-2.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Thoát
            </button>
          </div>
        </div>

        {/* Tiến độ khảo sát kỳ này */}
        <div className="mt-4 bg-white/12 backdrop-blur-sm border border-white/20 rounded-2xl p-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-emerald-100 font-medium">Tiến độ khảo sát kỳ này</span>
            <span className="font-extrabold text-white">
              {stats.approved + stats.pending} / {stats.total} CH ({progressPct}%)
            </span>
          </div>
          <div className="w-full h-2 bg-black/25 rounded-full mt-2 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-lime-300 to-emerald-200 rounded-full transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="grid grid-cols-4 gap-1.5 mt-3 text-center">
            <div className="bg-black/15 rounded-xl py-1.5">
              <div className="text-xs font-extrabold text-lime-200">{stats.approved}</div>
              <div className="text-[10px] text-emerald-100">Đã duyệt</div>
            </div>
            <div className="bg-black/15 rounded-xl py-1.5">
              <div className="text-xs font-extrabold text-sky-200">{stats.pending}</div>
              <div className="text-[10px] text-emerald-100">Chờ QC</div>
            </div>
            <div className="bg-black/15 rounded-xl py-1.5">
              <div className="text-xs font-extrabold text-amber-200">{stats.drafts}</div>
              <div className="text-[10px] text-emerald-100">Đang làm</div>
            </div>
            <div className="bg-black/15 rounded-xl py-1.5">
              <div className="text-xs font-extrabold text-white">{stats.remaining}</div>
              <div className="text-[10px] text-emerald-100">Chưa đi</div>
            </div>
          </div>
        </div>
      </header>

      {/* =====================================================================
          MAIN BODY: CỬA HÀNG ƯU TIÊN + 4 CHỨC NĂNG THỰC TẾ + LỊCH SỬ XỔ XUỐNG
      ===================================================================== */}
      <main className="p-4 space-y-4 flex-1">
        {/* TRUNG TÂM THÔNG BÁO (QC TỪ CHỐI • LỊCH REVISIT • PHẢN HỒI HEIVIEW/ADMIN) */}
        {showNotifPanel && (
          <div className="bg-white border border-emerald-200 rounded-2xl shadow-md overflow-hidden">
            <div className="px-3.5 py-2.5 bg-emerald-50 border-b border-emerald-100 flex items-center justify-between">
              <span className="text-xs font-extrabold text-emerald-900 flex items-center gap-1.5">
                <Bell className="w-3.5 h-3.5 text-emerald-700" />
                Thông báo tác nghiệp ({notifications.length})
              </span>
              <button
                type="button"
                onClick={() => setShowNotifPanel(false)}
                className="p-1 rounded-lg hover:bg-emerald-100 text-emerald-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            {notifications.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-400">
                Hiện chưa có thông báo mới (phiếu bị từ chối, lịch Revisit hoặc phản hồi từ khách hàng).
              </div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                {notifications.map((n) => (
                  <Link
                    key={n.id}
                    href={`/portal/tasks/${n.outletId}`}
                    onClick={() => setShowNotifPanel(false)}
                    className="p-3 flex items-start gap-2.5 hover:bg-slate-50 transition"
                  >
                    <div
                      className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                        n.type === "REJECTED"
                          ? "bg-rose-100 text-rose-600"
                          : n.type === "REVISIT"
                          ? "bg-purple-100 text-purple-600"
                          : "bg-blue-100 text-blue-600"
                      }`}
                    >
                      {n.type === "REJECTED" ? (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      ) : n.type === "REVISIT" ? (
                        <Calendar className="w-3.5 h-3.5" />
                      ) : (
                        <MessageSquare className="w-3.5 h-3.5" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-extrabold text-slate-900 truncate">
                        {n.outletName} <span className="font-mono text-emerald-700">#{n.outletId}</span>
                      </div>
                      <div
                        className={`text-[10px] font-bold mt-0.5 ${
                          n.type === "REJECTED"
                            ? "text-rose-600"
                            : n.type === "REVISIT"
                            ? "text-purple-700"
                            : "text-blue-700"
                        }`}
                      >
                        {n.title}
                      </div>
                      <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">{n.message}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 self-center" />
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Cảnh báo khẩn nếu có phiếu bị QC từ chối (REJECTED -> Sửa & Nộp lại) */}
        {stats.rejected > 0 && (
          <button
            type="button"
            onClick={() => setShowNotifPanel(true)}
            className="w-full text-left bg-rose-50 border border-rose-300 rounded-2xl p-3 flex items-center justify-between gap-2 shadow-xs hover:bg-rose-100/70 transition cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-extrabold text-rose-900">
                  Có {stats.rejected} phiếu khảo sát bị QC từ chối!
                </div>
                <div className="text-[11px] text-rose-700">Nhấn để xem lý do từ chối và mở sửa &amp; nộp lại ngay</div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-rose-600 shrink-0" />
          </button>
        )}

        {/* Cảnh báo nhanh nếu còn bản nháp chưa lưu */}
        {stats.drafts > 0 && (
          <button
            type="button"
            onClick={() => setShowHistoryDropdown(true)}
            className="w-full text-left bg-amber-50 border border-amber-300 rounded-2xl p-3 flex items-center justify-between gap-2 shadow-xs hover:bg-amber-100/70 transition cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                <FileEdit className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-extrabold text-amber-900">
                  Còn {stats.drafts} bản khảo sát đang làm dở chưa lưu!
                </div>
                <div className="text-[11px] text-amber-700">Nhấn để mở danh sách Lịch sử và tiếp tục hoàn thành</div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-amber-600 shrink-0" />
          </button>
        )}

        {/* Thẻ Cửa hàng ưu tiên tiếp theo */}
        {nextOutletId ? (
          <div className="bg-white border border-emerald-200 rounded-2xl p-3.5 shadow-xs flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[10px] font-extrabold text-emerald-700 uppercase tracking-wide flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                {isNextDraft ? "Tiếp tục bản nháp dở" : "Cửa hàng ưu tiên P1"}
              </div>
              <div className="text-xs font-extrabold text-slate-900 mt-0.5 truncate">{nextOutletName}</div>
              <div className="text-[11px] text-slate-500 truncate flex items-center gap-1 mt-0.5">
                <MapPin className="w-3 h-3 text-emerald-600 shrink-0" />
                {nextOutletAddr || `Mã CH: ${nextOutletId}`}
              </div>
            </div>
            <Link
              href={`/portal/tasks/${nextOutletId}`}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs shrink-0 transition"
            >
              {isNextDraft ? "Tiếp tục →" : "Khảo sát →"}
            </Link>
          </div>
        ) : (
          <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-4 text-center space-y-1">
            <div className="text-xs font-bold text-slate-700">Chưa có cửa hàng nào được phân bổ</div>
            <p className="text-[11px] text-slate-500">
              Khi Admin nhập Danh sách Cửa hàng và phân bổ ToVisit / Nhân viên, cửa hàng cần khảo sát sẽ tự động hiển thị tại đây.
            </p>
          </div>
        )}

        {/* Lưới 6 chức năng thực tế của KAS Portal */}
        <div>
          <h2 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-2.5">
            Chức năng tác nghiệp
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <Link
              href="/portal/tasks"
              className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-xs hover:border-emerald-400 hover:shadow-md transition flex items-center gap-3"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <Store className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-extrabold text-slate-800">Tác vụ CH</div>
                <div className="text-[11px] text-slate-500">{stats.total} cửa hàng</div>
              </div>
            </Link>

            <Link
              href="/portal/attendance"
              className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-xs hover:border-cyan-400 hover:shadow-md transition flex items-center gap-3"
            >
              <div className="w-10 h-10 rounded-xl bg-cyan-100 text-cyan-700 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-extrabold text-slate-800">Chấm công</div>
                <div className="text-[11px] text-slate-500">GPS &amp; Khuôn mặt</div>
              </div>
            </Link>

            <Link
              href="/portal/kpi"
              className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-xs hover:border-indigo-400 hover:shadow-md transition flex items-center gap-3"
            >
              <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                <BarChart3 className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-extrabold text-slate-800">Tiến độ KPI</div>
                <div className="text-[11px] text-slate-500">Approved • Pending</div>
              </div>
            </Link>

            <Link
              href={nextOutletId ? `/portal/tasks/${nextOutletId}` : "/portal/tasks"}
              className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-xs hover:border-teal-400 hover:shadow-md transition flex items-center gap-3"
            >
              <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center shrink-0">
                <Camera className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-extrabold text-slate-800">Quét AI</div>
                <div className="text-[11px] text-slate-500">YOLO26 10 nhãn</div>
              </div>
            </Link>

            <Link
              href="/portal/tasks?optimize=1"
              className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-xs hover:border-sky-400 hover:shadow-md transition flex items-center gap-3"
            >
              <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                <Navigation className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-extrabold text-slate-800">Lộ trình GPS</div>
                <div className="text-[11px] text-slate-500">Tối ưu quãng đường</div>
              </div>
            </Link>

            <Link
              href="/heiview/dashboard"
              className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-xs hover:border-blue-400 hover:shadow-md transition flex items-center gap-3"
            >
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-extrabold text-slate-800">HeiView</div>
                <div className="text-[11px] text-slate-500">Báo cáo tổng</div>
              </div>
            </Link>

            <button
              type="button"
              onClick={() => setShowHistoryDropdown((v) => !v)}
              className={`text-left rounded-2xl p-3.5 border shadow-xs transition flex items-center gap-3 cursor-pointer ${
                showHistoryDropdown
                  ? "bg-emerald-50 border-emerald-400"
                  : "bg-white border-slate-200/80 hover:border-amber-400 hover:shadow-md"
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <History className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-extrabold text-slate-800 flex items-center justify-between">
                  <span>Lịch sử</span>
                  {showHistoryDropdown ? (
                    <ChevronUp className="w-3.5 h-3.5 text-slate-500" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                  )}
                </div>
                <div className="text-[11px] text-slate-500">{historyList.length} phiên làm</div>
              </div>
            </button>
          </div>
        </div>

        {/* ===================================================================
            DANH SÁCH XỔ XUỐNG LỊCH SỬ (ĐANG LÀM DỞ + ĐÃ LÀM + THỜI GIAN + CRUD)
        =================================================================== */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <button
            type="button"
            onClick={() => setShowHistoryDropdown((v) => !v)}
            className="w-full px-4 py-3 flex items-center justify-between text-xs font-extrabold text-slate-800 hover:bg-slate-50 transition cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <History className="w-4 h-4 text-emerald-600" />
              Lịch sử khảo sát (Đang làm &amp; Đã làm)
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-100 text-emerald-800">
                {historyList.length}
              </span>
            </span>
            {showHistoryDropdown ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
          </button>

          {showHistoryDropdown && (
            <div className="border-t border-slate-100 divide-y divide-slate-100">
              {historyList.length === 0 ? (
                <div className="p-5 text-center text-xs text-slate-400">
                  Chưa có cửa hàng nào đang làm dở hoặc đã khảo sát trong phiên này.
                </div>
              ) : (
                historyList.map((item) => (
                  <div key={`${item.outletId}-${item.status}`} className="p-3.5 flex items-center justify-between gap-2 hover:bg-slate-50/70">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-extrabold text-slate-900 truncate">{item.outletName}</span>
                        {item.status === "DRAFT" && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                            Đang làm dở
                          </span>
                        )}
                        {item.status === "PENDING_QC" && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-700">
                            Đã gửi • Chờ QC
                          </span>
                        )}
                        {item.status === "APPROVED" && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 inline-flex items-center gap-0.5">
                            <CheckCircle2 className="w-3 h-3" /> Đã duyệt
                          </span>
                        )}
                        {item.status === "REJECTED" && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700">
                            Cần sửa lại
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-2">
                        <span className="font-mono text-emerald-700 font-semibold">#{item.outletId}</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {formatTime(item.updatedAt)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <Link
                        href={`/portal/tasks/${item.outletId}`}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition"
                      >
                        {item.status === "DRAFT" ? "Tiếp tục" : item.status === "APPROVED" ? "Xem" : "Sửa"}
                      </Link>
                      {item.status !== "APPROVED" && (
                        <button
                          type="button"
                          onClick={() => handleDeleteHistoryItem(item)}
                          title="Xóa bản ghi"
                          className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </main>

      {/* =====================================================================
          BOTTOM NAVIGATION BAR (CHUẨN APP DI ĐỘNG EMERALD PRO)
      ===================================================================== */}
      <nav className="fixed bottom-0 left-0 right-0 w-full sm:max-w-lg md:max-w-2xl mx-auto bg-white/95 backdrop-blur-md border-t border-slate-200 px-3 py-2 grid grid-cols-4 text-center text-[10px] font-bold text-slate-500 z-30 shadow-lg">
        <Link href="/portal" className="flex flex-col items-center gap-0.5 text-emerald-700">
          <Home className="w-4 h-4" />
          <span>Trang chủ</span>
        </Link>
        <Link href="/portal/tasks" className="flex flex-col items-center gap-0.5 hover:text-emerald-700">
          <Store className="w-4 h-4" />
          <span>Cửa hàng</span>
        </Link>
        <Link href="/portal/attendance" className="flex flex-col items-center gap-0.5 hover:text-emerald-700">
          <Clock className="w-4 h-4" />
          <span>Chấm công</span>
        </Link>
        <Link href="/portal/kpi" className="flex flex-col items-center gap-0.5 hover:text-emerald-700">
          <BarChart3 className="w-4 h-4" />
          <span>Tiến độ KPI</span>
        </Link>
      </nav>

      <ChangePasswordModal isOpen={showChangePwd} onClose={() => setShowChangePwd(false)} />
    </div>
  );
}
