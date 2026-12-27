"use client";

import React, { useState, useEffect, useCallback } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { FilterTriggerButton, FilterDrawer } from "@/components/ui/FilterDrawer";
import { ExportFilterModal } from "@/components/shared/ExportFilterModal";
import { BulkDeleteModal } from "@/components/shared/BulkDeleteModal";
import { ExcelImportModal, ExcelColumnDef } from "@/components/shared/ExcelImportModal";
import { Skeleton } from "@/components/ui/Skeleton";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";
import { adminApi, geoApi } from "@/lib/api";
import dynamic from "next/dynamic";
import Link from "next/link";

const OutletMapPicker = dynamic(() => import("@/components/map/OutletMapPicker"), {
  ssr: false,
  loading: () => (
    <div className="h-[240px] rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center text-xs text-slate-500">
      Đang tải bản đồ OpenStreetMap...
    </div>
  ),
});
import {
  Upload,
  Download,
  Store,
  MapPin,
  CheckCircle2,
  FileSpreadsheet,
  Search,
  Filter,
  Plus,
  Trash2,
  Edit,
  RefreshCw,
  Sparkles,
} from "lucide-react";

export default function MasterOutletsPage() {
  const { success, error, info } = useToast();
  const [outlets, setOutlets] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTier, setSelectedTier] = useState("ALL");
  const [selectedAccount, setSelectedAccount] = useState("ALL");
  const [selectedProvince, setSelectedProvince] = useState("ALL");
  const [selectedSegment, setSelectedSegment] = useState("ALL");
  const [selectedArea, setSelectedArea] = useState("ALL");
  const [selectedMonth, setSelectedMonth] = useState("ALL");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false);
  const [sortBy, setSortBy] = useState<{ field: "id" | "name" | "tier"; dir: "asc" | "desc" }>({
    field: "id",
    dir: "asc",
  });
  const [page, setPage] = useState(1);
  const [totalOutlets, setTotalOutlets] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Modals & Actions
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingOutlet, setEditingOutlet] = useState<any | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isAutoGeocoding, setIsAutoGeocoding] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Form State for Create/Edit
  const [formData, setFormData] = useState({
    id: "",
    name: "",
    account: "COOPMART",
    tier: "PLATINUM",
    segment: "HYPER",
    address: "",
    district: "Quận 1",
    province: "Thành phố Hồ Chí Minh",
    area_id: "MF1",
    latitude: 10.7768,
    longitude: 106.7008,
  });

  const loadOutlets = useCallback(async (targetPage = page) => {
    setIsLoading(true);
    try {
      const res = await adminApi.getOutlets({
        search: searchTerm,
        tier: selectedTier,
        account: selectedAccount,
        province: selectedProvince,
        segment: selectedSegment,
        area_id: selectedArea,
        month: selectedMonth,
        page: targetPage,
      });

      if (res.success && res.data) {
        setOutlets(res.data || []);
        const pagination = (res as any).pagination || (res as any).meta;
        if (pagination) {
          setTotalOutlets(pagination.total || res.data.length);
          setTotalPages(pagination.total_pages || pagination.last_page || 1);
        }
      }
    } catch (err: any) {
      error("Lỗi tải danh mục cửa hàng", err.message);
    } finally {
      setIsLoading(false);
    }
  }, [searchTerm, selectedTier, selectedAccount, selectedProvince, selectedSegment, selectedArea, selectedMonth, page, error]);

  useEffect(() => {
    loadOutlets(1);
  }, [searchTerm, selectedTier, selectedAccount, selectedProvince, selectedSegment, selectedArea, selectedMonth]);

  // Handle Delete (CRUD - DELETE)
  const handleDelete = async () => {
    if (!deleteTargetId) return;
    setIsDeleting(true);
    try {
      const res = await adminApi.deleteOutlet(deleteTargetId);
      if (res.success) {
        success("Đã xóa cửa hàng", `Mã điểm bán ${deleteTargetId} đã được xóa vĩnh viễn khỏi MySQL.`);
        setOutlets((prev) => prev.filter((o) => o.id !== deleteTargetId));
      } else {
        error("Xóa thất bại", res.error || res.message);
      }
    } finally {
      setIsDeleting(false);
      setDeleteTargetId(null);
    }
  };

  // Handle Auto-Geocode các cửa hàng thiếu tọa độ GPS qua OpenStreetMap Nominatim
  const handleAutoGeocodeMissing = async () => {
    setIsAutoGeocoding(true);
    try {
      const res = await geoApi.geocodeOutlets(undefined, 15);
      if (res?.success) {
        const cnt = res.data?.updated_count || 0;
        if (cnt > 0) {
          success("Đồng bộ tọa độ GPS thành công!", `Đã tự động cập nhật tọa độ OpenStreetMap cho ${cnt} cửa hàng vào MySQL.`);
          loadOutlets(page);
        } else {
          info("Tọa độ đã đầy đủ", "Tất cả cửa hàng có địa chỉ đều đã có tọa độ GPS hợp lệ.");
        }
      } else {
        error("Không thể đồng bộ tọa độ", res?.message || "Vui lòng thử lại sau.");
      }
    } catch (err: any) {
      error("Lỗi kết nối", err?.message || "Không thể gọi dịch vụ Nominatim.");
    } finally {
      setIsAutoGeocoding(false);
    }
  };

  // Validate form Tạo / Sửa cửa hàng chặt chẽ trước khi gọi API
  const validateOutletForm = () => {
    const errs: Record<string, string> = {};
    const cleanId = formData.id.trim();
    const cleanName = formData.name.trim();
    const cleanAddr = formData.address.trim();
    const cleanDist = formData.district.trim();
    const cleanProv = formData.province.trim();

    if (!editingOutlet) {
      if (!cleanId) errs.id = "Vui lòng nhập Mã điểm bán.";
      else if (!/^[A-Za-z0-9_-]{3,50}$/.test(cleanId)) {
        errs.id = "Mã điểm bán chỉ gồm chữ không dấu, số, dấu gạch ngang/dưới (3–50 ký tự).";
      }
    }
    if (!cleanName || cleanName.length < 2) errs.name = "Vui lòng nhập Tên cửa hàng (tối thiểu 2 ký tự).";
    if (!cleanAddr || cleanAddr.length < 4) errs.address = "Vui lòng chọn trên bản đồ hoặc nhập Địa chỉ chi tiết.";
    if (!cleanDist) errs.district = "Vui lòng nhập Quận/Huyện.";
    if (!cleanProv) errs.province = "Vui lòng nhập Tỉnh/Thành phố.";
    if (!Number.isFinite(formData.latitude) || !Number.isFinite(formData.longitude) || Math.abs(formData.latitude) < 0.1 || Math.abs(formData.longitude) < 0.1) {
      errs.location = "Vui lòng chọn vị trí điểm bán hợp lệ trên bản đồ OpenStreetMap.";
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // Handle Save (CRUD - CREATE / UPDATE)
  const handleSaveOutlet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateOutletForm()) {
      error("Thông tin chưa hợp lệ", "Vui lòng kiểm tra các trường được đánh dấu đỏ.");
      return;
    }
    try {
      const payload = {
        ...formData,
        id: formData.id.trim(),
        name: formData.name.trim(),
        address: formData.address.trim(),
        district: formData.district.trim(),
        province: formData.province.trim(),
      };
      if (editingOutlet) {
        // UPDATE
        const res = await adminApi.updateOutlet(editingOutlet.id, payload);
        if (res.success) {
          success("Cập nhật thành công", `Đã lưu thay đổi cho điểm bán ${editingOutlet.id}`);
          setEditingOutlet(null);
          setFormErrors({});
          loadOutlets();
        } else {
          error("Cập nhật thất bại", res.error || res.message);
        }
      } else {
        // CREATE
        const res = await adminApi.createOutlet(payload);
        if (res.success) {
          success("Thêm mới thành công", `Đã thêm điểm bán ${payload.name} (${payload.id}) vào MySQL!`);
          setIsCreateModalOpen(false);
          setFormErrors({});
          loadOutlets();
        } else {
          error("Thêm mới thất bại", res.error || res.message);
        }
      }
    } catch (err: any) {
      error("Lỗi thao tác", err.message);
    }
  };

  // Handle Import Excel (chuẩn Smollan ExcelImportModal)
  const handleUploadSubmit = async (fileToUpload?: File) => {
    const f = fileToUpload || selectedFile;
    if (!f) {
      error("Chưa chọn file", "Vui lòng chọn tập tin Excel (.xlsx, .xls) chứa danh sách cửa hàng.");
      return;
    }
    setIsUploading(true);
    try {
      const body = new FormData();
      body.append("file", f);
      body.append("month_year", "202611");

      const res: any = await adminApi.importOutletsExcel(body);
      if (res.success) {
        success("Nạp Master Outlets thành công", res.message || "Đã nạp file Excel vào MySQL!");
        setIsImportModalOpen(false);
        setSelectedFile(null);
        loadOutlets();
      } else {
        const detail =
          res.error ||
          (res.errors ? Object.values(res.errors).flat().join(" ") : "") ||
          res.message;
        error("Nạp file thất bại", detail);
      }
    } finally {
      setIsUploading(false);
    }
  };

  const OUTLET_IMPORT_COLUMNS: ExcelColumnDef[] = [
    { name: "Mã cửa hàng", type: "string", required: true },
    { name: "Tên cửa hàng", type: "string", required: true },
    { name: "Nhóm cửa hàng", type: "string" },
    { name: "Khu vực", type: "string" },
    { name: "Tỉnh/Thành phố", type: "string" },
    { name: "Quận huyện", type: "string" },
    { name: "Tình trạng", type: "boolean" },
    { name: "Geo point", type: "coords" },
    { name: "Địa chỉ", type: "string" },
    { name: "Điện thoại", type: "string" },
    { name: "Phường/Xã", type: "string" },
    { name: "Loại cửa hàng", type: "string" },
    { name: "Phân khúc (Segment)", type: "string" },
    { name: "Phân hạng (Tier)", type: "string" },
    { name: "Chuỗi (Account)", type: "string" },
    { name: "Kênh bán hàng", type: "string" },
    { name: "Định dạng cửa hàng", type: "string" },
    { name: "Mã DKSH", type: "string" },
    { name: "KAS phụ trách", type: "string" },
    { name: "MER phụ trách", type: "string" },
    { name: "Tháng áp dụng", type: "string" },
    { name: "Ghi chú", type: "string" },
  ];

  const openCreateModal = () => {
    setFormData({
      id: "65" + Math.floor(100000 + Math.random() * 900000),
      name: "",
      account: "COOPMART",
      tier: "PLATINUM",
      segment: "HYPER",
      address: "",
      district: "Quận 1",
      province: "Thành phố Hồ Chí Minh",
      area_id: "MF1",
      latitude: 10.7768,
      longitude: 106.7008,
    });
    setEditingOutlet(null);
    setIsCreateModalOpen(true);
  };

  const openEditModal = (o: any) => {
    setEditingOutlet(o);
    setFormData({
      id: o.id,
      name: o.name,
      account: o.account,
      tier: o.tier,
      segment: o.segment,
      address: o.address,
      district: o.district,
      province: o.province,
      area_id: o.area_id,
      latitude: o.latitude,
      longitude: o.longitude,
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Quản lý Danh mục Cửa hàng (Master Outlets - Full CRUD)"
        description="Nạp dữ liệu động từ file Excel hoặc tạo thủ công, lưu trữ trực tiếp vào bảng `outlets` MySQL."
        breadcrumbs={[
          { label: "Smollan Admin", href: "/admin/dashboard" },
          { label: "Master Outlets" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/admin/outlets/cleaner">
              <Button
                variant="outline"
                size="sm"
                className="text-xs border-indigo-200 text-indigo-700 bg-indigo-50/70 hover:bg-indigo-100"
              >
                <Sparkles className="w-3.5 h-3.5 mr-1.5 text-indigo-600" /> Chuẩn hóa Outlet List
              </Button>
            </Link>
            <Button variant="outline" size="sm" onClick={handleAutoGeocodeMissing} disabled={isAutoGeocoding} className="text-xs border-emerald-200 text-emerald-700 bg-emerald-50/70 hover:bg-emerald-100">
              <MapPin className={`w-3.5 h-3.5 mr-1 ${isAutoGeocoding ? "animate-bounce" : ""}`} />
              {isAutoGeocoding ? "Đang dò GPS..." : "Đồng bộ GPS"}
            </Button>
            <Button variant="outline" size="sm" onClick={() => loadOutlets(1)} className="text-xs">
              <RefreshCw className="w-3.5 h-3.5 mr-1" /> Làm mới
            </Button>
            <FilterTriggerButton
              onClick={() => setIsFilterOpen(true)}
              activeCount={
                (searchTerm.trim() ? 1 : 0) +
                (selectedTier !== "ALL" ? 1 : 0) +
                (selectedAccount !== "ALL" ? 1 : 0) +
                (selectedProvince !== "ALL" ? 1 : 0) +
                (selectedSegment !== "ALL" ? 1 : 0) +
                (selectedArea !== "ALL" ? 1 : 0) +
                (selectedMonth !== "ALL" ? 1 : 0)
              }
            />
            <Button onClick={openCreateModal} className="text-xs bg-white text-slate-800 border border-slate-300 hover:bg-slate-50 font-semibold" size="sm">
              <Plus className="w-3.5 h-3.5 mr-1" /> TẠO MỚI
            </Button>
            <Button
              onClick={() => setIsExportModalOpen(true)}
              className="text-xs bg-[#4a1fd1] hover:bg-[#3c17b3] text-white font-semibold"
              size="sm"
            >
              <Download className="w-3.5 h-3.5 mr-1.5" /> XUẤT DANH SÁCH
            </Button>
            <Button
              onClick={() => setIsImportModalOpen(true)}
              variant="outline"
              className="text-xs font-semibold"
              size="sm"
            >
              <Upload className="w-3.5 h-3.5 mr-1.5" /> NHẬP DANH SÁCH
            </Button>
            <Button
              onClick={() => setIsBulkDeleteOpen(true)}
              className="text-xs bg-rose-600 hover:bg-rose-700 text-white font-bold shadow-xs"
              size="sm"
              title="Xóa toàn bộ danh mục cửa hàng hoặc xóa theo điều kiện lọc"
            >
              <Trash2 className="w-3.5 h-3.5 mr-1" /> XÓA
            </Button>
          </div>
        }
      />

      <FilterDrawer
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        onReset={() => {
          setSearchTerm("");
          setSelectedTier("ALL");
          setSelectedAccount("ALL");
          setSelectedProvince("ALL");
          setSelectedSegment("ALL");
          setSelectedArea("ALL");
          setSelectedMonth("ALL");
        }}
        onApply={() => loadOutlets(1)}
        title="Lọc dữ liệu"
      >
        <div>
          <label className="block font-semibold text-slate-700 mb-1.5">Tháng</label>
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
          <label className="block font-semibold text-slate-700 mb-1.5">Loại cửa hàng</label>
          <select
            value={selectedSegment}
            onChange={(e) => setSelectedSegment(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">-- Lựa chọn --</option>
            <option value="HYPER">HYPER (Siêu thị lớn)</option>
            <option value="SUPER">SUPER (Siêu thị)</option>
            <option value="H&S">H&amp;S</option>
            <option value="Mini">Mini / Mini Mart</option>
            <option value="CVS">CVS (Cửa hàng tiện lợi)</option>
          </select>
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1.5">Phân hạng (Tier)</label>
          <select
            value={selectedTier}
            onChange={(e) => setSelectedTier(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">-- Lựa chọn --</option>
            <option value="PLATINUM">PLATINUM</option>
            <option value="GOLD">GOLD</option>
            <option value="SILVER">SILVER</option>
            <option value="BRONZE">BRONZE</option>
          </select>
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1.5">Nhóm cửa hàng</label>
          <select
            value={selectedAccount}
            onChange={(e) => setSelectedAccount(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">-- Lựa chọn --</option>
            <option value="WIN">WINMART / WIN+</option>
            <option value="BHX">Bách Hóa Xanh (BHX)</option>
            <option value="COOP">Co.opmart / Co.opXtra</option>
            <option value="GO">GO! / Big C</option>
            <option value="AEON">AEON</option>
            <option value="LOTTE">LOTTE Mart</option>
            <option value="MEGA">MM Mega Market</option>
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
            <option value="GREATER HCM">Greater HCM</option>
          </select>
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1.5">Tỉnh/Thành phố</label>
          <select
            value={selectedProvince}
            onChange={(e) => setSelectedProvince(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">-- Lựa chọn --</option>
            <option value="Hồ Chí Minh">TP. Hồ Chí Minh</option>
            <option value="Hà Nội">TP. Hà Nội</option>
            <option value="Đà Nẵng">TP. Đà Nẵng</option>
            <option value="Cần Thơ">TP. Cần Thơ</option>
            <option value="Bình Dương">Bình Dương</option>
            <option value="Đồng Nai">Đồng Nai</option>
            <option value="Quảng Ninh">Quảng Ninh</option>
            <option value="Lâm Đồng">Lâm Đồng</option>
            <option value="Tây Ninh">Tây Ninh</option>
          </select>
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1.5">Tìm kiếm</label>
          <div className="relative">
            <input
              type="text"
              placeholder="Mã cửa hàng, tên cửa hàng, địa chỉ..."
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
        title="Xuất danh sách cửa hàng"
        endpoint="/admin/outlets/export-excel"
        fallbackFilename="outlets_export.xlsx"
        showAccount
        showSegment
        showArea
        showProvince
      />

      <BulkDeleteModal
        isOpen={isBulkDeleteOpen}
        onClose={() => setIsBulkDeleteOpen(false)}
        entityLabel="danh mục cửa hàng"
        showProvince
        showArea
        showAccount
        showSegment
        showTier
        searchPlaceholder="Để trống để xóa tất cả, hoặc nhập mã / tên cửa hàng..."
        onConfirmDelete={(payload) => adminApi.bulkDeleteOutlets(payload)}
        onSuccess={() => loadOutlets(1)}
      />

      {/* Table (READ) */}
      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="p-6 space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : outlets.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <p className="font-semibold text-sm">Chưa có cửa hàng nào trong cơ sở dữ liệu.</p>
            <Button size="sm" onClick={openCreateModal} className="mt-3 text-xs bg-blue-600">
              <Plus className="w-3.5 h-3.5 mr-1" /> Thêm cửa hàng đầu tiên
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
                <tr>
                  <th
                    onClick={() =>
                      setSortBy((s) => ({ field: "id", dir: s.field === "id" && s.dir === "asc" ? "desc" : "asc" }))
                    }
                    className="p-3.5 cursor-pointer select-none hover:text-slate-800"
                    title="Nhấn để sắp xếp theo Mã Điểm Bán"
                  >
                    Mã Điểm Bán {sortBy.field === "id" ? (sortBy.dir === "asc" ? "↑" : "↓") : "↕"}
                  </th>
                  <th
                    onClick={() =>
                      setSortBy((s) => ({ field: "name", dir: s.field === "name" && s.dir === "asc" ? "desc" : "asc" }))
                    }
                    className="p-3.5 cursor-pointer select-none hover:text-slate-800"
                    title="Nhấn để sắp xếp theo Tên Cửa Hàng"
                  >
                    Tên Cửa Hàng {sortBy.field === "name" ? (sortBy.dir === "asc" ? "↑" : "↓") : "↕"}
                  </th>
                  <th className="p-3.5">Chuỗi (Account)</th>
                  <th
                    onClick={() =>
                      setSortBy((s) => ({ field: "tier", dir: s.field === "tier" && s.dir === "asc" ? "desc" : "asc" }))
                    }
                    className="p-3.5 text-center cursor-pointer select-none hover:text-slate-800"
                    title="Nhấn để sắp xếp theo Phân Hạng"
                  >
                    Phân Hạng {sortBy.field === "tier" ? (sortBy.dir === "asc" ? "↑" : "↓") : "↕"}
                  </th>
                  <th className="p-3.5 text-center">Kênh</th>
                  <th className="p-3.5">Địa Chỉ Điểm Bán</th>
                  <th className="p-3.5 text-center">Vùng</th>
                  <th className="p-3.5 text-center">Tọa độ GPS</th>
                  <th className="p-3.5 text-right">Thao Tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[...outlets]
                  .sort((a, b) => {
                    const va = String(a[sortBy.field] || "").toLowerCase();
                    const vb = String(b[sortBy.field] || "").toLowerCase();
                    return sortBy.dir === "asc" ? va.localeCompare(vb) : vb.localeCompare(va);
                  })
                  .map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="p-3.5 font-mono font-bold text-blue-600">{o.id}</td>
                    <td className="p-3.5 font-bold text-slate-900">{o.name}</td>
                    <td className="p-3.5 font-medium text-slate-600">
                      <span className="px-2 py-0.5 rounded bg-slate-100 font-semibold text-[10px]">
                        {o.account}
                      </span>
                    </td>
                    <td className="p-3.5 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        o.tier === "PLATINUM" ? "bg-purple-50 text-purple-700 border border-purple-200" :
                        o.tier === "GOLD" ? "bg-amber-50 text-amber-700 border border-amber-200" :
                        o.tier === "SILVER" ? "bg-slate-100 text-slate-700 border border-slate-300" :
                        "bg-orange-50 text-orange-700 border border-orange-200"
                      }`}>
                        {o.tier}
                      </span>
                    </td>
                    <td className="p-3.5 text-center font-semibold text-slate-600">{o.segment}</td>
                    <td className="p-3.5 text-slate-500 max-w-xs truncate">{o.address}</td>
                    <td className="p-3.5 text-center font-bold text-indigo-600">{o.area_id}</td>
                    <td className="p-3.5 text-center">
                      <a
                        href={`https://www.google.com/maps?q=${o.latitude},${o.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-blue-600 hover:underline font-mono"
                      >
                        <MapPin className="w-3 h-3 text-red-500" />
                        {Number(o.latitude).toFixed(4)}, {Number(o.longitude).toFixed(4)}
                      </a>
                    </td>
                    <td className="p-3.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditModal(o)}
                          className="h-7 w-7 p-0 text-slate-500 hover:text-blue-600"
                          title="Sửa điểm bán"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteTargetId(o.id)}
                          className="h-7 w-7 p-0 text-slate-500 hover:text-red-600"
                          title="Xóa điểm bán"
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
        <div className="p-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-600">
          <div className="font-medium">
            Tổng cộng: <span className="font-bold text-slate-900">{totalOutlets.toLocaleString()}</span> cửa hàng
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
                loadOutlets(p);
              }}
              className="text-xs"
            >
              Trang trước
            </Button>
            <span className="px-2 font-semibold text-slate-800">Trang {page}</span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages || isLoading}
              onClick={() => {
                const p = Math.min(totalPages, page + 1);
                setPage(p);
                loadOutlets(p);
              }}
              className="text-xs"
            >
              Trang sau
            </Button>
          </div>
        </div>
      </Card>

      {/* CREATE / EDIT MODAL */}
      <Modal
        isOpen={isCreateModalOpen || !!editingOutlet}
        onClose={() => {
          setIsCreateModalOpen(false);
          setEditingOutlet(null);
        }}
        title={editingOutlet ? `Chỉnh sửa điểm bán ${editingOutlet.id}` : "Thêm mới điểm bán lẻ"}
        description="Dữ liệu sẽ được lưu trực tiếp vào cơ sở dữ liệu MySQL WampServer."
        maxWidth="lg"
      >
        <form onSubmit={handleSaveOutlet} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">
                <span className="text-red-500">*</span> Mã Điểm Bán (ID):
              </label>
              <input
                type="text"
                value={formData.id}
                disabled={!!editingOutlet}
                maxLength={50}
                title="Mã định danh duy nhất của cửa hàng (không thể sửa khi cập nhật)"
                onChange={(e) => setFormData({ ...formData, id: e.target.value })}
                required
                className="w-full p-2 rounded-lg border border-slate-300 font-mono font-bold disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
              />
              {formErrors.id && <p className="text-[11px] text-rose-600 mt-1 font-semibold">{formErrors.id}</p>}
            </div>
            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">
                <span className="text-red-500">*</span> Tên Cửa Hàng:
              </label>
              <input
                type="text"
                value={formData.name}
                maxLength={200}
                title="Nhập tên cửa hàng (tối đa 200 ký tự)"
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                className="w-full p-2 rounded-lg border border-slate-300 font-bold"
                placeholder="VD: TH QUÝ, Tạp hóa Hoa Sen..."
              />
              {formErrors.name && <p className="text-[11px] text-rose-600 mt-1 font-semibold">{formErrors.name}</p>}
              {(formData.name?.length || 0) >= 200 && (
                <p className="text-[11px] text-amber-600 mt-1 font-medium">
                  Trường này giới hạn 200 ký tự
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Chuỗi (Account):</label>
              <select
                value={formData.account}
                onChange={(e) => setFormData({ ...formData, account: e.target.value })}
                className="w-full p-2 rounded-lg border border-slate-300 font-semibold"
              >
                <option value="COOPMART">Co.opmart</option>
                <option value="WINMART">WinMart</option>
                <option value="TOPS_MARKET">Tops Market</option>
                <option value="GO">GO! Mall</option>
                <option value="CIRCLE_K">Circle K</option>
                <option value="BACHHOAXANH">Bách Hóa Xanh</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Phân Hạng (Tier):</label>
              <select
                value={formData.tier}
                onChange={(e) => setFormData({ ...formData, tier: e.target.value })}
                className="w-full p-2 rounded-lg border border-slate-300 font-semibold"
              >
                <option value="PLATINUM">PLATINUM</option>
                <option value="GOLD">GOLD</option>
                <option value="SILVER">SILVER</option>
                <option value="BRONZE">BRONZE</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Kênh (Segment):</label>
              <select
                value={formData.segment}
                onChange={(e) => setFormData({ ...formData, segment: e.target.value })}
                className="w-full p-2 rounded-lg border border-slate-300 font-semibold"
              >
                <option value="HYPER">HYPER</option>
                <option value="SUPER">SUPER</option>
                <option value="CVS">CVS</option>
                <option value="PROVISION">PROVISION</option>
              </select>
            </div>
          </div>

          {/* CHỌN VỊ TRÍ TRÊN BẢN ĐỒ OPENSTREETMAP (TỰ ĐỘNG ĐIỀN ĐỊA CHỈ, QUẬN/HUYỆN, TỈNH/TP & TỌA ĐỘ) */}
          <div className="space-y-1.5">
            <label className="block font-bold text-slate-700 uppercase">
              <span className="text-red-500">*</span> Vị trí trên bản đồ OpenStreetMap (Tìm địa chỉ hoặc bấm chọn trực tiếp):
            </label>
            <OutletMapPicker
              latitude={Number(formData.latitude) || 10.7768}
              longitude={Number(formData.longitude) || 106.7008}
              initialQuery={formData.address}
              onSelectLocation={(loc) => {
                setFormData((prev) => {
                  const nextProv = loc.province || prev.province;
                  const provLower = nextProv.toLowerCase();
                  const inferredArea =
                    provLower.includes("hà nội") || provLower.includes("hải phòng") || provLower.includes("quảng ninh")
                      ? "MF3"
                      : provLower.includes("đà nẵng") || provLower.includes("huế") || provLower.includes("khánh hòa")
                      ? "MF2"
                      : prev.area_id;
                  return {
                    ...prev,
                    latitude: loc.lat,
                    longitude: loc.lng,
                    address: loc.short_address || loc.address || prev.address,
                    district: loc.district || prev.district,
                    province: nextProv,
                    area_id: inferredArea,
                  };
                });
                setFormErrors((prev) => {
                  const copy = { ...prev };
                  delete copy.location;
                  delete copy.address;
                  return copy;
                });
              }}
            />
            {formErrors.location && <p className="text-[11px] text-rose-600 font-semibold">{formErrors.location}</p>}
          </div>

          <div>
            <label className="block font-bold text-slate-700 uppercase mb-1">
              <span className="text-red-500">*</span> Địa chỉ chi tiết (tự động điền từ bản đồ):
            </label>
            <input
              type="text"
              value={formData.address}
              maxLength={200}
              title="Nhập địa chỉ chi tiết của điểm bán (tối đa 200 ký tự)"
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              required
              className="w-full p-2 rounded-lg border border-slate-300"
              placeholder="VD: 124 Nguyễn Đình Chiểu..."
            />
            {formErrors.address && <p className="text-[11px] text-rose-600 mt-1 font-semibold">{formErrors.address}</p>}
            {(formData.address?.length || 0) >= 200 && (
              <p className="text-[11px] text-amber-600 mt-1 font-medium">
                Trường này giới hạn 200 ký tự
              </p>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">
                <span className="text-red-500">*</span> Quận/Huyện:
              </label>
              <input
                type="text"
                value={formData.district}
                maxLength={100}
                required
                onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                className="w-full p-2 rounded-lg border border-slate-300"
              />
              {formErrors.district && <p className="text-[11px] text-rose-600 mt-1 font-semibold">{formErrors.district}</p>}
            </div>
            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">
                <span className="text-red-500">*</span> Tỉnh/Thành phố:
              </label>
              <input
                type="text"
                value={formData.province}
                maxLength={100}
                required
                onChange={(e) => setFormData({ ...formData, province: e.target.value })}
                className="w-full p-2 rounded-lg border border-slate-300"
              />
              {formErrors.province && <p className="text-[11px] text-rose-600 mt-1 font-semibold">{formErrors.province}</p>}
            </div>
            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Vùng (Area):</label>
              <select
                value={formData.area_id}
                onChange={(e) => setFormData({ ...formData, area_id: e.target.value })}
                className="w-full p-2 rounded-lg border border-slate-300 font-bold text-blue-600"
              >
                <option value="MF1">MF1</option>
                <option value="MF2">MF2</option>
                <option value="MF3">MF3</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setIsCreateModalOpen(false);
                setEditingOutlet(null);
              }}
            >
              Hủy
            </Button>
            <Button type="submit" size="sm" className="bg-blue-600 hover:bg-blue-700">
              {editingOutlet ? "Lưu thay đổi" : "Tạo điểm bán mới"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Import Excel Modal chuẩn Smollan */}
      <ExcelImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        title="NHẬP DỮ LIỆU"
        sheetName="sheet_1"
        columns={OUTLET_IMPORT_COLUMNS}
        templateUrl={`${process.env.NEXT_PUBLIC_API_URL || "/api/v1"}/admin/outlets/template`}
        onUpload={async (file) => handleUploadSubmit(file)}
        isUploading={isUploading}
      />

      {/* Confirm Delete Dialog */}
      <ConfirmDialog
        isOpen={!!deleteTargetId}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={handleDelete}
        title="Xác nhận xóa cửa hàng?"
        message={`Hành động này sẽ xóa vĩnh viễn điểm bán ${deleteTargetId} cùng chỉ tiêu KPI Target và tuyến ToVisit liên quan trong MySQL.`}
        confirmText="Xóa vĩnh viễn"
        isDestructive
        isLoading={isDeleting}
      />
    </div>
  );
}
