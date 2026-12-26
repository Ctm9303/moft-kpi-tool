"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { auditStore } from "@/lib/auditStore";
import { staffOrgApi } from "@/lib/api";
import {
  ChevronLeft,
  BarChart3,
  CheckCircle2,
  Clock,
  FileEdit,
  XCircle,
  AlertTriangle,
  Search,
  RefreshCw,
  Home,
  Store,
  MapPin,
  ExternalLink,
  CalendarClock,
  Award,
  TrendingUp,
} from "lucide-react";

type KpiStatus =
  | "APPROVED"
  | "PENDING_QC"
  | "DRAFT"
  | "REJECTED"
  | "DISPUTED"
  | "REVISIT"
  | "NOT_STARTED";

interface StoreKpiRow {
  outletId: string;
  outletName: string;
  address: string;
  tier: string;
  segment: string;
  status: KpiStatus;
  updatedAt?: string;
  nndCount?: number;
  rejectReason?: string;
  revisitDate?: string;
}

const STATUS_META: Record<
  KpiStatus,
  { label: string; shortLabel: string; badgeClass: string; borderClass: string }
> = {
  APPROVED: {
    label: "Đã duyệt (Approved)",
    shortLabel: "Approved",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
    borderClass: "border-l-emerald-500",
  },
  PENDING_QC: {
    label: "Chờ duyệt (Pending)",
    shortLabel: "Pending",
    badgeClass: "bg-blue-100 text-blue-800 border-blue-200",
    borderClass: "border-l-blue-500",
  },
  DRAFT: {
    label: "Đang làm dở (Draft)",
    shortLabel: "Đang làm dở",
    badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
    borderClass: "border-l-amber-500",
  },
  REJECTED: {
    label: "Bị từ chối (Rejected)",
    shortLabel: "Rejected",
    badgeClass: "bg-rose-100 text-rose-800 border-rose-200",
    borderClass: "border-l-rose-500",
  },
  DISPUTED: {
    label: "Đang khiếu nại (Disputed)",
    shortLabel: "Khiếu nại",
    badgeClass: "bg-purple-100 text-purple-800 border-purple-200",
    borderClass: "border-l-purple-500",
  },
  REVISIT: {
    label: "Hẹn thăm lại (Revisit)",
    shortLabel: "Hẹn lại",
    badgeClass: "bg-orange-100 text-orange-800 border-orange-200",
    borderClass: "border-l-orange-500",
  },
  NOT_STARTED: {
    label: "Chưa khảo sát",
    shortLabel: "Chưa đi",
    badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
    borderClass: "border-l-slate-300",
  },
};

