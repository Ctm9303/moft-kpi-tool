"use client";

import React, { useState, useEffect, useCallback } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { Modal } from "@/components/ui/Modal";
import { FilterTriggerButton, FilterDrawer } from "@/components/ui/FilterDrawer";
import { ExportFilterModal } from "@/components/shared/ExportFilterModal";
import { BulkDeleteModal } from "@/components/shared/BulkDeleteModal";
import { ExcelImportModal, ExcelColumnDef } from "@/components/shared/ExcelImportModal";
import { useToast } from "@/components/ui/Toast";
import { adminApi } from "@/lib/api";
import {
  Package,
  Plus,
  Edit,
  Upload,
  Download,
  Filter,
  Search,
  CheckSquare,
  Square,
  FileSpreadsheet,
  Layers,
  Sparkles,
  RefreshCw,
  Trash2,
} from "lucide-react";

export default function AdminProductsPage() {
  const { success, error, info } = useToast();

  const [products, setProducts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedGroup, setSelectedGroup] = useState("ALL");
  const [selectedMonth, setSelectedMonth] = useState("ALL");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Summary counts
  const [summary, setSummary] = useState({
    total_products: 0,
    active_products: 0,
    promo_products: 0,
    total_allocations: 0,
  });

  // Modals
  const [sortBy, setSortBy] = useState<{ field: "product_name" | "price" | "group_name"; dir: "asc" | "desc" }>({
    field: "product_name",
    dir: "asc",
  });
  const [isImportMasterOpen, setIsImportMasterOpen] = useState(false);
  const [isImportAllocOpen, setIsImportAllocOpen] = useState(false);
  const [isAutoAllocModalOpen, setIsAutoAllocModalOpen] = useState(false);
  const [isAutoAllocating, setIsAutoAllocating] = useState(false);
  const [autoAllocDates, setAutoAllocDates] = useState({
    start_date: "2026-11-01",
    end_date: "2026-12-05",
    status: 1,
  });
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    id: "",
    product_name: "",
    brand: "Heineken",
    group_name: "Price Com",
    price: 450000,
    unit: "Thùng 24",
    is_active: true,
    is_promo: false,
    default_facing: 1,
  });

  const loadProducts = useCallback(async (targetPage = page) => {
    setIsLoading(true);
    try {
      const res = await adminApi.getProducts({
        search: searchTerm,
        group_name: selectedGroup,
        month: selectedMonth,
        page: targetPage,
      });

      if (res.success && res.data) {
        const p = res.data.products;
        setProducts(p.data || []);
        setTotalProducts(p.total || 0);
        setTotalPages(p.last_page || 1);
        if (res.data.summary) {
          setSummary(res.data.summary);
        }
      }
    } catch (err: any) {
      error("Lỗi tải danh mục sản phẩm", err.message);
    } finally {
      setIsLoading(false);
    }
  }, [searchTerm, selectedGroup, selectedMonth, page, error]);

  useEffect(() => {
    loadProducts(1);
  }, [searchTerm, selectedGroup, selectedMonth]);

  // Handle Master Product Upload
  const handleUploadMaster = async (fileToUpload?: File) => {
    const f = fileToUpload || selectedFile;
    if (!f) {
      error("Chưa chọn file", "Vui lòng chọn tập tin Master Product (.xlsx, .csv).");
      return;
    }
    setIsUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", f);
      const res = await adminApi.importMasterProducts(fd);
      if (res.success) {
        success("Nạp Master Product thành công", res.message);
        setIsImportMasterOpen(false);
        setSelectedFile(null);
        loadProducts(1);
      } else {
        error("Nạp thất bại", res.error || res.message);
      }
    } catch (err: any) {
      error("Lỗi nạp file", err.message);
    } finally {
      setIsUploading(false);
    }
  };

  // Handle Allocation Upload
  const handleUploadAllocation = async (fileToUpload?: File) => {
    const f = fileToUpload || selectedFile;
    if (!f) {
      error("Chưa chọn file", "Vui lòng chọn tập tin Phân bổ sản phẩm (.xlsx, .csv).");
      return;
    }
    setIsUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", f);
      const res = await adminApi.importProductAllocation(fd);
      if (res.success) {
        success("Nạp Phân bổ thành công", res.message);
        setIsImportAllocOpen(false);
        setSelectedFile(null);
        loadProducts(1);
      } else {
        error("Nạp thất bại", res.error || res.message);
      }
    } catch (err: any) {
      error("Lỗi nạp file", err.message);
    } finally {
      setIsUploading(false);
    }
  };

  const PRODUCT_IMPORT_COLUMNS: ExcelColumnDef[] = [
    { name: "Mã sản phẩm", type: "string", required: true },
    { name: "Tên sản phẩm", type: "string", required: true },
    { name: "Thương hiệu", type: "string" },
    { name: "Nhóm sản phẩm", type: "string" },
    { name: "Giá sản phẩm", type: "number" },
    { name: "Đơn vị", type: "string" },
    { name: "Tình trạng", type: "boolean" },
    { name: "Sản phẩm khuyến mãi", type: "boolean" },
    { name: "Số mặt mặc định", type: "number" },
  ];

  const PRODUCT_ALLOC_COLUMNS: ExcelColumnDef[] = [
    { name: "Mã", description: "Mã sản phẩm", type: "string", required: true },
    { name: "Mã cửa hàng", type: "string", required: true },
    { name: "Tình trạng", type: "boolean" },
    { name: "Từ ngày", type: "date" },
    { name: "Đến ngày", type: "date" },
  ];

  // Handle Auto Allocation
  const handleAutoAllocate = async () => {
    setIsAutoAllocating(true);
    try {
      const res = await adminApi.autoAllocateProducts({
        start_date: autoAllocDates.start_date,
        end_date: autoAllocDates.end_date,
        status: autoAllocDates.status,
      });
      if (res.success) {
        success("Phân bổ tự động thành công", res.message);
        setIsAutoAllocModalOpen(false);
        loadProducts(page);
      } else {
        error("Phân bổ thất bại", res.error || res.message);
      }
    } catch (err: any) {
      error("Lỗi phân bổ", err.message);
    } finally {
      setIsAutoAllocating(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = formData.id.trim();
    const cleanName = formData.product_name.trim();
    const cleanGroup = formData.group_name.trim();
    const numPrice = Number(formData.price);

    if (!editingProduct && !/^[A-Za-z0-9._-]{2,50}$/.test(cleanId)) {
      error("Mã sản phẩm không hợp lệ", "Mã sản phẩm chỉ gồm chữ không dấu, số và ký tự . _ - (2–50 ký tự).");
      return;
    }
    if (!cleanName || cleanName.length < 2) {
      error("Thiếu tên sản phẩm", "Vui lòng nhập Tên sản phẩm (tối thiểu 2 ký tự).");
      return;
    }
    if (!cleanGroup) {
      error("Thiếu nhóm sản phẩm", "Vui lòng nhập Nhóm sản phẩm.");
      return;
    }
    if (!Number.isFinite(numPrice) || numPrice < 0) {
      error("Giá bán không hợp lệ", "Giá sàn phải là số hợp lệ và không được là số âm.");
      return;
    }

    const payload = {
      ...formData,
      id: cleanId,
      product_name: cleanName,
      group_name: cleanGroup,
      price: numPrice,
    };

    try {
      if (editingProduct) {
        const res = await adminApi.updateProduct(editingProduct.id, payload);
        if (res.success) {
          success("Cập nhật thành công", `Đã lưu thông tin cho sản phẩm ${editingProduct.id}`);
          setEditingProduct(null);
          loadProducts();
        } else {
          error("Cập nhật thất bại", res.error || res.message || "Không thể lưu sản phẩm.");
        }
      } else {
        const res = await adminApi.createProduct(payload);
        if (res.success) {
          success("Thêm mới thành công", `Đã thêm sản phẩm ${payload.product_name} (${payload.id})`);
          setIsCreateModalOpen(false);
          loadProducts();
        } else {
          error("Thêm mới thất bại", res.error || res.message || "Không thể tạo sản phẩm.");
        }
      }
    } catch (err: any) {
      error("Lỗi thao tác", err.message);
    }
  };

  const openCreateModal = () => {
    setFormData({
      id: "PCN" + Math.floor(100000 + Math.random() * 900000),
      product_name: "",
      brand: "Heineken",
      group_name: "Price Com",
      price: 450000,
      unit: "Thùng 24",
      is_active: true,
      is_promo: false,
      default_facing: 1,
    });
    setEditingProduct(null);
    setIsCreateModalOpen(true);
  };

  const openEditModal = (p: any) => {
    setEditingProduct(p);
    setFormData({
      id: p.id,
      product_name: p.product_name,
      brand: p.brand || "Heineken",
      group_name: p.group_name || "Price Com",
      price: p.price ? Number(p.price) : 0,
      unit: p.unit || "Thùng 24",
      is_active: Boolean(p.is_active),
      is_promo: Boolean(p.is_promo),
      default_facing: p.default_facing || 1,
    });
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Top Header matching Image 2 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Package className="w-5 h-5 text-blue-600" /> SẢN PHẨM
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Quản lý danh mục bia, giá sàn Price Com, chương trình CTKM và phân bổ điểm bán
          </p>
        </div>

        {/* Action Button Row from Image 2 */}
        <div className="flex flex-wrap items-center gap-2">
          <FilterTriggerButton
            onClick={() => setIsFilterOpen(true)}
            activeCount={(searchTerm.trim() ? 1 : 0) + (selectedGroup !== "ALL" ? 1 : 0) + (selectedMonth !== "ALL" ? 1 : 0)}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={openCreateModal}
            className="text-xs font-semibold bg-white hover:bg-slate-50 border-slate-300 text-slate-700"
          >
            TẠO MỚI
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              if (products.length > 0) openEditModal(products[0]);
            }}
            className="text-xs font-semibold bg-white hover:bg-slate-50 border-slate-300 text-slate-700"
          >
            CHỈNH SỬA
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsImportMasterOpen(true)}
            className="text-xs font-semibold bg-white hover:bg-slate-50 border-slate-300 text-slate-700 flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5 text-blue-600" /> NHẬP DANH SÁCH
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsImportAllocOpen(true)}
            className="text-xs font-semibold bg-white hover:bg-slate-50 border-slate-300 text-slate-700 flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5 text-emerald-600" /> TẢI LÊN PHÂN BỔ
          </Button>
          <Button
            size="sm"
            onClick={() => setIsExportModalOpen(true)}
            className="text-xs font-semibold bg-[#4a1fd1] hover:bg-[#3c17b3] text-white flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" /> XUẤT DANH SÁCH
          </Button>
          <Button
            size="sm"
            onClick={() => setIsAutoAllocModalOpen(true)}
            className="text-xs font-semibold bg-purple-600 hover:bg-purple-700 text-white flex items-center gap-1 shadow-xs"
          >
            <Sparkles className="w-3.5 h-3.5" /> PHÂN BỔ TỰ ĐỘNG
          </Button>
          <Button
            size="sm"
            onClick={() => setIsBulkDeleteOpen(true)}
            className="text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white flex items-center gap-1 shadow-xs"
            title="Xóa toàn bộ sản phẩm hoặc xóa theo điều kiện lọc"
          >
            <Trash2 className="w-3.5 h-3.5" /> XÓA
          </Button>
        </div>
      </div>

      {/* Filter Drawer (bên phải chuẩn Smollan) */}
      <FilterDrawer
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        onReset={() => {
          setSearchTerm("");
          setSelectedGroup("ALL");
          setSelectedMonth("ALL");
        }}
        onApply={() => loadProducts(1)}
        title="Lọc dữ liệu sản phẩm"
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
          <label className="block font-semibold text-slate-700 mb-1.5">Nhóm sản phẩm</label>
          <select
            value={selectedGroup}
            onChange={(e) => setSelectedGroup(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">-- Tất cả nhóm sản phẩm --</option>
            <option value="Price Com">Price Com (Kiểm tra giá)</option>
            <option value="CTKM">CTKM (Khuyến mãi tháng)</option>
            <option value="LARUE">LARUE</option>
            <option value="Heineken">Heineken</option>
            <option value="Tiger">Tiger</option>
          </select>
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1.5">Tìm kiếm</label>
          <div className="relative">
            <input
              type="text"
              placeholder="Nhập mã SKU, tên sản phẩm, nhãn AI..."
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
        title="Xuất danh sách sản phẩm"
        endpoint="/admin/products/export-excel"
        fallbackFilename="products_export.xlsx"
        showGroup
      />

      <BulkDeleteModal
        isOpen={isBulkDeleteOpen}
        onClose={() => setIsBulkDeleteOpen(false)}
        entityLabel="danh mục sản phẩm"
        showGroup
        showBrand
        searchPlaceholder="Để trống để xóa tất cả, hoặc nhập mã / tên sản phẩm..."
        onConfirmDelete={(payload) => adminApi.bulkDeleteProducts(payload)}
        onSuccess={() => loadProducts(1)}
      />

      {/* Product Table matching Image 2 */}
      <Card className="overflow-hidden shadow-xs">
        {isLoading ? (
          <div className="p-6 space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : products.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <p className="font-semibold text-sm">Chưa có sản phẩm nào trong danh mục.</p>
            <Button
              size="sm"
              onClick={() => setIsImportMasterOpen(true)}
              className="mt-3 text-xs bg-blue-600"
            >
              <Upload className="w-3.5 h-3.5 mr-1" /> Nhập Master Product từ Excel
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
                <tr>
                  <th
                    onClick={() =>
                      setSortBy((s) => ({ field: "product_name", dir: s.field === "product_name" && s.dir === "asc" ? "desc" : "asc" }))
                    }
                    className="p-3.5 min-w-[280px] cursor-pointer select-none hover:text-slate-800"
                    title="Nhấn để sắp xếp theo Tên sản phẩm"
                  >
                    SẢN PHẨM {sortBy.field === "product_name" ? (sortBy.dir === "asc" ? "↑" : "↓") : "↕"}
                  </th>
                  <th
                    onClick={() =>
                      setSortBy((s) => ({ field: "group_name", dir: s.field === "group_name" && s.dir === "asc" ? "desc" : "asc" }))
                    }
                    className="p-3.5 cursor-pointer select-none hover:text-slate-800"
                    title="Nhấn để sắp xếp theo Nhóm sản phẩm"
                  >
                    NHÓM SẢN PHẨM {sortBy.field === "group_name" ? (sortBy.dir === "asc" ? "↑" : "↓") : "↕"}
                  </th>
                  <th
                    onClick={() =>
                      setSortBy((s) => ({ field: "price", dir: s.field === "price" && s.dir === "asc" ? "desc" : "asc" }))
                    }
                    className="p-3.5 text-right cursor-pointer select-none hover:text-slate-800"
                    title="Nhấn để sắp xếp theo Giá sản phẩm"
                  >
                    GIÁ SẢN PHẨM {sortBy.field === "price" ? (sortBy.dir === "asc" ? "↑" : "↓") : "↕"}
                  </th>
                  <th className="p-3.5 text-center">ĐƠN VỊ</th>
                  <th className="p-3.5 text-center">TÌNH TRẠNG</th>
                  <th className="p-3.5 text-center">KHUYẾN MÃI</th>
                  <th className="p-3.5 text-center">CẬP NHẬT CUỐI</th>
                  <th className="p-3.5 text-right">THAO TÁC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[...products]
                  .sort((a, b) => {
                    if (sortBy.field === "price") {
                      const diff = (Number(a.price) || 0) - (Number(b.price) || 0);
                      return sortBy.dir === "asc" ? diff : -diff;
                    }
                    const va = String(a[sortBy.field] || "").toLowerCase();
                    const vb = String(b[sortBy.field] || "").toLowerCase();
                    return sortBy.dir === "asc" ? va.localeCompare(vb) : vb.localeCompare(va);
                  })
                  .map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                    {/* SẢN PHẨM */}
                    <td className="p-3.5">
                      <div className="font-bold text-slate-900 leading-snug">
                        {p.product_name}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                        Mã: <span className="font-bold text-blue-600">{p.id}</span>
                      </div>
                    </td>

                    {/* NHÓM SẢN PHẨM */}
                    <td className="p-3.5">
                      <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 font-semibold text-[11px]">
                        {p.group_name || p.brand}
                      </span>
                    </td>

                    {/* GIÁ SẢN PHẨM */}
                    <td className="p-3.5 text-right font-mono font-bold text-slate-800">
                      {p.price ? `${Number(p.price).toLocaleString()} VND` : "—"}
                    </td>

                    {/* ĐƠN VỊ */}
                    <td className="p-3.5 text-center text-slate-600 font-medium">
                      {p.unit || "Thùng 24"}
                    </td>

                    {/* TÌNH TRẠNG */}
                    <td className="p-3.5 text-center">
                      {p.is_active ? (
                        <CheckSquare className="w-4 h-4 text-emerald-600 mx-auto" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-300 mx-auto" />
                      )}
                    </td>

                    {/* KHUYẾN MÃI */}
                    <td className="p-3.5 text-center">
                      {p.is_promo ? (
                        <CheckSquare className="w-4 h-4 text-blue-600 mx-auto" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-300 mx-auto" />
                      )}
                    </td>

                    {/* CẬP NHẬT CUỐI */}
                    <td className="p-3.5 text-center text-slate-500 text-[11px] font-mono">
                      {p.updated_at ? new Date(p.updated_at).toLocaleDateString("vi-VN") : "02/11/2026 15:50"}
                    </td>

                    {/* THAO TÁC */}
                    <td className="p-3.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditModal(p)}
                          className="h-7 w-7 p-0 text-slate-500 hover:text-blue-600"
                          title="Chỉnh sửa sản phẩm"
                        >
                          <Edit className="w-3.5 h-3.5" />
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
            Tổng cộng: <span className="font-bold text-slate-900">{totalProducts.toLocaleString()}</span> sản phẩm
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
                loadProducts(p);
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
                loadProducts(p);
              }}
              className="text-xs"
            >
              Trang sau
            </Button>
          </div>
        </div>
      </Card>

      {/* MODAL 1: NHẬP DANH SÁCH SẢN PHẨM (CHUẨN SMOLLAN) */}
      <ExcelImportModal
        isOpen={isImportMasterOpen}
        onClose={() => setIsImportMasterOpen(false)}
        title="NHẬP DỮ LIỆU"
        sheetName="sheet_1"
        columns={PRODUCT_IMPORT_COLUMNS}
        templateUrl={`${process.env.NEXT_PUBLIC_API_URL || "/api/v1"}/admin/products/template`}
        onUpload={async (file) => handleUploadMaster(file)}
        isUploading={isUploading}
      />

      {/* MODAL 2: TẢI LÊN PHÂN BỔ (CHUẨN SMOLLAN) */}
      <ExcelImportModal
        isOpen={isImportAllocOpen}
        onClose={() => setIsImportAllocOpen(false)}
        title="NHẬP DỮ LIỆU PHÂN BỔ"
        sheetName="sheet_1"
        columns={PRODUCT_ALLOC_COLUMNS}
        templateUrl={`${process.env.NEXT_PUBLIC_API_URL || "/api/v1"}/admin/products/template`}
        onUpload={async (file) => handleUploadAllocation(file)}
        isUploading={isUploading}
      />

      {/* MODAL 3: Create / Edit Product */}
      <Modal
        isOpen={isCreateModalOpen || !!editingProduct}
        onClose={() => {
          setIsCreateModalOpen(false);
          setEditingProduct(null);
        }}
        title={editingProduct ? `Chỉnh Sửa Sản Phẩm: ${editingProduct.id}` : "Tạo Mới Sản Phẩm"}
      >
        <form onSubmit={handleSaveProduct} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              <span className="text-red-500">*</span> Mã Sản Phẩm (SKU / Price Com Code)
            </label>
            <input
              type="text"
              value={formData.id}
              disabled={!!editingProduct}
              maxLength={50}
              title="Nhập mã SKU duy nhất của sản phẩm (tối đa 50 ký tự)"
              onChange={(e) => setFormData({ ...formData, id: e.target.value })}
              required
              className="w-full p-2 rounded-lg border border-slate-300 bg-white font-mono text-xs focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              <span className="text-red-500">*</span> Tên Sản Phẩm Đầy Đủ
            </label>
            <input
              type="text"
              value={formData.product_name}
              maxLength={150}
              title="Nhập tên đầy đủ của sản phẩm kèm quy cách đóng gói (tối đa 150 ký tự)"
              onChange={(e) => setFormData({ ...formData, product_name: e.target.value })}
              required
              placeholder="VD: HEINEKEN SILVER 330ml, đơn vị thùng 24..."
              className="w-full p-2 rounded-lg border border-slate-300 bg-white text-xs focus:ring-2 focus:ring-blue-500"
            />
            {(formData.product_name?.length || 0) >= 150 && (
              <p className="text-[11px] text-amber-600 mt-1 font-medium">
                Trường này giới hạn 150 ký tự
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Nhóm Sản Phẩm</label>
              <input
                type="text"
                value={formData.group_name}
                maxLength={100}
                title="Phân nhóm sản phẩm (Price Com, CTKM, LARUE...)"
                onChange={(e) => setFormData({ ...formData, group_name: e.target.value })}
                placeholder="VD: Price Com, CTKM, LARUE..."
                className="w-full p-2 rounded-lg border border-slate-300 bg-white text-xs focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Đơn Vị</label>
              <input
                type="text"
                value={formData.unit}
                maxLength={50}
                title="Đơn vị tính của sản phẩm (Thùng 24, Lon, Két...)"
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                placeholder="VD: Thùng 24, Lon, Két..."
                className="w-full p-2 rounded-lg border border-slate-300 bg-white text-xs focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Giá Sản Phẩm (VND)</label>
            <input
              type="number"
              min={0}
              step={500}
              title="Nhập giá niêm yết (VND), không cho phép số âm"
              value={formData.price}
              onChange={(e) => setFormData({ ...formData, price: Math.max(0, Number(e.target.value) || 0) })}
              className="w-full p-2 rounded-lg border border-slate-300 bg-white text-xs font-mono focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center gap-6 pt-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.is_active}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="font-semibold text-slate-700">Tình trạng (Đang áp dụng)</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.is_promo}
                onChange={(e) => setFormData({ ...formData, is_promo: e.target.checked })}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="font-semibold text-slate-700">Sản phẩm Khuyến mãi (CTKM)</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setIsCreateModalOpen(false);
                setEditingProduct(null);
              }}
              className="text-xs"
            >
              Hủy
            </Button>
            <Button type="submit" size="sm" className="text-xs bg-blue-600 hover:bg-blue-700">
              Lưu Sản Phẩm
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Auto Phân Bổ Price Com */}
      <Modal
        isOpen={isAutoAllocModalOpen}
        onClose={() => setIsAutoAllocModalOpen(false)}
        title="Tự Động Phân Bổ Price Com (Sản Phẩm) Cho Từng Cửa Hàng"
      >
        <div className="space-y-4 text-xs">
          <div className="p-3 bg-purple-50 border border-purple-200 rounded-lg text-purple-900 space-y-1">
            <p className="font-bold flex items-center gap-1.5 text-sm text-purple-800">
              <Sparkles className="w-4 h-4 text-purple-600" /> Quy tắc Phân bổ Tự động:
            </p>
            <p>• Phân bổ toàn bộ danh mục sản phẩm Price Com cho tất cả các điểm bán đang hoạt động trong hệ thống.</p>
            <p>• Tình trạng mặc định: <strong>1 (Đang áp dụng)</strong>.</p>
            <p>• Chu kỳ khảo sát: Tháng 11 (Bắt đầu <strong>01/11/2026</strong> đến <strong>05/12/2026</strong>).</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Ngày Bắt Đầu</label>
              <input
                type="date"
                value={autoAllocDates.start_date}
                onChange={(e) => setAutoAllocDates({ ...autoAllocDates, start_date: e.target.value })}
                className="w-full p-2 rounded-lg border border-slate-300 bg-white text-xs font-medium focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Ngày Kết Thúc</label>
              <input
                type="date"
                value={autoAllocDates.end_date}
                onChange={(e) => setAutoAllocDates({ ...autoAllocDates, end_date: e.target.value })}
                className="w-full p-2 rounded-lg border border-slate-300 bg-white text-xs font-medium focus:ring-2 focus:ring-purple-500"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={autoAllocDates.status === 1}
                onChange={(e) => setAutoAllocDates({ ...autoAllocDates, status: e.target.checked ? 1 : 0 })}
                className="rounded border-slate-300 text-purple-600 focus:ring-purple-500"
              />
              Trạng thái áp dụng (Status = 1)
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsAutoAllocModalOpen(false)}
              className="text-xs"
            >
              Hủy
            </Button>
            <Button
              size="sm"
              onClick={handleAutoAllocate}
              isLoading={isAutoAllocating}
              className="text-xs bg-purple-600 hover:bg-purple-700 text-white font-bold"
            >
              <Sparkles className="w-3.5 h-3.5 mr-1" /> Chạy Phân Bổ Tự Động
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
