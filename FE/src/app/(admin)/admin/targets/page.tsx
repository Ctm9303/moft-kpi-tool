"use client";

import React, { useState, useEffect, useCallback } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { Modal } from "@/components/ui/Modal";
import { FilterTriggerButton, FilterDrawer } from "@/components/ui/FilterDrawer";
import { ExcelImportModal, ExcelColumnDef } from "@/components/shared/ExcelImportModal";
import { useToast } from "@/components/ui/Toast";
import { adminApi } from "@/lib/api";
import {
  Target,
  Upload,
  Download,
  FileSpreadsheet,
  CheckCircle2,
  Search,
  Filter,
  Sparkles,
  Layers,
  ArrowRight,
  TrendingUp,
  Store,
  RefreshCw,
} from "lucide-react";

export default function TargetManagementPage() {
  const { success, error, info } = useToast();

  const [activeTab, setActiveTab] = useState<"kpi" | "nnd">("kpi");
  const [isLoading, setIsLoading] = useState(true);

  // All-KPI list
  const [kpiTargets, setKpiTargets] = useState<any[]>([]);
  const [kpiPage, setKpiPage] = useState(1);
  const [kpiTotal, setKpiTotal] = useState(0);
  const [kpiTotalPages, setKpiTotalPages] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  // NND list
  const [nndTargets, setNndTargets] = useState<any[]>([]);
  const [nndPage, setNndPage] = useState(1);
  const [nndTotal, setNndTotal] = useState(0);
  const [nndTotalPages, setNndTotalPages] = useState(1);

  // Summary stats
  const [summary, setSummary] = useState({
    total_targets: 0,
    avg_planogram: 0,
    avg_fair_share: 0,
    total_nnd_rules: 0,
  });

  // Upload modal states
  const [isKpiModalOpen, setIsKpiModalOpen] = useState(false);
  const [isNndModalOpen, setIsNndModalOpen] = useState(false);
  const [isAutoKpiModalOpen, setIsAutoKpiModalOpen] = useState(false);
  const [isAutoKpiLoading, setIsAutoKpiLoading] = useState(false);
  const [fsFile, setFsFile] = useState<File | null>(null);
  const [outletFile, setOutletFile] = useState<File | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const loadKpiTargets = useCallback(async (targetPage = kpiPage) => {
    setIsLoading(true);
    try {
      const res = await adminApi.getTargets({
        search: searchTerm,
        page: targetPage,
      });

      if (res.success && res.data) {
        const p = res.data.targets;
        setKpiTargets(p.data || []);
        setKpiTotal(p.total || 0);
        setKpiTotalPages(p.last_page || 1);
        if (res.data.summary) {
          setSummary(res.data.summary);
        }
      }
    } catch (err: any) {
      error("Lỗi tải danh mục Target", err.message);
    } finally {
      setIsLoading(false);
    }
  }, [searchTerm, kpiPage, error]);

  const loadNndTargets = useCallback(async (targetPage = nndPage) => {
    try {
      const res = await adminApi.getNndTargets({ page: targetPage });
      if (res.success && res.data) {
        setNndTargets(res.data.data || []);
        setNndTotal(res.data.total || 0);
        setNndTotalPages(res.data.last_page || 1);
      }
    } catch (err: any) {
      console.error(err);
    }
  }, [nndPage]);

  useEffect(() => {
    loadKpiTargets(1);
    loadNndTargets(1);
  }, [searchTerm]);

  // Handle All-KPI Upload
  const handleUploadAllKpi = async (fileToUpload?: File) => {
    const f = fileToUpload || selectedFile;
    if (!f) {
      error("Chưa chọn file", "Vui lòng chọn tập tin All-KPI (.csv, .xlsx).");
      return;
    }
    setIsUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", f);
      const res = await adminApi.importAllKpi(fd);
      if (res.success) {
        success("Nạp Target All-KPI thành công", res.message);
        setIsKpiModalOpen(false);
        setSelectedFile(null);
        loadKpiTargets(1);
      } else {
        error("Nạp thất bại", res.error || res.message);
      }
    } catch (err: any) {
      error("Lỗi nạp file", err.message);
    } finally {
      setIsUploading(false);
    }
  };

  // Handle NND Upload
  const handleUploadNnd = async (fileToUpload?: File) => {
    const f = fileToUpload || selectedFile;
    if (!f) {
      error("Chưa chọn file", "Vui lòng chọn tập tin Target NND (.csv, .xlsx).");
      return;
    }
    setIsUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", f);
      const res = await adminApi.importNnd(fd);
      if (res.success) {
        success("Nạp Target NND thành công", res.message);
        setIsNndModalOpen(false);
        setSelectedFile(null);
        loadNndTargets(1);
        loadKpiTargets(1);
      } else {
        error("Nạp thất bại", res.error || res.message);
      }
    } catch (err: any) {
      error("Lỗi nạp file", err.message);
    } finally {
      setIsUploading(false);
    }
  };

  const KPI_IMPORT_COLUMNS: ExcelColumnDef[] = [
    { name: "Store code", description: "Mã cửa hàng", type: "string", required: true },
    { name: "Year", type: "number", required: true },
    { name: "Month", type: "number", required: true },
    { name: "FS", description: "Target Fair Share (%)", type: "number" },
    { name: "FS 2", type: "number" },
    { name: "FS 3", type: "number" },
    { name: "Planogram", type: "string" },
  ];

  const NND_IMPORT_COLUMNS: ExcelColumnDef[] = [
    { name: "Year", type: "number", required: true },
    { name: "Month", type: "number", required: true },
    { name: "Province Special", type: "string" },
    { name: "Province", type: "string" },
    { name: "Segment", type: "string" },
    { name: "Group", type: "string" },
    { name: "Sub group", type: "string" },
    { name: "Account", type: "string" },
    { name: "Store Segment", type: "string" },
    { name: "Product code", type: "string", required: true },
    { name: "Target", type: "number" },
    { name: "Can", type: "boolean" },
    { name: "Pack", type: "boolean" },
    { name: "Carton", type: "boolean" },
  ];

  // Handle Auto Allocate All-KPI
  const handleAutoAllocateKpi = async () => {
    setIsAutoKpiLoading(true);
    try {
      const fd = new FormData();
      if (fsFile) fd.append("file_fs", fsFile);
      if (outletFile) fd.append("file_outlet", outletFile);
      fd.append("month_year", "202611");

      const res = await adminApi.autoAllocateKpi(fd);
      if (res.success) {
        success("Tự động phân bổ All-KPI thành công!", res.message);
        setIsAutoKpiModalOpen(false);
        setFsFile(null);
        setOutletFile(null);
        loadKpiTargets(1);
      } else {
        error("Phân bổ thất bại", res.error || res.message);
      }
    } catch (err: any) {
      error("Lỗi phân bổ KPI", err.message);
    } finally {
      setIsAutoKpiLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Quản lý Chỉ tiêu Target (NND & All-KPI)"
        description="Nạp file chỉ tiêu phân bổ điểm bán hàng tháng (Planogram, Fair Share, NND Matrix) để hệ thống HeiView tự động đối soát và tính toán tỷ lệ tuân thủ."
        breadcrumbs={[
          { label: "Smollan Admin", href: "/admin/dashboard" },
          { label: "Quản lý Target" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                loadKpiTargets(1);
                loadNndTargets(1);
              }}
              className="text-xs"
            >
              <RefreshCw className="w-3.5 h-3.5 mr-1" /> Làm mới
            </Button>
            <FilterTriggerButton
              onClick={() => setIsFilterOpen(true)}
              activeCount={searchTerm.trim() ? 1 : 0}
            />
            <Button
              onClick={() => setIsKpiModalOpen(true)}
              className="text-xs bg-blue-600 hover:bg-blue-700"
              size="sm"
            >
              <Upload className="w-3.5 h-3.5 mr-1.5" /> Nạp Target All-KPI
            </Button>
            <Button
              onClick={() => setIsNndModalOpen(true)}
              className="text-xs bg-emerald-600 hover:bg-emerald-700"
              size="sm"
            >
              <Upload className="w-3.5 h-3.5 mr-1.5" /> Nạp Target NND
            </Button>
            <Button
              onClick={() => setIsAutoKpiModalOpen(true)}
              className="text-xs bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold shadow-xs"
              size="sm"
            >
              <Sparkles className="w-3.5 h-3.5 mr-1.5" /> Auto Phân Bổ All-KPI
            </Button>
          </div>
        }
      />

      <FilterDrawer
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        onReset={() => {
          setSearchTerm("");
        }}
        onApply={() => loadKpiTargets(1)}
        title="Lọc dữ liệu Target"
      >
        <div>
          <label className="block font-semibold text-slate-700 mb-1.5">Chế độ xem</label>
          <select
            value={activeTab}
            onChange={(e) => setActiveTab(e.target.value as "kpi" | "nnd")}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-indigo-500"
          >
            <option value="kpi">1. Target All-KPI Cửa Hàng</option>
            <option value="nnd">2. Ma Trận Target NND</option>
          </select>
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1.5">Tìm kiếm</label>
          <div className="relative">
            <input
              type="text"
              placeholder="Mã cửa hàng, tên cửa hàng..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-3 pr-9 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-indigo-500"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
          </div>
        </div>
      </FilterDrawer>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4 bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Tổng Cửa Hàng có Target
            </span>
            <Store className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-black text-slate-900 mt-2">
            {summary.total_targets.toLocaleString()}
          </p>
          <span className="text-[10px] text-slate-400 mt-0.5 block">
            Điểm bán đã thiết lập KPI tháng
          </span>
        </Card>

        <Card className="p-4 bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Target Planogram TB
            </span>
            <Layers className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-slate-900 mt-2">
            {summary.avg_planogram} <span className="text-xs font-normal text-slate-500">facings</span>
          </p>
          <span className="text-[10px] text-slate-400 mt-0.5 block">
            Chỉ tiêu mặt trưng bày trung bình
          </span>
        </Card>

        <Card className="p-4 bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Target Fair Share (TB)
            </span>
            <TrendingUp className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-black text-slate-900 mt-2">
            {summary.avg_fair_share}%
          </p>
          <span className="text-[10px] text-slate-400 mt-0.5 block">
            Tỷ lệ diện tích quầy kệ chuẩn
          </span>
        </Card>

        <Card className="p-4 bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Quy Tắc Target NND
            </span>
            <Target className="w-4 h-4 text-purple-600" />
          </div>
          <p className="text-2xl font-black text-slate-900 mt-2">
            {summary.total_nnd_rules.toLocaleString()}
          </p>
          <span className="text-[10px] text-slate-400 mt-0.5 block">
            Ma trận phân bổ SKU theo Tier/Chuỗi
          </span>
        </Card>
      </div>

      {/* Tabs Switcher */}
      <div className="flex items-center space-x-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => {
            setActiveTab("kpi");
            loadKpiTargets(1);
          }}
          className={`px-4 py-2 text-xs font-bold transition-colors border-b-2 cursor-pointer ${
            activeTab === "kpi"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          1. Target All-KPI Cửa Hàng ({kpiTotal.toLocaleString()})
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab("nnd");
            loadNndTargets(1);
          }}
          className={`px-4 py-2 text-xs font-bold transition-colors border-b-2 cursor-pointer ${
            activeTab === "nnd"
              ? "border-emerald-600 text-emerald-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          2. Ma Trận Target NND ({nndTotal.toLocaleString()} quy tắc)
        </button>
      </div>

      {/* TAB 1: ALL-KPI TARGET TABLE */}
      {activeTab === "kpi" && (
        <Card className="overflow-hidden">
          {isLoading ? (
            <div className="p-6 space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : kpiTargets.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              <p className="font-semibold text-sm">Chưa có dữ liệu Target nào trong hệ thống.</p>
              <Button
                size="sm"
                onClick={() => setIsKpiModalOpen(true)}
                className="mt-3 text-xs bg-blue-600"
              >
                <Upload className="w-3.5 h-3.5 mr-1" /> Nạp Target All-KPI đầu tiên
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
                  <tr>
                    <th className="p-3.5">Mã Cửa Hàng (Store Code)</th>
                    <th className="p-3.5">Tên Cửa Hàng</th>
                    <th className="p-3.5">Chuỗi (Account)</th>
                    <th className="p-3.5 text-center">Phân Hạng</th>
                    <th className="p-3.5 text-center">Kênh</th>
                    <th className="p-3.5 text-center bg-blue-50/50 text-blue-700">Target Planogram (Facings)</th>
                    <th className="p-3.5 text-center bg-emerald-50/50 text-emerald-700">Target Fair Share (%)</th>
                    <th className="p-3.5 text-center">FS 2</th>
                    <th className="p-3.5 text-center">FS 3</th>
                    <th className="p-3.5 text-center">Tháng KPI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {kpiTargets.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="p-3.5 font-mono font-bold text-blue-600">{item.outlet_id}</td>
                      <td className="p-3.5 font-bold text-slate-900">{item.outlet?.name || "N/A"}</td>
                      <td className="p-3.5 font-medium text-slate-600">
                        <span className="px-2 py-0.5 rounded bg-slate-100 font-semibold text-[10px]">
                          {item.outlet?.account || "Others"}
                        </span>
                      </td>
                      <td className="p-3.5 text-center font-bold text-slate-700">
                        {item.outlet?.tier || "Silver"}
                      </td>
                      <td className="p-3.5 text-center font-medium text-slate-600">
                        {item.outlet?.segment || "Mini"}
                      </td>
                      <td className="p-3.5 text-center font-black text-blue-700 bg-blue-50/30 text-sm">
                        {item.target_planogram_facings || 0}
                      </td>
                      <td className="p-3.5 text-center font-black text-emerald-700 bg-emerald-50/30 text-sm">
                        {item.target_fair_share_pct || 0}%
                      </td>
                      <td className="p-3.5 text-center text-slate-500 font-mono">
                        {item.fs_2 ? `${item.fs_2}%` : "—"}
                      </td>
                      <td className="p-3.5 text-center text-slate-500 font-mono">
                        {item.fs_3 ? `${item.fs_3}%` : "—"}
                      </td>
                      <td className="p-3.5 text-center font-mono text-slate-600">
                        {item.month_year}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          <div className="p-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-600">
            <div className="font-medium">
              Tổng cộng: <span className="font-bold text-slate-900">{kpiTotal.toLocaleString()}</span> cửa hàng
              {kpiTotalPages > 1 && ` (Trang ${kpiPage} / ${kpiTotalPages})`}
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={kpiPage <= 1 || isLoading}
                onClick={() => {
                  const p = Math.max(1, kpiPage - 1);
                  setKpiPage(p);
                  loadKpiTargets(p);
                }}
                className="text-xs"
              >
                Trang trước
              </Button>
              <span className="text-xs font-semibold px-2">
                {kpiPage} / {kpiTotalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={kpiPage >= kpiTotalPages || isLoading}
                onClick={() => {
                  const p = Math.min(kpiTotalPages, kpiPage + 1);
                  setKpiPage(p);
                  loadKpiTargets(p);
                }}
                className="text-xs"
              >
                Trang sau
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* TAB 2: NND MATRIX TARGET TABLE */}
      {activeTab === "nnd" && (
        <Card className="overflow-hidden">
          <CardHeader className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div className="text-xs font-bold text-slate-700">
              Bảng quy tắc phân bổ SKU Nhãn Nước Danh Mục (NND Matrix)
            </div>
            <div className="text-xs text-slate-500">
              Định dạng 14 cột chuẩn: Vùng, Kênh, Chuỗi, Phân hạng, Mã SKU, Target
            </div>
          </CardHeader>

          {nndTargets.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              <p className="font-semibold text-sm">Chưa nạp ma trận Target NND nào.</p>
              <Button
                size="sm"
                onClick={() => setIsNndModalOpen(true)}
                className="mt-3 text-xs bg-emerald-600"
              >
                <Upload className="w-3.5 h-3.5 mr-1" /> Nạp file Target NND (CSV / XLSX)
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
                  <tr>
                    <th className="p-3.5">Vùng (Province)</th>
                    <th className="p-3.5 text-center">Kênh</th>
                    <th className="p-3.5">Chuỗi (Account)</th>
                    <th className="p-3.5 text-center">Phân Hạng (Tier)</th>
                    <th className="p-3.5">Mã SKU (Product Code)</th>
                    <th className="p-3.5 text-center bg-purple-50 text-purple-700">Target</th>
                    <th className="p-3.5 text-center">Lon (Can)</th>
                    <th className="p-3.5 text-center">Lốc (Pack)</th>
                    <th className="p-3.5 text-center">Thùng (Carton)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {nndTargets.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="p-3.5 font-bold text-slate-800">{item.province}</td>
                      <td className="p-3.5 text-center font-medium text-slate-600">{item.segment}</td>
                      <td className="p-3.5 font-bold text-slate-900">{item.account}</td>
                      <td className="p-3.5 text-center font-semibold text-blue-600">{item.tier}</td>
                      <td className="p-3.5 font-mono font-bold text-indigo-600">{item.product_code}</td>
                      <td className="p-3.5 text-center font-black text-purple-700 bg-purple-50/50 text-sm">
                        {item.target_qty}
                      </td>
                      <td className="p-3.5 text-center">
                        {item.has_can ? (
                          <span className="text-emerald-600 font-bold">✓</span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="p-3.5 text-center">
                        {item.has_pack ? (
                          <span className="text-emerald-600 font-bold">✓</span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="p-3.5 text-center">
                        {item.has_carton ? (
                          <span className="text-emerald-600 font-bold">✓</span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination NND */}
          <div className="p-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-600">
            <div className="font-medium">
              Tổng cộng: <span className="font-bold text-slate-900">{nndTotal.toLocaleString()}</span> quy tắc NND
              {nndTotalPages > 1 && ` (Trang ${nndPage} / ${nndTotalPages})`}
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={nndPage <= 1}
                onClick={() => {
                  const p = Math.max(1, nndPage - 1);
                  setNndPage(p);
                  loadNndTargets(p);
                }}
                className="text-xs"
              >
                Trang trước
              </Button>
              <span className="text-xs font-semibold px-2">
                {nndPage} / {nndTotalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={nndPage >= nndTotalPages}
                onClick={() => {
                  const p = Math.min(nndTotalPages, nndPage + 1);
                  setNndPage(p);
                  loadNndTargets(p);
                }}
                className="text-xs"
              >
                Trang sau
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* MODAL 1: Upload All-KPI Target (Chuẩn Smollan) */}
      <ExcelImportModal
        isOpen={isKpiModalOpen}
        onClose={() => setIsKpiModalOpen(false)}
        title="NHẬP DỮ LIỆU TARGET ALL-KPI"
        sheetName="sheet_1"
        columns={KPI_IMPORT_COLUMNS}
        onUpload={async (file) => handleUploadAllKpi(file)}
        isUploading={isUploading}
      />

      {/* MODAL 2: Upload NND Target (Chuẩn Smollan) */}
      <ExcelImportModal
        isOpen={isNndModalOpen}
        onClose={() => setIsNndModalOpen(false)}
        title="NHẬP DỮ LIỆU TARGET NND"
        sheetName="sheet_1"
        columns={NND_IMPORT_COLUMNS}
        onUpload={async (file) => handleUploadNnd(file)}
        isUploading={isUploading}
      />

      {/* MODAL 3: Auto Phân Bổ All-KPI */}
      <Modal
        isOpen={isAutoKpiModalOpen}
        onClose={() => setIsAutoKpiModalOpen(false)}
        title="Tự Động Phân Bổ All-KPI Cho Các Cửa Hàng (Đồng Bộ HeiView)"
      >
        <div className="space-y-4 text-xs">
          <div className="p-3 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-900 space-y-1">
            <p className="font-bold flex items-center gap-1.5 text-sm text-indigo-800">
              <Sparkles className="w-4 h-4 text-indigo-600" /> Cơ chế Phân bổ All-KPI Tự động:
            </p>
            <p>• <strong>Cửa hàng đã có Target tháng này:</strong> Giữ nguyên chỉ tiêu, không ghi đè.</p>
            <p>• <strong>Cửa hàng mới / chưa có Target:</strong> Lấy chỉ tiêu FS từ bảng <code>2026_FS.xlsx</code> (hoặc file tải lên) và Planogram từ file Outlet List.</p>
            <p>• <strong>Phạm vi tinh gọn:</strong> Chỉ tập trung các chỉ tiêu NND, FS, Price Com, Planogram (đã loại bỏ SOD và Visibility).</p>
            <p>• Sau khi hoàn tất, Cổng đối tác <strong>HeiView Portal</strong> sẽ hiển thị đầy đủ data chỉ tiêu chuẩn xác.</p>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                1. File Target FS (Tùy chọn tải lên nếu muốn dùng file mới, mặc định dùng 2026_FS.xlsx của hệ thống)
              </label>
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={(e) => setFsFile(e.target.files?.[0] || null)}
                className="w-full text-xs p-1.5 border border-slate-300 rounded-lg bg-white"
              />
              {fsFile && <p className="text-[11px] text-emerald-600 mt-1 font-semibold">Đã chọn: {fsFile.name}</p>}
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                2. File Outlet List (Tùy chọn tải lên để lấy cột Planogram thực tế theo CH)
              </label>
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={(e) => setOutletFile(e.target.files?.[0] || null)}
                className="w-full text-xs p-1.5 border border-slate-300 rounded-lg bg-white"
              />
              {outletFile && <p className="text-[11px] text-emerald-600 mt-1 font-semibold">Đã chọn: {outletFile.name}</p>}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsAutoKpiModalOpen(false)}
              className="text-xs"
            >
              Hủy bỏ
            </Button>
            <Button
              size="sm"
              onClick={handleAutoAllocateKpi}
              isLoading={isAutoKpiLoading}
              className="text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-bold"
            >
              <Sparkles className="w-3.5 h-3.5 mr-1" /> Chạy Phân Bổ All-KPI
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