function formatTime(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function KasKpiProgressPage() {
  const [staffName, setStaffName] = useState("Nhân viên KAS");
  const [rows, setRows] = useState<StoreKpiRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"ALL" | KpiStatus>("ALL");
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem("smollan_user");
      if (raw) {
        const u = JSON.parse(raw);
        if (u?.full_name || u?.name) setStaffName(u.full_name || u.name);
      }
    } catch {
      // ignore
    }
  }, []);

  const loadKpiData = useCallback(async () => {
    setIsLoading(true);
    // Đồng bộ mới nhất từ MySQL (kas_portal_audits) để nhận kết quả Approve / Reject từ Admin trên máy khác
    await auditStore.syncFromServer();
    const localAudits = auditStore.getAll();
    const localDrafts = auditStore.getAllDrafts();

    const map = new Map<string, StoreKpiRow>();

    // 1. Nạp danh sách cửa hàng thực tế đã được phân bổ (ToVisit / Nhân viên) từ MySQL
    try {
      const apiRes = await staffOrgApi.getPortalMyStores();
      if (apiRes?.success && Array.isArray(apiRes.data)) {
        apiRes.data.forEach((o: any) => {
          const code = String(o.outlet_code || o.outlet_id);
          if (!map.has(code)) {
            map.set(code, {
              outletId: code,
              outletName: o.outlet_name || `Cửa hàng ${code}`,
              address: o.address || "Đang cập nhật",
              tier: o.tier || "Silver",
              segment: o.segment || "Mini",
              status: "NOT_STARTED",
            });
          }
        });
        auditStore.pruneDrafts(new Set(map.keys()));
      }
    } catch {
      // Không dùng dữ liệu mẫu giả khi DB trống
    }

    // 2. Áp trạng thái từ bản nháp chưa lưu (chỉ áp cho cửa hàng còn tồn tại trong danh sách phân bổ)
    Object.values(localDrafts).forEach((d) => {
      if (!map.has(d.outletId)) return;
      const existing = map.get(d.outletId)!;
      const nndDone = (d.skuRows || []).filter((r: any) => r.hasCan || r.hasPack || r.hasCarton).length;
      map.set(d.outletId, {
        ...existing,
        outletName: d.outletName || existing.outletName,
        address: d.outletAddress || existing.address,
        segment: d.outletSegment || existing.segment,
        status: "DRAFT",
        updatedAt: d.updatedAt,
        nndCount: nndDone,
      });
    });

    // 3. Áp trạng thái chính thức từ các phiếu khảo sát đã đồng bộ từ MySQL (kas_portal_audits JOIN outlets)
    Object.values(localAudits).forEach((a) => {
      const existing = map.get(a.outletId);
      let mappedStatus: KpiStatus = "PENDING_QC";
      if (a.status === "APPROVED" || auditStore.isApprovedByQc(a.outletId)) {
        mappedStatus = "APPROVED";
      } else if (a.status === "REJECTED") {
        mappedStatus = "REJECTED";
      } else if (a.status === "DISPUTED") {
        mappedStatus = "DISPUTED";
      } else if (a.revisitDate) {
        mappedStatus = "REVISIT";
      } else {
        mappedStatus = "PENDING_QC";
      }

      const nndDone = (a.skuRows || []).filter((r: any) => r.hasCan || r.hasPack || r.hasCarton).length;
      map.set(a.outletId, {
        outletId: a.outletId,
        outletName: a.outletName || existing?.outletName || `Cửa hàng ${a.outletId}`,
        address: a.outletAddress || existing?.address || "",
        tier: existing?.tier || "Gold",
        segment: a.outletSegment || existing?.segment || "Mini",
        status: mappedStatus,
        updatedAt: a.updatedAt,
        nndCount: nndDone,
        rejectReason: a.disputeReason || a.revisitReason || a.noteText || undefined,
        revisitDate: a.revisitDate,
      });
    });

    // Sắp xếp ưu tiên: REJECTED -> DRAFT -> PENDING_QC -> DISPUTED -> REVISIT -> APPROVED -> NOT_STARTED
    const order: Record<KpiStatus, number> = {
      REJECTED: 1,
      DRAFT: 2,
      PENDING_QC: 3,
      DISPUTED: 4,
      REVISIT: 5,
      APPROVED: 6,
      NOT_STARTED: 7,
    };

    const sorted = Array.from(map.values()).sort((a, b) => order[a.status] - order[b.status]);
    setRows(sorted);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    loadKpiData();
    const onUpdate = () => loadKpiData();
    window.addEventListener("moft_audit_updated", onUpdate);
    window.addEventListener("focus", onUpdate);
    return () => {
      window.removeEventListener("moft_audit_updated", onUpdate);
      window.removeEventListener("focus", onUpdate);
    };
  }, [loadKpiData]);

  // Tính chỉ số tổng hợp KPI
  const summary = useMemo(() => {
    const total = rows.length;
    const approved = rows.filter((r) => r.status === "APPROVED").length;
    const pending = rows.filter((r) => r.status === "PENDING_QC").length;
    const draft = rows.filter((r) => r.status === "DRAFT").length;
    const rejected = rows.filter((r) => r.status === "REJECTED").length;
    const disputed = rows.filter((r) => r.status === "DISPUTED").length;
    const revisit = rows.filter((r) => r.status === "REVISIT").length;
    const notStarted = rows.filter((r) => r.status === "NOT_STARTED").length;
    const surveyed = approved + pending + rejected + disputed + revisit;
    const approvedPct = total > 0 ? Math.round((approved / total) * 100) : 0;
    const surveyedPct = total > 0 ? Math.round((surveyed / total) * 100) : 0;
    return {
      total,
      approved,
      pending,
      draft,
      rejected,
      disputed,
      revisit,
      notStarted,
      surveyed,
      approvedPct,
      surveyedPct,
    };
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter !== "ALL" && r.status !== statusFilter) return false;
      if (q) {
        return (
          r.outletId.toLowerCase().includes(q) ||
          r.outletName.toLowerCase().includes(q) ||
          r.address.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [rows, statusFilter, searchTerm]);

  return (
    <div className="flex-1 bg-slate-50 text-slate-900 pb-24 w-full flex flex-col min-h-[100dvh]">
      {/* =====================================================================
          HEADER EMERALD PRO - QUẢN LÝ TIẾN ĐỘ KPI
      ===================================================================== */}
      <header className="bg-gradient-to-br from-[#064e3b] via-[#047857] to-[#059669] text-white px-4 pt-4 pb-6 rounded-b-3xl shadow-lg sticky top-0 z-20">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <Link
              href="/portal"
              className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center transition"
            >
              <ChevronLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-sm font-extrabold uppercase tracking-wide">Quản lý Tiến độ KPI</h1>
              <p className="text-[11px] text-emerald-100">{staffName} • Chu kỳ hiện tại</p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadKpiData}
            className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center transition cursor-pointer"
            title="Cập nhật dữ liệu"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
          </button>
        </div>

        {/* Thanh tiến độ tổng hợp 2 lớp: Đã duyệt (Approved) vs Đã khảo sát (Pending) */}
        <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-3.5 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-emerald-100 flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-emerald-300" />
              Hoàn thành KPI (Approved)
            </span>
            <span className="text-base font-black text-white">
              {summary.approved}/{summary.total}{" "}
              <span className="text-xs font-bold text-emerald-200">({summary.approvedPct}%)</span>
            </span>
          </div>

          <div className="h-3 w-full rounded-full bg-black/25 overflow-hidden flex">
            <div
              className="h-full bg-emerald-400 transition-all duration-500"
              style={{ width: `${summary.approvedPct}%` }}
              title={`Đã duyệt: ${summary.approved}`}
            />
            <div
              className="h-full bg-sky-400 transition-all duration-500"
              style={{
                width: `${
                  summary.total > 0 ? Math.round((summary.pending / summary.total) * 100) : 0
                }%`,
              }}
              title={`Chờ duyệt: ${summary.pending}`}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-emerald-100/90">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
              Approved: <strong>{summary.approved}</strong>
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-sky-400 inline-block" />
              Pending: <strong>{summary.pending}</strong>
            </span>
            <span>
              Đã khảo sát: <strong>{summary.surveyedPct}%</strong>
            </span>
          </div>
        </div>
      </header>

      {/* =====================================================================
          MAIN CONTENT: 6 THẺ TRẠNG THÁI + BỘ LỌC + DANH SÁCH CỬA HÀNG KPI
      ===================================================================== */}
      <main className="p-4 space-y-4 flex-1">
        {/* Lưới 6 thẻ điều kiện trạng thái KPI (bấm trực tiếp để lọc) */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === "APPROVED" ? "ALL" : "APPROVED")}
            className={`p-2.5 rounded-2xl border text-left transition cursor-pointer ${
              statusFilter === "APPROVED"
                ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                : "bg-white border-emerald-200 hover:bg-emerald-50"
            }`}
          >
            <div className="flex items-center justify-between">
              <CheckCircle2
                className={`w-4 h-4 ${statusFilter === "APPROVED" ? "text-white" : "text-emerald-600"}`}
              />
              <span className="text-lg font-black">{summary.approved}</span>
            </div>
            <div
              className={`text-[10px] font-bold mt-1 ${
                statusFilter === "APPROVED" ? "text-emerald-50" : "text-emerald-700"
              }`}
            >
              Approved
            </div>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === "PENDING_QC" ? "ALL" : "PENDING_QC")}
            className={`p-2.5 rounded-2xl border text-left transition cursor-pointer ${
              statusFilter === "PENDING_QC"
                ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                : "bg-white border-blue-200 hover:bg-blue-50"
            }`}
          >
            <div className="flex items-center justify-between">
              <Clock
                className={`w-4 h-4 ${statusFilter === "PENDING_QC" ? "text-white" : "text-blue-600"}`}
              />
              <span className="text-lg font-black">{summary.pending}</span>
            </div>
            <div
              className={`text-[10px] font-bold mt-1 ${
                statusFilter === "PENDING_QC" ? "text-blue-50" : "text-blue-700"
              }`}
            >
              Pending QC
            </div>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === "DRAFT" ? "ALL" : "DRAFT")}
            className={`p-2.5 rounded-2xl border text-left transition cursor-pointer ${
              statusFilter === "DRAFT"
                ? "bg-amber-500 text-white border-amber-500 shadow-sm"
                : "bg-white border-amber-200 hover:bg-amber-50"
            }`}
          >
            <div className="flex items-center justify-between">
              <FileEdit
                className={`w-4 h-4 ${statusFilter === "DRAFT" ? "text-white" : "text-amber-600"}`}
              />
              <span className="text-lg font-black">{summary.draft}</span>
            </div>
            <div
              className={`text-[10px] font-bold mt-1 ${
                statusFilter === "DRAFT" ? "text-amber-50" : "text-amber-700"
              }`}
            >
              Đang làm dở
            </div>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === "REJECTED" ? "ALL" : "REJECTED")}
            className={`p-2.5 rounded-2xl border text-left transition cursor-pointer ${
              statusFilter === "REJECTED"
                ? "bg-rose-600 text-white border-rose-600 shadow-sm"
                : "bg-white border-rose-200 hover:bg-rose-50"
            }`}
          >
            <div className="flex items-center justify-between">
              <XCircle
                className={`w-4 h-4 ${statusFilter === "REJECTED" ? "text-white" : "text-rose-600"}`}
              />
              <span className="text-lg font-black">{summary.rejected}</span>
            </div>
            <div
              className={`text-[10px] font-bold mt-1 ${
                statusFilter === "REJECTED" ? "text-rose-50" : "text-rose-700"
              }`}
            >
              Rejected
            </div>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === "REVISIT" ? "ALL" : "REVISIT")}
            className={`p-2.5 rounded-2xl border text-left transition cursor-pointer ${
              statusFilter === "REVISIT"
                ? "bg-orange-500 text-white border-orange-500 shadow-sm"
                : "bg-white border-orange-200 hover:bg-orange-50"
            }`}
          >
            <div className="flex items-center justify-between">
              <CalendarClock
                className={`w-4 h-4 ${statusFilter === "REVISIT" ? "text-white" : "text-orange-600"}`}
              />
              <span className="text-lg font-black">{summary.revisit + summary.disputed}</span>
            </div>
            <div
              className={`text-[10px] font-bold mt-1 ${
                statusFilter === "REVISIT" ? "text-orange-50" : "text-orange-700"
              }`}
            >
              Hẹn lại / KN
            </div>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === "NOT_STARTED" ? "ALL" : "NOT_STARTED")}
            className={`p-2.5 rounded-2xl border text-left transition cursor-pointer ${
              statusFilter === "NOT_STARTED"
                ? "bg-slate-700 text-white border-slate-700 shadow-sm"
                : "bg-white border-slate-200 hover:bg-slate-100"
            }`}
          >
            <div className="flex items-center justify-between">
              <Store
                className={`w-4 h-4 ${statusFilter === "NOT_STARTED" ? "text-white" : "text-slate-500"}`}
              />
              <span className="text-lg font-black">{summary.notStarted}</span>
            </div>
            <div
              className={`text-[10px] font-bold mt-1 ${
                statusFilter === "NOT_STARTED" ? "text-slate-100" : "text-slate-600"
              }`}
            >
              Chưa đi
            </div>
          </button>
        </div>

        {/* Ô tìm kiếm + Filter pills ngang */}
        <div className="space-y-2">
          <div className="relative">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm mã cửa hàng, tên siêu thị, địa chỉ..."
              className="w-full pl-3.5 pr-9 py-2.5 text-xs rounded-xl border border-slate-200 bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-600 shadow-xs"
            />
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px] font-bold">
            {(
              [
                { id: "ALL", label: `Tất cả (${summary.total})` },
                { id: "APPROVED", label: `Approved (${summary.approved})` },
                { id: "PENDING_QC", label: `Pending (${summary.pending})` },
                { id: "DRAFT", label: `Đang làm (${summary.draft})` },
                { id: "REJECTED", label: `Rejected (${summary.rejected})` },
                { id: "DISPUTED", label: `Khiếu nại (${summary.disputed})` },
                { id: "REVISIT", label: `Hẹn lại (${summary.revisit})` },
                { id: "NOT_STARTED", label: `Chưa đi (${summary.notStarted})` },
              ] as const
            ).map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setStatusFilter(pill.id)}
                className={`px-3 py-1.5 rounded-full whitespace-nowrap transition cursor-pointer ${
                  statusFilter === pill.id
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        {/* Danh sách tiến trình cửa hàng */}
        <div className="space-y-2.5">
          {filteredRows.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
              <BarChart3 className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-xs font-bold text-slate-600">Không có cửa hàng nào thuộc điều kiện này</p>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter("ALL");
                  setSearchTerm("");
                }}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
              >
                Xem tất cả cửa hàng
              </button>
            </div>
          ) : (
            filteredRows.map((row) => {
              const meta = STATUS_META[row.status];
              return (
                <div
                  key={row.outletId}
                  className={`bg-white rounded-2xl border border-slate-200 border-l-4 ${meta.borderClass} p-3.5 shadow-xs space-y-2`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono text-[11px] font-extrabold text-emerald-700">
                          #{row.outletId}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold">
                          {row.tier}
                        </span>
                      </div>
                      <h3 className="text-xs font-extrabold text-slate-900 mt-0.5 leading-snug">
                        {row.outletName}
                      </h3>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5 line-clamp-1">
                        <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                        {row.address}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border whitespace-nowrap shrink-0 ${meta.badgeClass}`}
                    >
                      {meta.shortLabel}
                    </span>
                  </div>

                  {/* Thông tin chi tiết theo điều kiện KPI */}
                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                    <div className="flex items-center gap-3">
                      {typeof row.nndCount === "number" && (
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                          <Award className="w-3.5 h-3.5 text-emerald-600" />
                          NND: {row.nndCount} nhãn
                        </span>
                      )}
                      {row.updatedAt && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {formatTime(row.updatedAt)}
                        </span>
                      )}
                      {!row.updatedAt && <span>Chưa thực hiện khảo sát</span>}
                    </div>
                  </div>

                  {/* Cảnh báo lý do nếu bị Rejected */}
                  {row.status === "REJECTED" && row.rejectReason && (
                    <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-[11px] text-rose-800 flex items-start gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                      <span>
                        <strong>Lý do QC từ chối:</strong> {row.rejectReason}
                      </span>
                    </div>
                  )}

                  {/* Hành động nhanh */}
                  <div className="flex items-center justify-end gap-2 pt-1">
                    {row.status === "APPROVED" && (
                      <Link
                        href="/heiview/dashboard"
                        className="px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold inline-flex items-center gap-1"
                      >
                        Xem HeiView <ExternalLink className="w-3 h-3" />
                      </Link>
                    )}
                    <Link
                      href={`/portal/tasks/${row.outletId}`}
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition"
                    >
                      {row.status === "NOT_STARTED"
                        ? "Khảo sát ngay →"
                        : row.status === "DRAFT"
                        ? "Tiếp tục làm →"
                        : row.status === "REJECTED"
                        ? "Sửa & Gửi lại →"
                        : "Xem phiếu →"}
                    </Link>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </main>

      {/* =====================================================================
          BOTTOM NAVIGATION BAR (ĐỒNG BỘ 4 MỤC CHÍNH)
      ===================================================================== */}
      <nav className="fixed bottom-0 left-0 right-0 w-full sm:max-w-lg md:max-w-2xl mx-auto bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 py-2 grid grid-cols-4 text-center text-[10px] font-bold text-slate-500 z-30 shadow-lg">
        <Link href="/portal" className="flex flex-col items-center gap-0.5 hover:text-emerald-700">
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
        <Link href="/portal/kpi" className="flex flex-col items-center gap-0.5 text-emerald-700">
          <BarChart3 className="w-4 h-4" />
          <span>Tiến độ KPI</span>
        </Link>
      </nav>
    </div>
  );
}
