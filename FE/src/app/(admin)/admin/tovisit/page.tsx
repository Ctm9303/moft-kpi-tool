"use client";

import React, { useState, useEffect, useCallback } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { Modal } from "@/components/ui/Modal";
import { FilterTriggerButton, FilterDrawer } from "@/components/ui/FilterDrawer";
import { ExportFilterModal } from "@/components/shared/ExportFilterModal";
import { BulkDeleteModal } from "@/components/shared/BulkDeleteModal";
import { ExcelImportModal, ExcelColumnDef } from "@/components/shared/ExcelImportModal";
import { useToast } from "@/components/ui/Toast";
import { adminApi, staffOrgApi } from "@/lib/api";
import {
  Sparkles,
  CalendarCheck,
  CheckCircle2,
  Trash2,
  RefreshCw,
  Plus,
  Upload,
  FileSpreadsheet,
  Download,
  Send,
  Search,
} from "lucide-react";

export default function ToVisitPlanPage() {
  const { success, error, info } = useToast();
  const [plans, setPlans] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeVisitType, setActiveVisitType] = useState<"ALL" | "1" | "2">("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("ALL");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false);
  const [isRunningGreedy, setIsRunningGreedy] = useState(false);
  const [isRunFileModalOpen, setIsRunFileModalOpen] = useState(false);
  const [selectedOutletFile, setSelectedOutletFile] = useState<File | null>(null);
  const [isRunningFile, setIsRunningFile] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);

  const handleExportSelectStore = () => {
    const apiBase = process.env.NEXT_PUBLIC_API_URL || "/api/v1";
    window.open(`${apiBase}/admin/tovisit/export-excel`, "_blank");
  };

  const handlePublishToKas = async () => {
    setIsPublishing(true);
    try {
      const res = await staffOrgApi.publishToVisitToKas();
      if (res.success) {
        success("Đã đẩy lên Portal KAS!", res.message || "Danh sách cửa hàng đã đồng bộ sang Portal của KAS và Cửa hàng làm việc.");
      } else {
        error("Upload thất bại", res.error || res.message);
      }
    } catch (err: any) {
      error("Lỗi upload lên Portal KAS", err.message);
    } finally {
      setIsPublishing(false);
    }
  };

  const loadPlans = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await adminApi.getToVisitPlans({
        tovisit_type: activeVisitType !== "ALL" ? activeVisitType : undefined,
        month_year: selectedMonth !== "ALL" ? Number(selectedMonth.replace("-", "")) : undefined,
      });

      if (res.success && res.data) {
        setPlans(res.data.data || res.data || []);
      }
    } catch (err: any) {
      error("Lỗi tải kế hoạch ToVisit", err.message);
    } finally {
      setIsLoading(false);
    }
  }, [activeVisitType, selectedMonth, error]);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  const handleRunGreedyAlgorithm = async () => {
    setIsRunningGreedy(true);
    try {
      const res = await adminApi.runGreedyToVisit(202611);
      if (res.success) {
        success(
          "Thuật toán Greedy ToVisit chạy thành công trên MySQL!",
          res.message || "Đã phân bổ kế hoạch ToVisit phủ 100% MER và cân bằng Quota KAS."
        );
        loadPlans();
      } else {
        error("Chạy thuật toán thất bại", res.error || res.message);
      }
    } finally {
      setIsRunningGreedy(false);
    }
  };

  const handleRunGreedyWithFile = async (fileToUpload?: File) => {
    const f = fileToUpload || selectedOutletFile;
    if (!f) {
      error("Chưa chọn file", "Vui lòng chọn tập tin Outlet List (.xlsx, .csv).");
      return;
    }
    setIsRunningFile(true);
    try {
      const fd = new FormData();
      fd.append("file", f);
      fd.append("month_year", "202611");

      const res = await adminApi.runGreedyToVisit(fd);
      if (res.success) {
        success("Chạy Priority từ file thành công!", res.message);
        setIsRunFileModalOpen(false);
        setSelectedOutletFile(null);
        loadPlans();
      } else {
        error("Chạy thất bại", res.error || res.message);
      }
    } catch (err: any) {
      error("Lỗi chạy Priority", err.message);
    } finally {
      setIsRunningFile(false);
    }
  };

  const TOVISIT_IMPORT_COLUMNS: ExcelColumnDef[] = [
    { name: "Mã cửa hàng", type: "string", required: true },
    { name: "Tên cửa hàng", type: "string", required: true },
    { name: "Nhóm cửa hàng", type: "string" },
    { name: "Khu vực", type: "string" },
    { name: "Tỉnh/Thành phố", type: "string" },
    { name: "Phân hạng (Tier)", type: "string" },
    { name: "Phân khúc (Segment)", type: "string" },
    { name: "KAS phụ trách", type: "string" },
    { name: "MER phụ trách", type: "string" },
    { name: "Độ ưu tiên (Priority)", type: "number" },
    { name: "Loại ToVisit", type: "string" },
    { name: "Ngày viếng thăm", type: "date" },
  ];

  const handleDeletePlan = async (id: number) => {
    try {
      const res = await adminApi.deleteToVisitPlan(id);
      if (res.success) {
        success("Đã xóa", `Kế hoạch ToVisit #${id} đã được gỡ.`);
        setPlans((prev) => prev.filter((p) => p.id !== id));
      }
    } catch (err: any) {
      error("Xóa thất bại", err.message);
    }
  };

  const toVisit1Count = plans.filter((p) => p.tovisit_type === 1 || p.tovisit_type === "TOVISIT_1").length;
  const toVisit2Count = plans.filter((p) => p.tovisit_type === 2 || p.tovisit_type === "TOVISIT_2").length;

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Kế hoạch Viếng thăm ToVisit (Greedy Optimizer - Live MySQL)"
        description="Thuật toán Greedy tự động tối ưu hóa tuyến bán hàng: Cân bằng Quota KAS, phủ 100% MER và phân cấp ưu tiên P1..P10."
        breadcrumbs={[
          { label: "Smollan Admin", href: "/admin/dashboard" },
          { label: "Kế hoạch ToVisit" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={loadPlans} className="text-xs">
              <RefreshCw className="w-3.5 h-3.5 mr-1" /> Làm mới
            </Button>
            <FilterTriggerButton
              onClick={() => setIsFilterOpen(true)}
              activeCount={(searchTerm.trim() ? 1 : 0) + (activeVisitType !== "ALL" ? 1 : 0) + (selectedMonth !== "ALL" ? 1 : 0)}
            />
            <Button
              size="sm"
              onClick={() => setIsExportModalOpen(true)}
              className="text-xs bg-[#4a1fd1] hover:bg-[#3c17b3] text-white font-semibold"
            >
              <Download className="w-3.5 h-3.5 mr-1" /> Xuất Select Store
            </Button>
            <Button
              size="sm"
              onClick={() => setIsBulkDeleteOpen(true)}
              className="text-xs bg-rose-600 hover:bg-rose-700 text-white font-bold shadow-xs"
              title="Xóa toàn bộ kế hoạch ToVisit hoặc xóa theo điều kiện lọc"
            >
              <Trash2 className="w-3.5 h-3.5 mr-1" /> XÓA
            </Button>
            <Button
              size="sm"
              onClick={handlePublishToKas}
              isLoading={isPublishing}
              className="text-xs bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-xs"
            >
              <Send className="w-3.5 h-3.5 mr-1.5" /> Upload lên Portal KAS
            </Button>
            <Button
              onClick={() => setIsRunFileModalOpen(true)}
              className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs"
              size="sm"
            >
              <Upload className="w-3.5 h-3.5 mr-1.5" /> Chạy Priority Bằng File Outlet
            </Button>
            <Button
              onClick={handleRunGreedyAlgorithm}
              isLoading={isRunningGreedy}
              className="text-xs bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 shadow-md font-bold"
              size="sm"
            >
              <Sparkles className="w-3.5 h-3.5 mr-1.5" /> Chạy Lại Từ CSDL
            </Button>
          </div>
        }
      />

      <FilterDrawer
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        onReset={() => {
          setSearchTerm("");
          setActiveVisitType("ALL");
          setSelectedMonth("ALL");
        }}
        title="Lọc kế hoạch ToVisit"
      >
        <div>
          <label className="block font-semibold text-slate-700 mb-1.5">Tháng kế hoạch</label>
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
          <label className="block font-semibold text-slate-700 mb-1.5">Loại tuyến viếng thăm</label>
          <select
            value={activeVisitType}
            onChange={(e) => setActiveVisitType(e.target.value as "ALL" | "1" | "2")}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">-- Tất cả tuyến (T1 &amp; T2) --</option>
            <option value="1">ToVisit 1 - Chính thức (T1)</option>
            <option value="2">ToVisit 2 - Dự phòng (T2)</option>
          </select>
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1.5">Tìm kiếm</label>
          <div className="relative">
            <input
              type="text"
              placeholder="Mã CH, tên cửa hàng, địa chỉ, MER..."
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
        title="Xuất kế hoạch ToVisit (Select Store)"
        endpoint="/admin/tovisit/export-excel"
        fallbackFilename="select_store_tovisit.xlsx"
        showAccount
        showArea
        showProvince
        showToVisitType
      />

      <BulkDeleteModal
        isOpen={isBulkDeleteOpen}
        onClose={() => setIsBulkDeleteOpen(false)}
        entityLabel="kế hoạch ToVisit"
        showToVisitType
        showTier
        showArea
        showProvince
        searchPlaceholder="Để trống để xóa tất cả, hoặc nhập mã / tên cửa hàng..."
        onConfirmDelete={(payload) => adminApi.bulkDeleteToVisit(payload)}
        onSuccess={() => loadPlans()}
      />

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-l-4 border-l-blue-600">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase">ToVisit 1 (Chính thức)</p>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                {toVisit1Count} lượt
              </h3>
              <p className="text-[11px] text-blue-600 font-medium">Ưu tiên cao nhất (P1..P4)</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              T1
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-amber-500">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase">ToVisit 2 (Dự phòng)</p>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                {toVisit2Count} lượt
              </h3>
              <p className="text-[11px] text-amber-600 font-medium">Thay thế khi khách từ chối (P5..P10)</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
              T2
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-emerald-600">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase">Tỷ lệ bao phủ MER</p>
              <h3 className="text-2xl font-black text-emerald-600 mt-1">100%</h3>
              <p className="text-[11px] text-emerald-600 font-medium">Cân bằng Quota KAS tự động</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs Filter */}
      <div className="flex items-center space-x-2 border-b border-slate-200">
        <button
          onClick={() => setActiveVisitType("ALL")}
          className={`px-4 py-2 text-xs font-bold border-b-2 transition-colors ${
            activeVisitType === "ALL"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          Tất cả kế hoạch ({plans.length})
        </button>
        <button
          onClick={() => setActiveVisitType("1")}
          className={`px-4 py-2 text-xs font-bold border-b-2 transition-colors ${
            activeVisitType === "1"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          ToVisit 1 - Cửa hàng Chính thức (T1)
        </button>
        <button
          onClick={() => setActiveVisitType("2")}
          className={`px-4 py-2 text-xs font-bold border-b-2 transition-colors ${
            activeVisitType === "2"
              ? "border-amber-600 text-amber-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          ToVisit 2 - Cửa hàng Dự phòng (T2)
        </button>
      </div>

      {/* Table */}
      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="p-6 space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : plans.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <p className="font-semibold text-sm">Chưa có kế hoạch viếng thăm ToVisit nào trong MySQL.</p>
            <Button size="sm" onClick={handleRunGreedyAlgorithm} className="mt-3 text-xs bg-blue-600">
              <Sparkles className="w-3.5 h-3.5 mr-1" /> Chạy Greedy tự động sinh kế hoạch ngay
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
                <tr>
                  <th className="p-3.5">Mã Điểm Bán</th>
                  <th className="p-3.5">Tên Cửa Hàng</th>
                  <th className="p-3.5">Địa Chỉ Điểm Bán</th>
                  <th className="p-3.5">Nhân viên phụ trách (MER)</th>
                  <th className="p-3.5 text-center">Loại Tuyến</th>
                  <th className="p-3.5 text-center">Độ Ưu Tiên</th>
                  <th className="p-3.5 text-right">Thao Tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {plans
                  .filter((plan) => {
                    const q = searchTerm.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      String(plan.outlet_id || "").toLowerCase().includes(q) ||
                      String(plan.outlet?.name || "").toLowerCase().includes(q) ||
                      String(plan.outlet?.address || "").toLowerCase().includes(q) ||
                      String(plan.merchandiser?.full_name || plan.mer_id || "").toLowerCase().includes(q)
                    );
                  })
                  .map((plan) => (
                  <tr key={plan.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="p-3.5 font-mono font-bold text-blue-600">{plan.outlet_id}</td>
                    <td className="p-3.5 font-bold text-slate-900">{plan.outlet?.name || plan.outlet_id}</td>
                    <td className="p-3.5 text-slate-500">{plan.outlet?.address || "—"}</td>
                    <td className="p-3.5">
                      <span className="font-semibold text-slate-800">
                        {plan.merchandiser?.full_name || plan.mer_id}
                      </span>
                    </td>
                    <td className="p-3.5 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        plan.tovisit_type === 1 || plan.tovisit_type === "TOVISIT_1"
                          ? "bg-blue-50 text-blue-700 border border-blue-200"
                          : "bg-amber-50 text-amber-700 border border-amber-200"
                      }`}>
                        {plan.tovisit_type === 1 ? "TOVISIT_1 (Chính thức)" : "TOVISIT_2 (Dự phòng)"}
                      </span>
                    </td>
                    <td className="p-3.5 text-center">
                      <span className="font-mono font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                        P{plan.priority}
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeletePlan(plan.id)}
                        className="h-7 w-7 p-0 text-slate-400 hover:text-red-600"
                        title="Xóa kế hoạch này"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Modal Chạy Priority Bằng File Outlet List (Chuẩn Smollan) */}
      <ExcelImportModal
        isOpen={isRunFileModalOpen}
        onClose={() => setIsRunFileModalOpen(false)}
        title="NHẬP DỮ LIỆU TOVISIT (PRIORITY)"
        sheetName="sheet_1"
        columns={TOVISIT_IMPORT_COLUMNS}
        templateUrl={`${process.env.NEXT_PUBLIC_API_URL || "/api/v1"}/admin/tovisit/export-excel`}
        onUpload={async (file) => handleRunGreedyWithFile(file)}
        isUploading={isRunningFile}
      />
    </div>
  );
}
