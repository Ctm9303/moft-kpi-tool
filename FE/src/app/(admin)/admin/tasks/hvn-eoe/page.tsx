"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { FilterTriggerButton, FilterDrawer } from "@/components/ui/FilterDrawer";
import { ExportFilterModal } from "@/components/shared/ExportFilterModal";
import { useToast } from "@/components/ui/Toast";
import { adminApi } from "@/lib/api";
import { auditStore } from "@/lib/auditStore";
import { formatDate } from "@/lib/utils";
import {
  Download,
  Upload,
  LayoutDashboard,
  Search,
  Filter,
  MapPin,
  Eye,
  Trash2,
  ExternalLink,
  Award,
  RefreshCw,
  Lock,
  Unlock,
} from "lucide-react";

export default function TasksHvnEoePage() {
  const { success, error, info } = useToast();
  const [isPeriodLocked, setIsPeriodLocked] = useState(false);
  const [audits, setAudits] = useState<any[]>([]);

  useEffect(() => {
    setIsPeriodLocked(auditStore.isPeriodLocked());
    const handleLock = (e: any) => setIsPeriodLocked(Boolean(e?.detail?.locked));
    window.addEventListener("moft_period_lock_changed", handleLock);
    return () => window.removeEventListener("moft_period_lock_changed", handleLock);
  }, []);

  const handleTogglePeriodLock = () => {
    const nextState = !isPeriodLocked;
    auditStore.setPeriodLock(nextState);
    setIsPeriodLocked(nextState);
    if (nextState) {
      info("Đã khóa kỳ nghiệm thu", "KAS sẽ chỉ xem được dữ liệu (Read-only), không thể chỉnh sửa hoặc nộp mới.");
    } else {
      success("Đã mở khóa kỳ", "KAS có thể tiếp tục khảo sát và gửi kết quả bình thường.");
    }
  };
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProvince, setSelectedProvince] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [selectedAccount, setSelectedAccount] = useState("ALL");
  const [selectedArea, setSelectedArea] = useState("ALL");
  const [selectedMonth, setSelectedMonth] = useState("ALL");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [totalTasks, setTotalTasks] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadAudits = useCallback(async (targetPage = page) => {
    setIsLoading(true);
    try {
      // 1. Đồng bộ các phiên audit do KAS nộp từ MySQL (kas_portal_audits) về auditStore
      const savedAuditsMap = await auditStore.syncFromServer();
      const localAudits = Object.values(savedAuditsMap).map((item, idx) => ({
        id: item.outletId,
        outlet_id: item.outletId,
        outlet_name: item.outletName,
        outlet: {
          id: item.outletId,
          name: item.outletName,
          address: item.outletAddress,
          province: item.outletAddress?.includes("Hà Nội") ? "Hà Nội" : (item.outletAddress?.includes("Quảng Ninh") ? "Quảng Ninh" : "Đà Nẵng"),
          account: item.outletName?.includes("WIN") ? "WIN+" : "COOP",
          tier: "Platinum",
        },
        auditor_name: item.auditorName || "Đoàn Anh Quân",
        status: item.status || "PENDING_QC",
        checkin_time: item.updatedAt || new Date().toISOString(),
        total_facings: item.nndPassedCount ?? 0,
        fair_share_percent: item.fsScore ?? 0,
      }));

      // 2. Tải thêm từ backend API
      let backendList: any[] = [];
      try {
        const res = await adminApi.getAudits({
          search: searchTerm,
          province: selectedProvince,
          status: selectedStatus,
          account: selectedAccount,
          area_id: selectedArea,
          month: selectedMonth,
          page: targetPage,
        });
        if (res.success && res.data) {
          backendList = res.data.data || res.data || [];
        }
      } catch {
        // Fallback gracefully
      }

      // 3. Hợp nhất: Đưa các bài KAS vừa nộp lên đầu danh sách để QC duyệt
      const localIds = new Set(localAudits.map((a) => a.id));
      const filteredBackend = backendList.filter((b) => !localIds.has(b.id));
      const combined = [...localAudits, ...filteredBackend];

      setAudits(combined);
      setTotalTasks(combined.length);
      setTotalPages(1);
    } catch (err: any) {
      error("Lỗi tải dữ liệu", err.message);
    } finally {
      setIsLoading(false);
    }
  }, [searchTerm, selectedProvince, selectedStatus, selectedAccount, selectedArea, selectedMonth, page, error]);

  useEffect(() => {
    loadAudits(1);
  }, [searchTerm, selectedProvince, selectedStatus, selectedAccount, selectedArea, selectedMonth]);

  const handleDelete = async () => {
    if (!deleteTargetId) return;
    setIsDeleting(true);
    try {
      const res = await adminApi.deleteAudit(deleteTargetId);
      if (res.success) {
        success("Đã xóa bản ghi khảo sát", `Mã phiên ${deleteTargetId} đã được gỡ khỏi hệ thống.`);
        setAudits((prev) => prev.filter((a) => a.id !== deleteTargetId));
      } else {
        error("Xóa thất bại", res.error || res.message);
      }
    } finally {
      setIsDeleting(false);
      setDeleteTargetId(null);
    }
  };

  const handleExport = () => {
    info("Xuất danh sách", "Đang kết xuất dữ liệu Master Tasks HVN EOE dạng file Excel .xlsx từ MySQL...");
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Danh sách tác vụ khảo sát (HVN EOE)"
        description="Quản lý và giám sát chi tiết toàn bộ các phiên khảo sát thực địa (Dữ liệu Live từ bảng `audits`)."
        breadcrumbs={[
          { label: "Smollan Admin", href: "/admin/dashboard" },
          { label: "Tác vụ HVN EOE" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <FilterTriggerButton
              onClick={() => setIsFilterOpen(true)}
              activeCount={
                (searchTerm.trim() ? 1 : 0) +
                (selectedProvince !== "ALL" ? 1 : 0) +
                (selectedStatus !== "ALL" ? 1 : 0) +
                (selectedAccount !== "ALL" ? 1 : 0) +
                (selectedArea !== "ALL" ? 1 : 0) +
                (selectedMonth !== "ALL" ? 1 : 0)
              }
            />
            <Button
              variant="outline"
              size="sm"
              onClick={handleTogglePeriodLock}
              className={`text-xs font-bold transition-all shadow-xs ${
                isPeriodLocked
                  ? "bg-rose-600 hover:bg-rose-700 text-white border-rose-700"
                  : "border-amber-400 text-amber-800 bg-amber-50 hover:bg-amber-100"
              }`}
            >
              {isPeriodLocked ? (
                <>
                  <Lock className="w-3.5 h-3.5 mr-1" />
                  KỲ ĐÃ KHÓA (MỞ KHÓA)
                </>
              ) : (
                <>
                  <Unlock className="w-3.5 h-3.5 mr-1" />
                  KHÓA KỲ NGHIỆM THU
                </>
              )}
            </Button>
            <Button variant="outline" size="sm" onClick={() => loadAudits(1)} className="text-xs">
              <RefreshCw className="w-3.5 h-3.5 mr-1" /> Làm mới
            </Button>
            <Link href="/admin/outlets">
              <Button variant="outline" size="sm" className="text-xs">
                <Upload className="w-3.5 h-3.5 mr-1.5" />
                Nhập danh sách (Import Excel)
              </Button>
            </Link>
            <Button size="sm" onClick={() => setIsExportModalOpen(true)} className="text-xs bg-[#4a1fd1] hover:bg-[#3c17b3] text-white font-semibold">
              <Download className="w-3.5 h-3.5 mr-1.5" />
              XUẤT DANH SÁCH
            </Button>
          </div>
        }
      />

      <FilterDrawer
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        onReset={() => {
          setSearchTerm("");
          setSelectedProvince("ALL");
          setSelectedStatus("ALL");
          setSelectedAccount("ALL");
          setSelectedArea("ALL");
          setSelectedMonth("ALL");
        }}
        onApply={() => loadAudits(1)}
        title="Lọc dữ liệu tác vụ HVN EOE"
      >
        <div>
          <label className="block font-semibold text-slate-700 mb-1.5">Tháng khảo sát</label>
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">-- Tất cả các tháng --</option>
            <option value="2026-07">Tháng 07/2026</option>
            <option value="2026-08">Tháng 08/2026</option>
            <option value="2026-09">Tháng 09/2026</option>
            <option value="2026-10">Tháng 10/2026</option>
            <option value="2026-11">Tháng 11/2026</option>
            <option value="2026-12">Tháng 12/2026</option>
          </select>
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1.5">Khu vực</label>
          <select
            value={selectedArea}
            onChange={(e) => setSelectedArea(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">-- Lựa chọn --</option>
            <option value="MF1">MF1 (Miền Nam)</option>
            <option value="MF2">MF2 (Miền Trung)</option>
            <option value="MF3">MF3 (Miền Bắc)</option>
          </select>
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1.5">Tỉnh/Thành phố</label>
          <select
            value={selectedProvince}
            onChange={(e) => setSelectedProvince(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">-- Tất cả Tỉnh/Thành phố --</option>
            <option value="Hồ Chí Minh">TP. Hồ Chí Minh</option>
            <option value="Đà Nẵng">TP. Đà Nẵng</option>
            <option value="Hà Nội">TP. Hà Nội</option>
            <option value="Cần Thơ">TP. Cần Thơ</option>
          </select>
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1.5">Trạng thái duyệt</label>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">-- Tất cả trạng thái --</option>
            <option value="APPROVED">Đã duyệt (APPROVED)</option>
            <option value="SUBMITTED">Chờ duyệt (SUBMITTED)</option>
            <option value="REJECTED">Từ chối (REJECTED)</option>
            <option value="NEEDS_PHOTO">Thiếu ảnh (NEEDS_PHOTO)</option>
          </select>
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1.5">Chuỗi cửa hàng</label>
          <select
            value={selectedAccount}
            onChange={(e) => setSelectedAccount(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">-- Tất cả chuỗi --</option>
            <option value="WIN">WINMART / WIN+</option>
            <option value="BHX">Bách Hóa Xanh (BHX)</option>
            <option value="COOP">Co.opmart / Co.opXtra</option>
            <option value="GO">GO! / Big C</option>
            <option value="AEON">AEON</option>
          </select>
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1.5">Tìm kiếm</label>
          <div className="relative">
            <input
              type="text"
              placeholder="Tên CH, mã CH, nhân viên MER..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-3 pr-9 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-indigo-500"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
          </div>
        </div>
      </FilterDrawer>

      <ExportFilterModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        title="Xuất danh sách tác vụ HVN EOE"
        endpoint="/admin/audits/export-excel"
        fallbackFilename="hvn_eoe_audits.xlsx"
        showAccount
        showArea
        showProvince
      />

      {/* Main Table */}
      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="p-6 space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : audits.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <p className="font-semibold text-sm">Không tìm thấy phiên khảo sát nào phù hợp.</p>
            <p className="text-xs mt-1">Thử xóa bộ lọc hoặc tìm kiếm theo từ khóa khác.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="p-3.5">Tỉnh/TP</th>
                  <th className="p-3.5">Nhân viên (MER)</th>
                  <th className="p-3.5">Cửa hàng (Store)</th>
                  <th className="p-3.5">Subaccount</th>
                  <th className="p-3.5 text-center">Perfect Store</th>
                  <th className="p-3.5 text-center">GEO Check</th>
                  <th className="p-3.5">Ngày khảo sát</th>
                  <th className="p-3.5">Trạng thái</th>
                  <th className="p-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {audits.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="p-3.5 font-medium text-slate-700 dark:text-slate-300">
                      {item.outlet?.province}
                      <div className="text-[10px] text-slate-400">{item.outlet?.district}</div>
                    </td>
                    <td className="p-3.5">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {item.merchandiser?.full_name || item.mer_id}
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono">{item.mer_id}</div>
                    </td>
                    <td className="p-3.5">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {item.outlet?.name}
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono">Mã: {item.outlet_id}</div>
                    </td>
                    <td className="p-3.5 font-medium text-slate-600 dark:text-slate-300">
                      <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-bold text-[10px]">
                        {item.outlet?.account}
                      </span>
                    </td>
                    <td className="p-3.5 text-center">
                      {item.status === "APPROVED" ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          <Award className="w-3 h-3" /> ĐẠT
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400 font-medium">Chưa đạt</span>
                      )}
                    </td>
                    <td className="p-3.5 text-center">
                      <a
                        href={`https://www.google.com/maps?q=${item.checkin_lat},${item.checkin_lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-blue-600 hover:text-blue-800 hover:underline font-semibold"
                        title={`Tọa độ: ${item.checkin_lat}, ${item.checkin_lng} (Lệch ${item.distance_meters}m)`}
                      >
                        <MapPin className="w-3.5 h-3.5 text-blue-500" />
                        <span>{item.distance_meters}m</span>
                      </a>
                    </td>
                    <td className="p-3.5 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      <div>{formatDate(item.checkin_time, true)}</div>
                      <div className="text-[10px] text-slate-400 font-mono">Phiên: {item.id}</div>
                    </td>
                    <td className="p-3.5">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="p-3.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link href={`/admin/tasks/hvn-eoe/${item.id}`}>
                          <Button variant="outline" size="sm" className="h-7 px-2.5 text-xs text-blue-600 hover:text-blue-700">
                            <Eye className="w-3 h-3 mr-1" />
                            XEM
                          </Button>
                        </Link>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteTargetId(item.id)}
                          className="h-7 w-7 p-0 text-slate-400 hover:text-red-600"
                          title="Xóa phiên khảo sát"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Bar */}
        <div className="p-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
          <div className="font-medium">
            Tổng cộng: <span className="font-bold text-slate-900 dark:text-white">{totalTasks.toLocaleString()}</span> tác vụ khảo sát
            {totalPages > 1 && ` (Trang ${page} / ${totalPages})`}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1 || isLoading}
              onClick={() => {
                const p = Math.max(1, page - 1);
                setPage(p);
                loadAudits(p);
              }}
              className="text-xs"
            >
              Trang trước
            </Button>
            <span className="text-xs font-semibold px-2">
              {page} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages || isLoading}
              onClick={() => {
                const p = Math.min(totalPages, page + 1);
                setPage(p);
                loadAudits(p);
              }}
              className="text-xs"
            >
              Trang sau
            </Button>
          </div>
        </div>
      </Card>

      {/* Confirm Delete Dialog */}
      <ConfirmDialog
        isOpen={!!deleteTargetId}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={handleDelete}
        title="Xác nhận xóa bản ghi khảo sát?"
        message={`Hành động này sẽ xóa vĩnh viễn kết quả khảo sát và toàn bộ ảnh chụp liên kết của phiên ${deleteTargetId} trong cơ sở dữ liệu MySQL. Thao tác này không thể hoàn tác.`}
        confirmText="Xóa vĩnh viễn"
        isDestructive
        isLoading={isDeleting}
      />
    </div>
  );
}
