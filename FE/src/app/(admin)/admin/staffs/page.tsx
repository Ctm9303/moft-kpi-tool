"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { FilterTriggerButton, FilterDrawer } from "@/components/ui/FilterDrawer";
import { ExportFilterModal } from "@/components/shared/ExportFilterModal";
import { BulkDeleteModal } from "@/components/shared/BulkDeleteModal";
import { ExcelImportModal, ExcelColumnDef } from "@/components/shared/ExcelImportModal";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  Users,
  Search,
  Filter,
  Plus,
  Download,
  Upload,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  RefreshCw,
  FileSpreadsheet,
  X,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  UserCheck,
} from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import { staffsApi, adminApi } from "@/lib/api";

interface StaffItem {
  id: number;
  staff_code: string;
  full_name: string;
  cmnd: string | null;
  phone: string | null;
  address: string | null;
  is_working: boolean;
  work_hours_per_week: number;
  birth_date: string | null;
  start_date: string | null;
  end_date: string | null;
  staff_type: string;
  role_code: string;
  username: string;
  email: string | null;
  is_admin: boolean;
  account_status: boolean;
  position_title: string | null;
  teamlead: string | null;
  created_at: string;
  updated_at: string;
}

export default function StaffsManagementPage() {
  const { success, error, info } = useToast();

  const [staffs, setStaffs] = useState<StaffItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRole, setSelectedRole] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [selectedMonth, setSelectedMonth] = useState("ALL");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false);
  const [sortBy, setSortBy] = useState<{ field: "full_name" | "role_code" | "created_at"; dir: "asc" | "desc" }>({
    field: "created_at",
    dir: "desc",
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalStaffs, setTotalStaffs] = useState(0);

  // Modal State: Import Excel
  const [showImportModal, setShowImportModal] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  // Load Staffs from Backend
  const loadStaffs = useCallback(
    async (targetPage = 1) => {
      setIsLoading(true);
      try {
        const res = await staffsApi.getStaffs({
          search: searchTerm.trim() || undefined,
          role_code: selectedRole !== "ALL" ? selectedRole : undefined,
          is_working: selectedStatus !== "ALL" ? selectedStatus : undefined,
          month: selectedMonth !== "ALL" ? selectedMonth : undefined,
          page: targetPage,
          per_page: 20,
        });

        if (res.success && res.data) {
          setStaffs(res.data);
          const meta = res.meta;
          if (meta) {
            setPage(meta.current_page || 1);
            setTotalPages(meta.total_pages || 1);
            setTotalStaffs(meta.total || res.data.length);
          }
        }
      } catch (err: any) {
        error("Lỗi kết nối", err.message || "Không thể tải danh sách nhân viên");
      } finally {
        setIsLoading(false);
      }
    },
    [searchTerm, selectedRole, selectedStatus, selectedMonth, error]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      loadStaffs(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchTerm, selectedRole, selectedStatus, selectedMonth, loadStaffs]);

  // Delete Staff
  const handleDeleteStaff = async (item: StaffItem) => {
    if (
      !confirm(
        `Bạn có chắc chắn muốn xóa nhân viên "${item.full_name}" (${item.staff_code})? Tài khoản đăng nhập cũng sẽ bị xóa vĩnh viễn.`
      )
    ) {
      return;
    }

    try {
      const res = await staffsApi.deleteStaff(item.id);
      if (res.success) {
        success("Đã xóa", `Đã xóa nhân viên ${item.full_name}`);
        loadStaffs(page);
      } else {
        error("Lỗi", res.message || "Không thể xóa nhân viên.");
      }
    } catch (err: any) {
      error("Lỗi", err.message || "Lỗi khi xóa nhân viên.");
    }
  };

  // Handle Export Excel
  const handleExportExcel = () => {
    info("Đang xuất dữ liệu...", "Hệ thống đang chuẩn bị tệp danh sách nhân sự.");
    window.location.href = `${process.env.NEXT_PUBLIC_API_URL || "/api/v1"}/admin/staffs/export-excel`;
  };

  // Handle Download Blank Template
  const handleDownloadTemplate = () => {
    info("Tải file mẫu...", "Đang tải tệp template 19 cột chuẩn để nhập danh sách.");
    window.location.href = `${process.env.NEXT_PUBLIC_API_URL || "/api/v1"}/admin/staffs/template`;
  };

  // Handle Upload Import (chuẩn Smollan ExcelImportModal)
  const handleImportFile = async (file: File) => {
    setIsImporting(true);
    const body = new FormData();
    body.append("file", file);

    try {
      const res = await staffsApi.importStaffsExcel(body);
      if (res.success) {
        success("Nạp danh sách thành công!", res.message || "Đã tạo tài khoản cho nhân viên từ file!");
        setShowImportModal(false);
        setImportFile(null);
        loadStaffs(1);
      } else {
        error("Lỗi nạp file", res.message || "Không thể xử lý file Excel/CSV.");
      }
    } catch (err: any) {
      error("Lỗi", err.message || "Lỗi khi nạp file lên server.");
    } finally {
      setIsImporting(false);
    }
  };

  const STAFF_IMPORT_COLUMNS: ExcelColumnDef[] = [
    { name: "Mã nhân viên", type: "string", required: true },
    { name: "Tên nhân viên", type: "string" },
    { name: "CMND", type: "string" },
    { name: "SDT", type: "string" },
    { name: "Địa chỉ", type: "string" },
    { name: "Đang làm việc", type: "boolean" },
    { name: "Giờ làm việc/tuần", type: "number" },
    { name: "Ngày sinh", type: "date" },
    { name: "Ngày bắt đầu", type: "date" },
    { name: "Ngày nghỉ việc", type: "date" },
    { name: "Email", type: "string" },
    { name: "Chức vụ (Role)", type: "string" },
    { name: "Tài khoản đăng nhập", type: "string" },
    { name: "Mật khẩu", type: "string" },
    { name: "Khu vực phụ trách", type: "string" },
    { name: "Quản lý trực tiếp", type: "string" },
    { name: "Giới tính", type: "string" },
    { name: "Mã nhóm", type: "string" },
    { name: "Ghi chú", type: "string" },
  ];

  // Format Helper
  const formatDate = (d: string | null) => {
    if (!d) return "-";
    try {
      const date = new Date(d);
      if (isNaN(date.getTime())) return d;
      return date.toLocaleDateString("vi-VN", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      });
    } catch {
      return d;
    }
  };

  const formatDateTime = (dt: string | null) => {
    if (!dt) return "-";
    try {
      const date = new Date(dt);
      if (isNaN(date.getTime())) return dt;
      return `${date.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" })} ${date.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}`;
    } catch {
      return dt;
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Standard PageHeader matching Master Outlets exactly */}
      <PageHeader
        title="Quản lý Danh sách Nhân viên (Staffs & Accounts)"
        description={`Nạp dữ liệu động từ file Excel hoặc tạo thủ công, lưu trữ trực tiếp vào bảng 'staffs' MySQL (Tổng: ${totalStaffs} nhân sự).`}
        breadcrumbs={[
          { label: "Smollan Admin", href: "/admin/dashboard" },
          { label: "Danh sách Nhân viên" },
        ]}
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Link
              href={
                staffs.length > 0
                  ? `/admin/staffs/create?id=${staffs[0].staff_code}`
                  : "/admin/staffs/create"
              }
            >
              <Button variant="outline" size="sm" className="text-xs">
                CHỈNH SỬA
              </Button>
            </Link>

            <FilterTriggerButton
              onClick={() => setIsFilterOpen(true)}
              activeCount={
                (searchTerm.trim() ? 1 : 0) +
                (selectedRole !== "ALL" ? 1 : 0) +
                (selectedStatus !== "ALL" ? 1 : 0) +
                (selectedMonth !== "ALL" ? 1 : 0)
              }
            />

            <Link href="/admin/staffs/create">
              <Button size="sm" className="text-xs bg-white text-slate-800 border border-slate-300 hover:bg-slate-50">
                <Plus className="w-3.5 h-3.5 mr-1" /> TẠO MỚI
              </Button>
            </Link>

            <Button
              onClick={() => setIsExportModalOpen(true)}
              className="text-xs bg-[#4a1fd1] hover:bg-[#3c17b3] text-white"
              size="sm"
            >
              <Download className="w-3.5 h-3.5 mr-1" /> XUẤT DANH SÁCH
            </Button>

            <Button
              onClick={() => setShowImportModal(true)}
              className="text-xs bg-white text-slate-800 border border-slate-300 hover:bg-slate-50"
              size="sm"
            >
              <Upload className="w-3.5 h-3.5 mr-1" /> NHẬP DANH SÁCH
            </Button>

            <Button
              onClick={() => setIsBulkDeleteOpen(true)}
              className="text-xs bg-rose-600 hover:bg-rose-700 text-white font-bold shadow-xs"
              size="sm"
              title="Xóa toàn bộ nhân viên (trừ Admin) hoặc xóa theo điều kiện lọc"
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
          setSelectedRole("ALL");
          setSelectedStatus("ALL");
          setSelectedMonth("ALL");
        }}
        onApply={() => loadStaffs(1)}
        title="Lọc dữ liệu nhân viên"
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
          <label className="block font-semibold text-slate-700 mb-1.5">Chức vụ / Vai trò</label>
          <select
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">-- Lựa chọn --</option>
            <option value="MM">(MM) Male-Mer</option>
            <option value="KAS">KAS (Giám sát chuỗi)</option>
            <option value="QC">(QC) QC Smollan</option>
            <option value="CLIENT">Client / SS / ASM / RCM</option>
            <option value="PC">(PC) PC Team</option>
            <option value="SP">SP (Sales Promoter)</option>
            <option value="subadmin">Subadmin</option>
          </select>
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1.5">Tình trạng làm việc</label>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">-- Lựa chọn --</option>
            <option value="true">Đang làm việc</option>
            <option value="false">Đã nghỉ việc</option>
          </select>
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1.5">Tìm kiếm</label>
          <div className="relative">
            <input
              type="text"
              placeholder="Tên, Mã NV, Tài khoản, SĐT, Email, CMND..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-3 pr-9 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-indigo-500"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
          </div>
        </div>
      </FilterDrawer>

      {/* Main Table inside Card matching Master Outlets */}
      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="p-6 space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : staffs.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <AlertCircle className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="font-semibold text-sm">Không tìm thấy nhân viên nào phù hợp với bộ lọc.</p>
            <Link href="/admin/staffs/create">
              <Button size="sm" className="mt-3 text-xs bg-blue-600">
                <Plus className="w-3.5 h-3.5 mr-1" /> Thêm nhân viên đầu tiên
              </Button>
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
                <tr>
                  <th
                    onClick={() =>
                      setSortBy((s) => ({ field: "full_name", dir: s.field === "full_name" && s.dir === "asc" ? "desc" : "asc" }))
                    }
                    className="p-3.5 cursor-pointer select-none hover:text-slate-800"
                    title="Nhấn để sắp xếp theo Họ và tên"
                  >
                    HỌ VÀ TÊN {sortBy.field === "full_name" ? (sortBy.dir === "asc" ? "↑" : "↓") : "↕"}
                  </th>
                  <th className="p-3.5 text-center">TÌNH TRẠNG</th>
                  <th
                    onClick={() =>
                      setSortBy((s) => ({ field: "role_code", dir: s.field === "role_code" && s.dir === "asc" ? "desc" : "asc" }))
                    }
                    className="p-3.5 cursor-pointer select-none hover:text-slate-800"
                    title="Nhấn để sắp xếp theo Vị trí"
                  >
                    VỊ TRÍ {sortBy.field === "role_code" ? (sortBy.dir === "asc" ? "↑" : "↓") : "↕"}
                  </th>
                  <th className="p-3.5">NGÀY LÀM VIỆC</th>
                  <th className="p-3.5">NGÀY NGHỈ VIỆC</th>
                  <th className="p-3.5">CẬP NHẬT CUỐI</th>
                  <th className="p-3.5">NGÀY TẠO</th>
                  <th className="p-3.5 text-center">THAO TÁC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[...staffs]
                  .sort((a, b) => {
                    const va = String(a[sortBy.field] || "").toLowerCase();
                    const vb = String(b[sortBy.field] || "").toLowerCase();
                    return sortBy.dir === "asc" ? va.localeCompare(vb) : vb.localeCompare(va);
                  })
                  .map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition group">
                    {/* HỌ VÀ TÊN with Avatar */}
                    <td className="p-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-xs uppercase shrink-0">
                          {item.full_name?.charAt(0) || "U"}
                        </div>
                        <div>
                          <Link
                            href={`/admin/staffs/create?id=${item.staff_code}`}
                            className="font-bold text-[#3b2fc9] text-xs uppercase tracking-tight hover:underline cursor-pointer block"
                          >
                            {item.full_name}
                          </Link>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Mã: <span className="font-medium text-slate-700">{item.staff_code}</span> - Tài khoản:{" "}
                            <span className="font-medium text-slate-700">{item.username}</span>
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* TÌNH TRẠNG (Checkbox) */}
                    <td className="p-3.5 text-center">
                      <input
                        type="checkbox"
                        checked={item.is_working}
                        readOnly
                        className="w-4 h-4 rounded text-indigo-600 accent-indigo-600 focus:ring-0 cursor-default"
                      />
                    </td>

                    {/* VỊ TRÍ */}
                    <td className="p-3.5">
                      <span className="font-medium text-slate-700">
                        {item.position_title || `(${item.role_code}) ${item.role_code}`}
                      </span>
                    </td>

                    {/* NGÀY LÀM VIỆC */}
                    <td className="p-3.5 text-slate-600">{formatDate(item.start_date)}</td>

                    {/* NGÀY NGHỈ VIỆC */}
                    <td className="p-3.5 text-slate-600">
                      {item.end_date ? (
                        <span className="text-rose-600 font-medium">{formatDate(item.end_date)}</span>
                      ) : (
                        "-"
                      )}
                    </td>

                    {/* CẬP NHẬT CUỐI */}
                    <td className="p-3.5 text-slate-600">{formatDateTime(item.updated_at)}</td>

                    {/* NGÀY TẠO */}
                    <td className="p-3.5 text-slate-600">{formatDateTime(item.created_at)}</td>

                    {/* THAO TÁC */}
                    <td className="p-3.5 text-center">
                      <div className="flex items-center justify-center gap-1.5 opacity-80 group-hover:opacity-100 transition">
                        <Link
                          href={`/admin/staffs/create?id=${item.staff_code}`}
                          title="Chỉnh sửa"
                          className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          onClick={() => handleDeleteStaff(item)}
                          title="Xóa nhân sự"
                          className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <div>
            Trang <span className="font-bold text-slate-700">{page}</span> /{" "}
            <span className="font-bold text-slate-700">{totalPages}</span> (Tổng {totalStaffs} nhân sự)
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="p-1.5 h-8 w-8 text-xs"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="p-1.5 h-8 w-8 text-xs"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </Card>

      <ExportFilterModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        title="Xuất danh sách nhân viên"
        endpoint="/admin/staffs/export-excel"
        fallbackFilename="staffs_export.csv"
        showRole
      />

      <BulkDeleteModal
        isOpen={isBulkDeleteOpen}
        onClose={() => setIsBulkDeleteOpen(false)}
        entityLabel="danh sách nhân viên"
        showRole
        showWorking
        searchPlaceholder="Để trống để xóa tất cả (trừ Admin), hoặc nhập mã NV / tên..."
        onConfirmDelete={(payload) => adminApi.bulkDeleteStaffs(payload)}
        onSuccess={() => loadStaffs(1)}
      />

      {/* =========================================================================
          MODAL: NHẬP DANH SÁCH NHÂN VIÊN (CHUẨN SMOLLAN EXCELIMPORTMODAL)
      ========================================================================= */}
      <ExcelImportModal
        isOpen={showImportModal}
        onClose={() => {
          setShowImportModal(false);
          setImportFile(null);
        }}
        title="NHẬP DỮ LIỆU"
        sheetName="sheet_1"
        columns={STAFF_IMPORT_COLUMNS}
        onExportTemplate={handleDownloadTemplate}
        onUpload={handleImportFile}
        isUploading={isImporting}
      />
    </div>
  );
}
