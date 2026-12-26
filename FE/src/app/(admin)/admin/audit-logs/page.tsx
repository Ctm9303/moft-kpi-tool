"use client";

import React, { useState, useEffect, useCallback } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { FilterTriggerButton, FilterDrawer } from "@/components/ui/FilterDrawer";
import { ExportFilterModal } from "@/components/shared/ExportFilterModal";
import { useToast } from "@/components/ui/Toast";
import { activityLogApi } from "@/lib/api";
import {
  ShieldAlert,
  RefreshCw,
  Download,
  Search,
  ChevronLeft,
  ChevronRight,
  Clock,
} from "lucide-react";

interface ActivityLogRow {
  id: number;
  actor_username: string;
  actor_name: string;
  actor_role: string;
  action: string;
  module: string;
  target_id: string | null;
  description: string | null;
  ip_address: string | null;
  created_at: string;
}

const ACTION_COLORS: Record<string, string> = {
  APPROVE_AUDIT: "bg-emerald-100 text-emerald-800",
  REJECT_AUDIT: "bg-rose-100 text-rose-800",
  SUBMIT_AUDIT: "bg-blue-100 text-blue-800",
  CHECK_IN: "bg-teal-100 text-teal-800",
  CHECK_OUT: "bg-cyan-100 text-cyan-800",
  CHANGE_PASSWORD: "bg-amber-100 text-amber-800",
  DELETE_AUDIT: "bg-rose-100 text-rose-800",
};

export default function AdminAuditLogsPage() {
  const { error } = useToast();
  const [items, setItems] = useState<ActivityLogRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [moduleFilter, setModuleFilter] = useState("ALL");
  const [month, setMonth] = useState("ALL");

  const loadLogs = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await activityLogApi.list({
        page,
        per_page: 25,
        module: moduleFilter,
        month,
        search: search.trim() || undefined,
      });
      if (res.success && res.data) {
        setItems(Array.isArray(res.data.items) ? res.data.items : []);
        setTotal(res.data.meta?.total || 0);
        setTotalPages(Math.max(1, res.data.meta?.total_pages || 1));
      }
    } catch (err: any) {
      error("Lỗi tải nhật ký", err?.message || "Không thể tải nhật ký hệ thống.");
    } finally {
      setIsLoading(false);
    }
  }, [page, moduleFilter, month, search, error]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const activeFilters =
    (search.trim() ? 1 : 0) + (moduleFilter !== "ALL" ? 1 : 0) + (month !== "ALL" ? 1 : 0);

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Nhật ký hoạt động hệ thống (Audit Logs)"
        description={`Ghi vết toàn bộ thao tác quan trọng: Phê duyệt/Từ chối KPI, Nộp khảo sát KAS, Chấm công GPS và Đổi mật khẩu (${total} sự kiện).`}
        breadcrumbs={[
          { label: "Smollan Admin", href: "/admin/dashboard" },
          { label: "Hệ thống" },
          { label: "Nhật ký hoạt động" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <FilterTriggerButton onClick={() => setIsFilterOpen(true)} activeCount={activeFilters} />
            <Button
              size="sm"
              onClick={() => setIsExportOpen(true)}
              className="text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
            >
              <Download className="w-3.5 h-3.5 mr-1.5" /> XUẤT NHẬT KÝ
            </Button>
            <Button variant="outline" size="sm" onClick={loadLogs} className="text-xs font-semibold">
              <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isLoading ? "animate-spin" : ""}`} /> Làm mới
            </Button>
          </div>
        }
      />

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[11px] font-bold">
              <tr>
                <th className="py-3 px-4">Thời gian</th>
                <th className="py-3 px-3">Người thực hiện</th>
                <th className="py-3 px-3">Phân hệ</th>
                <th className="py-3 px-3">Hành động</th>
                <th className="py-3 px-3">Đối tượng</th>
                <th className="py-3 px-4">Mô tả chi tiết</th>
                <th className="py-3 px-3">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    Đang tải nhật ký hệ thống...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    <ShieldAlert className="w-7 h-7 mx-auto mb-2 text-slate-300" />
                    Chưa có bản ghi nhật ký nào phù hợp.
                  </td>
                </tr>
              ) : (
                items.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 whitespace-nowrap font-mono text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-400" />
                        {log.created_at}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-bold text-slate-900">{log.actor_name}</div>
                      <div className="text-[11px] text-slate-500">
                        @{log.actor_username} • <span className="font-semibold text-indigo-600">{log.actor_role}</span>
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold text-[10px]">
                        {log.module}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                          ACTION_COLORS[log.action] || "bg-indigo-100 text-indigo-800"
                        }`}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono font-semibold text-slate-700">
                      {log.target_id || "—"}
                    </td>
                    <td className="py-3 px-4 text-slate-700 max-w-md">{log.description || "—"}</td>
                    <td className="py-3 px-3 font-mono text-[11px] text-slate-500">{log.ip_address || "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
          <span>
            Trang <strong>{page}</strong> / {totalPages} ({total} sự kiện)
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </Card>

      <FilterDrawer
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        onReset={() => {
          setSearch("");
          setModuleFilter("ALL");
          setMonth("ALL");
          setPage(1);
        }}
        onApply={() => {
          setPage(1);
          loadLogs();
        }}
        title="Lọc nhật ký hoạt động"
      >
        <div className="space-y-4">
          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">Từ khóa</label>
            <div className="relative">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tài khoản, mã cửa hàng, nội dung..."
                className="w-full pl-3 pr-8 py-2 text-xs rounded-lg border border-slate-300"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">Phân hệ</label>
            <select
              value={moduleFilter}
              onChange={(e) => setModuleFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
            >
              <option value="ALL">-- Tất cả phân hệ --</option>
              <option value="QC_AUDIT">Phê duyệt QC (QC_AUDIT)</option>
              <option value="KAS_SURVEY">Khảo sát KAS (KAS_SURVEY)</option>
              <option value="ATTENDANCE">Chấm công (ATTENDANCE)</option>
              <option value="AUTH_SECURITY">Bảo mật &amp; Mật khẩu (AUTH_SECURITY)</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">Tháng</label>
            <input
              type="month"
              value={month === "ALL" ? "" : month}
              onChange={(e) => setMonth(e.target.value || "ALL")}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
            />
          </div>
        </div>
      </FilterDrawer>

      <ExportFilterModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        title="Xuất Nhật ký hoạt động hệ thống"
        endpoint="/admin/activity-logs/export"
        fallbackFilename="NhatKyHeThong.csv"
      />
    </div>
  );
}
