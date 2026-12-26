"use client";

import React, { useState, useEffect, useCallback } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { FilterTriggerButton, FilterDrawer } from "@/components/ui/FilterDrawer";
import { ExportFilterModal } from "@/components/shared/ExportFilterModal";
import { useToast } from "@/components/ui/Toast";
import { staffOrgApi } from "@/lib/api";
import {
  Download,
  Upload,
  Plus,
  Search,
  CheckCircle2,
  Trash2,
  Calendar,
  FileText,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export default function StaffStoresPage() {
  const { success, error } = useToast();
  const [stores, setStores] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [selectedOutlet, setSelectedOutlet] = useState<any>(null);
  const [staffCode, setStaffCode] = useState("");
  const [staffName, setStaffName] = useState("");
  const [roleCode, setRoleCode] = useState("KAS");
  const [isSaving, setIsSaving] = useState(false);

  const loadStores = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await staffOrgApi.getStaffStores({ page, per_page: 12, search });
      if (res.success && Array.isArray(res.data)) {
        setStores(res.data);
        setTotal(res.meta?.total || res.data.length);
        setTotalPages(res.meta?.total_pages || 1);
      }
    } catch (err: any) {
      error("Lỗi tải cửa hàng làm việc", err.message);
    } finally {
      setIsLoading(false);
    }
  }, [page, search, error]);

  useEffect(() => {
    loadStores();
  }, [loadStores]);

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOutlet || !staffCode.trim()) return;
    setIsSaving(true);
    try {
      const res = await staffOrgApi.assignStaffStore({
        outlet_id: selectedOutlet.id,
        staff_code: staffCode.trim(),
        staff_name: staffName.trim() || staffCode.trim(),
        role_code: roleCode,
      });
      if (res.success) {
        success("Đã phân bổ nhân viên", `Đã thêm ${staffCode} vào ${selectedOutlet.outlet_name}`);
        setAssignModalOpen(false);
        setStaffCode("");
        setStaffName("");
        loadStores();
      } else {
        error("Thất bại", res.message || "Không thể phân bổ.");
      }
    } catch (err: any) {
      error("Lỗi phân bổ", err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveAssignment = async (id: number) => {
    try {
      const res = await staffOrgApi.removeStaffStore(id);
      if (res.success) {
        success("Đã gỡ", "Đã xóa nhân viên khỏi cửa hàng.");
        loadStores();
      }
    } catch (err: any) {
      error("Lỗi xóa", err.message);
    }
  };

  const apiBase = process.env.NEXT_PUBLIC_API_URL || "/api/v1";

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Cửa hàng làm việc"
        description={`Quản lý phân bổ nhân viên & KAS tại từng cửa hàng (${total} cửa hàng).`}
        breadcrumbs={[
          { label: "Smollan Admin", href: "/admin/dashboard" },
          { label: "Danh sách Nhân viên", href: "/admin/staffs" },
          { label: "Cửa hàng làm việc" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <FilterTriggerButton
              onClick={() => setIsFilterOpen(true)}
              activeCount={search.trim() ? 1 : 0}
            />
            <Button
              size="sm"
              onClick={() => setIsExportOpen(true)}
              className="text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
            >
              <Download className="w-3.5 h-3.5 mr-1.5" /> XUẤT DANH SÁCH
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.open(`${apiBase}/admin/outlets/template`, "_blank")}
              className="text-xs font-semibold"
            >
              <Upload className="w-3.5 h-3.5 mr-1.5" /> NHẬP DANH SÁCH
            </Button>
            <Button
              size="sm"
              onClick={() => setIsExportOpen(true)}
              className="text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
            >
              <Download className="w-3.5 h-3.5 mr-1.5" /> EXPORT STORE TASKS
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.open(`${apiBase}/admin/tovisit/export-excel`, "_blank")}
              className="text-xs font-semibold"
            >
              <Upload className="w-3.5 h-3.5 mr-1.5" /> IMPORT STORE TASKS
            </Button>
          </div>
        }
      />

      <FilterDrawer
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        onReset={() => {
          setSearch("");
          setPage(1);
        }}
        onApply={() => {
          setPage(1);
          loadStores();
        }}
        title="Lọc cửa hàng làm việc"
      >
        <div>
          <label className="block font-semibold text-slate-700 mb-1.5">Tìm kiếm</label>
          <div className="relative">
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Mã cửa hàng, tên cửa hàng, địa chỉ..."
              className="w-full pl-3 pr-9 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-indigo-500"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
          </div>
        </div>
      </FilterDrawer>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Card key={i} className="h-44 animate-pulse bg-slate-100" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {stores.map((store) => (
            <Card key={store.id} className="border border-slate-200 hover:shadow-md transition-shadow">
              <CardContent className="p-4 space-y-3">
                <div>
                  <p className="text-[11px] font-mono font-semibold text-slate-500">{store.outlet_code}</p>
                  <h3 className="text-sm font-bold text-slate-900 truncate" title={store.outlet_name}>
                    {store.outlet_name}
                  </h3>
                </div>

                <div className="space-y-2 min-h-[56px]">
                  {store.assignments && store.assignments.length > 0 ? (
                    store.assignments.map((a: any) => (
                      <div key={a.id} className="flex items-center justify-between text-xs gap-2 bg-slate-50 px-2 py-1.5 rounded-md">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <CheckCircle2 className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                          <span className="font-medium text-slate-800 truncate">{a.staff_code}</span>
                        </div>
                        <span className="text-slate-500 truncate text-[11px]">{a.role_name || a.role_code}</span>
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="p-1 rounded bg-indigo-600 text-white" title="Lịch làm việc">
                            <Calendar className="w-3 h-3" />
                          </span>
                          <span className="p-1 rounded bg-indigo-600 text-white" title="Tác vụ">
                            <FileText className="w-3 h-3" />
                          </span>
                          <button
                            onClick={() => handleRemoveAssignment(a.id)}
                            className="p-1 rounded border border-slate-200 text-slate-500 hover:text-red-600 hover:border-red-200"
                            title="Gỡ phân bổ"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-400 italic py-2">Chưa phân bổ nhân viên/KAS</p>
                  )}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSelectedOutlet(store);
                    setAssignModalOpen(true);
                  }}
                  className="text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5 mr-1" /> THÊM MỚI
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between pt-2">
        <p className="text-xs text-slate-500">
          Trang {page} / {totalPages} (Tổng {total} cửa hàng)
        </p>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <Modal
        isOpen={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        title={`Phân bổ nhân viên - ${selectedOutlet?.outlet_name || ""}`}
      >
        <form onSubmit={handleAssign} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Mã nhân viên / Tài khoản *</label>
            <input
              type="text"
              required
              value={staffCode}
              onChange={(e) => setStaffCode(e.target.value)}
              placeholder="VD: Hvnaudit01, KAS01..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Tên nhân viên</label>
            <input
              type="text"
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              placeholder="Tên hiển thị (tùy chọn)"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Chức vụ</label>
            <select
              value={roleCode}
              onChange={(e) => setRoleCode(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="KAS">KAS (Key Account Supervisor)</option>
              <option value="Hvnaudit">Auditor HVN</option>
              <option value="QCHVN">QCHVN</option>
              <option value="MER">Merchandiser</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setAssignModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" isLoading={isSaving} className="bg-indigo-600 hover:bg-indigo-700 text-white">
              Lưu phân bổ
            </Button>
          </div>
        </form>
      </Modal>

      <ExportFilterModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        title="Xuất danh sách Cửa hàng làm việc (ToVisit)"
        endpoint="/admin/tovisit/export-excel"
        fallbackFilename="CuaHangLamViec_ToVisit.csv"
        showAccount
        showArea
        showProvince
        showToVisitType
      />
    </div>
  );
}
