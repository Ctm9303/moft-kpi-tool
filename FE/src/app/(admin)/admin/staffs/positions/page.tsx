"use client";

import React, { useState, useEffect, useCallback } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { FilterTriggerButton, FilterDrawer } from "@/components/ui/FilterDrawer";
import { useToast } from "@/components/ui/Toast";
import { staffOrgApi } from "@/lib/api";
import { Plus, Pencil, Search } from "lucide-react";

export default function StaffPositionsPage() {
  const { success, error } = useToast();
  const [positions, setPositions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [managerFilter, setManagerFilter] = useState<"ALL" | "YES" | "NO">("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({
    code: "",
    description: "",
    display_name: "",
    level: 0,
    is_manager: false,
    permissions_count: 0,
    parent_code: "ADMIN",
  });
  const [isSaving, setIsSaving] = useState(false);

  const loadPositions = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await staffOrgApi.getPositions();
      if (res.success && Array.isArray(res.data)) {
        setPositions(res.data);
      }
    } catch (err: any) {
      error("Lỗi tải chức vụ", err.message);
    } finally {
      setIsLoading(false);
    }
  }, [error]);

  useEffect(() => {
    loadPositions();
  }, [loadPositions]);

  const openCreate = () => {
    setEditing(null);
    setForm({ code: "", description: "", display_name: "", level: 0, is_manager: false, permissions_count: 0, parent_code: "ADMIN" });
    setModalOpen(true);
  };

  const openEdit = (p: any) => {
    setEditing(p);
    setForm({
      code: p.code,
      description: p.description || "",
      display_name: p.display_name || "",
      level: p.level || 0,
      is_manager: Boolean(p.is_manager),
      permissions_count: p.permissions_count || 0,
      parent_code: p.parent_code || "ADMIN",
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = (form.code || "").trim();
    const cleanName = (form.display_name || "").trim();
    if (!/^[A-Za-z0-9_-]{2,30}$/.test(cleanCode)) {
      error("Mã chức vụ không hợp lệ", "Mã chức vụ chỉ gồm chữ không dấu, số, gạch ngang/dưới (2–30 ký tự).");
      return;
    }
    if (!cleanName || cleanName.length < 2) {
      error("Tên chức vụ không hợp lệ", "Vui lòng nhập Tên hiển thị chức vụ (tối thiểu 2 ký tự).");
      return;
    }
    setIsSaving(true);
    try {
      const payload = { ...form, code: cleanCode, display_name: cleanName };
      const res = editing
        ? await staffOrgApi.updatePosition(editing.id, payload)
        : await staffOrgApi.createPosition(payload);
      if (res.success) {
        success(editing ? "Đã cập nhật chức vụ" : "Đã tạo chức vụ mới");
        setModalOpen(false);
        loadPositions();
      } else {
        error("Thất bại", res.message || "Không thể lưu chức vụ.");
      }
    } catch (err: any) {
      error("Lỗi", err.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Chức vụ làm việc"
        description="Quản lý mã vị trí, cấp bậc, quyền quản lý và danh sách quyền theo vai trò."
        breadcrumbs={[
          { label: "Smollan Admin", href: "/admin/dashboard" },
          { label: "Danh sách Nhân viên", href: "/admin/staffs" },
          { label: "Chức vụ làm việc" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <FilterTriggerButton
              onClick={() => setIsFilterOpen(true)}
              activeCount={(searchTerm.trim() ? 1 : 0) + (managerFilter !== "ALL" ? 1 : 0)}
            />
            <Button variant="outline" size="sm" onClick={openCreate} className="text-xs font-semibold">
              <Plus className="w-3.5 h-3.5 mr-1" /> TẠO MỚI
            </Button>
          </div>
        }
      />

      <FilterDrawer
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        onReset={() => {
          setSearchTerm("");
          setManagerFilter("ALL");
        }}
        title="Lọc dữ liệu chức vụ"
      >
        <div>
          <label className="block font-semibold text-slate-700 mb-1.5">Quyền quản lý</label>
          <select
            value={managerFilter}
            onChange={(e) => setManagerFilter(e.target.value as any)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">-- Tất cả --</option>
            <option value="YES">Có quyền quản lý</option>
            <option value="NO">Nhân viên thực thi</option>
          </select>
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1.5">Tìm kiếm</label>
          <div className="relative">
            <input
              type="text"
              placeholder="Mã vị trí, tên hiển thị, mô tả..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-3 pr-9 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-indigo-500"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
          </div>
        </div>
      </FilterDrawer>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
              <tr>
                <th className="px-4 py-3">MÃ VỊ TRÍ</th>
                <th className="px-4 py-3">MÔ TẢ</th>
                <th className="px-4 py-3">TÊN HIỂN THỊ</th>
                <th className="px-4 py-3 text-center">CẤP BẬC</th>
                <th className="px-4 py-3 text-center">QUẢN LÝ?</th>
                <th className="px-4 py-3 text-center">DANH SÁCH QUYỀN</th>
                <th className="px-4 py-3">NGÀY TẠO</th>
                <th className="px-4 py-3">CẬP NHẬP</th>
                <th className="px-4 py-3 text-right"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-slate-400">
                    Đang tải danh sách chức vụ...
                  </td>
                </tr>
              ) : (
                positions
                  .filter((p) => {
                    const q = searchTerm.trim().toLowerCase();
                    const matchSearch =
                      !q ||
                      String(p.code || "").toLowerCase().includes(q) ||
                      String(p.display_name || "").toLowerCase().includes(q) ||
                      String(p.description || "").toLowerCase().includes(q);
                    const matchMgr =
                      managerFilter === "ALL" ||
                      (managerFilter === "YES" && Boolean(p.is_manager)) ||
                      (managerFilter === "NO" && !Boolean(p.is_manager));
                    return matchSearch && matchMgr;
                  })
                  .map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-medium text-slate-800">{p.code}</td>
                    <td className="px-4 py-3 text-slate-500">{p.description || ""}</td>
                    <td className="px-4 py-3 text-slate-800">{p.display_name}</td>
                    <td className="px-4 py-3 text-center">{p.level}</td>
                    <td className="px-4 py-3 text-center">
                      <input type="checkbox" checked={Boolean(p.is_manager)} readOnly className="rounded border-slate-300" />
                    </td>
                    <td className="px-4 py-3 text-center text-slate-700">{p.permissions_count || ""}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{p.created_at ? String(p.created_at).slice(0, 16) : "-"}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{p.updated_at ? String(p.updated_at).slice(0, 16) : "-"}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => openEdit(p)}
                        className="p-1.5 rounded border border-slate-200 text-slate-500 hover:text-indigo-600 hover:border-indigo-200"
                        title="Chỉnh sửa"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Sửa chức vụ: ${editing.code}` : "Tạo chức vụ mới"}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Mã vị trí *</label>
            <input
              type="text"
              required
              disabled={Boolean(editing)}
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Tên hiển thị *</label>
            <input
              type="text"
              required
              value={form.display_name}
              onChange={(e) => setForm({ ...form, display_name: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Mô tả</label>
            <input
              type="text"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Cấp bậc</label>
              <input
                type="number"
                value={form.level}
                onChange={(e) => setForm({ ...form, level: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Số quyền</label>
              <input
                type="number"
                value={form.permissions_count}
                onChange={(e) => setForm({ ...form, permissions_count: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Cấp trên</label>
              <input
                type="text"
                value={form.parent_code}
                onChange={(e) => setForm({ ...form, parent_code: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.is_manager}
              onChange={(e) => setForm({ ...form, is_manager: e.target.checked })}
            />
            Là tài khoản quản lý?
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" isLoading={isSaving} className="bg-indigo-600 hover:bg-indigo-700 text-white">
              Lưu lại
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
