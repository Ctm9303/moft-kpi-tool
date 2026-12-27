"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { FilterTriggerButton, FilterDrawer } from "@/components/ui/FilterDrawer";
import { ExportFilterModal } from "@/components/shared/ExportFilterModal";
import { useToast } from "@/components/ui/Toast";
import { attendanceApi, geoApi } from "@/lib/api";
import {
  Clock,
  CheckCircle2,
  MapPin,
  Download,
  RefreshCw,
  Search,
  ShieldCheck,
  ExternalLink,
  Trash2,
  UserCheck,
  Users,
  Timer,
} from "lucide-react";

interface AttendanceRow {
  id: number;
  staff_username: string;
  staff_name: string;
  work_date: string;
  checkin_at: string;
  checkout_at: string | null;
  duration_seconds: number;
  checkin_lat: number | null;
  checkin_lng: number | null;
  checkin_accuracy: number | null;
  gps_verified: number | boolean;
  gps_note?: string | null;
  face_image?: string | null;
  status: "WORKING" | "COMPLETED";
}

function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}g ${m}p ${sec}s`;
  if (m > 0) return `${m}p ${sec}s`;
  return `${sec}s`;
}

export default function AdminAttendancesPage() {
  const { success, error } = useToast();
  const [rows, setRows] = useState<AttendanceRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [month, setMonth] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [previewPhoto, setPreviewPhoto] = useState<{ img: string; title: string } | null>(null);
  const [resolvedAddresses, setResolvedAddresses] = useState<Record<string, string>>({});

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await attendanceApi.list({
        month,
        status: statusFilter,
        search: search.trim() || undefined,
      });
      if (res.success && res.data) {
        setRows(Array.isArray(res.data.history) ? res.data.history : []);
      }
    } catch (err: any) {
      error("Lỗi tải bảng chấm công", err?.message || "Không thể kết nối máy chủ.");
    } finally {
      setIsLoading(false);
    }
  }, [month, statusFilter, search, error]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Tự tra cứu địa chỉ thực tế cho các dòng chấm công cũ chưa có địa chỉ
  useEffect(() => {
    const missing = rows.filter((r) => {
      if (!r.checkin_lat || !r.checkin_lng) return false;
      const key = `${r.checkin_lat},${r.checkin_lng}`;
      if (resolvedAddresses[key]) return false;
      const note = (r.gps_note || "").trim();
      return !note || note.startsWith("GPS ") || note.startsWith("Tín hiệu GPS");
    });
    const keys = Array.from(new Set(missing.map((r) => `${r.checkin_lat},${r.checkin_lng}`))).slice(0, 6);
    keys.forEach((key) => {
      const [latStr, lngStr] = key.split(",");
      geoApi
        .reverse(Number(latStr), Number(lngStr))
        .then((res) => {
          const addr = res?.data?.short_address || res?.data?.display_name;
          if (addr) setResolvedAddresses((prev) => ({ ...prev, [key]: addr }));
        })
        .catch(() => {});
    });
  }, [rows, resolvedAddresses]);

  const getAddressText = (r: AttendanceRow) => {
    const note = (r.gps_note || "").trim();
    if (note && !note.startsWith("GPS thiết bị") && !note.startsWith("Tín hiệu GPS")) return note;
    if (r.checkin_lat && r.checkin_lng) {
      const key = `${r.checkin_lat},${r.checkin_lng}`;
      if (resolvedAddresses[key]) return resolvedAddresses[key];
      return `Đang tra cứu địa chỉ (${Number(r.checkin_lat).toFixed(4)}, ${Number(r.checkin_lng).toFixed(4)})`;
    }
    return "—";
  };

  const handleDelete = async (row: AttendanceRow) => {
    if (!confirm(`Bạn có chắc chắn muốn xóa lượt chấm công của ${row.staff_name} (${row.work_date}) không?`)) return;
    try {
      const res = await attendanceApi.remove(row.id);
      if (res.success) {
        success("Đã xóa bản ghi chấm công", `Đã xóa ca làm việc của ${row.staff_name}.`);
        loadData();
      }
    } catch (err: any) {
      error("Lỗi xóa", err?.message || "Không thể xóa bản ghi.");
    }
  };

  const stats = useMemo(() => {
    const total = rows.length;
    const working = rows.filter((r) => r.status === "WORKING").length;
    const completed = rows.filter((r) => r.status === "COMPLETED").length;
    const totalHours = (
      rows.reduce((sum, r) => sum + (Number(r.duration_seconds) || 0), 0) / 3600
    ).toFixed(1);
    return { total, working, completed, totalHours };
  }, [rows]);

  const activeFilterCount =
    (search.trim() ? 1 : 0) + (month !== "ALL" ? 1 : 0) + (statusFilter !== "ALL" ? 1 : 0);

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Bảng chấm công nhân viên (GPS & Khuôn mặt)"
        description="Theo dõi lịch sử Check-in / Check-out thực tế từ KAS Portal, đối soát ảnh khuôn mặt, vị trí GPS chống gian lận và tổng giờ công."
        breadcrumbs={[
          { label: "Smollan Admin", href: "/admin/dashboard" },
          { label: "Danh sách Nhân viên", href: "/admin/staffs" },
          { label: "Bảng chấm công" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <FilterTriggerButton onClick={() => setIsFilterOpen(true)} activeCount={activeFilterCount} />
            <Button
              size="sm"
              onClick={() => setIsExportOpen(true)}
              className="text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
            >
              <Download className="w-3.5 h-3.5 mr-1.5" /> XUẤT BẢNG CÔNG
            </Button>
            <Button variant="outline" size="sm" onClick={loadData} className="text-xs font-semibold">
              <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isLoading ? "animate-spin" : ""}`} /> Làm mới
            </Button>
          </div>
        }
      />

      {/* 4 Thẻ thống kê nhanh */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Tổng lượt chấm công</p>
              <p className="text-2xl font-black text-slate-900 mt-1">{stats.total}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Đang trong ca</p>
              <p className="text-2xl font-black text-emerald-600 mt-1">{stats.working}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Đã Check-out</p>
              <p className="text-2xl font-black text-blue-600 mt-1">{stats.completed}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Tổng giờ làm việc</p>
              <p className="text-2xl font-black text-amber-600 mt-1">{stats.totalHours}h</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Timer className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bảng dữ liệu chấm công */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[11px] font-bold">
              <tr>
                <th className="py-3 px-4">Nhân viên</th>
                <th className="py-3 px-3 text-center">Khuôn mặt</th>
                <th className="py-3 px-3">Ngày</th>
                <th className="py-3 px-3">Giờ Check-in</th>
                <th className="py-3 px-3">Giờ Check-out</th>
                <th className="py-3 px-3">Tổng thời gian</th>
                <th className="py-3 px-3">GPS Chống gian lận</th>
                <th className="py-3 px-3 text-center">Trạng thái</th>
                <th className="py-3 px-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-400">
                    Đang tải dữ liệu bảng chấm công...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-400">
                    Chưa có lượt chấm công nào phù hợp với bộ lọc. Nhân viên KAS có thể Check-in tại /portal/attendance.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{r.staff_name}</div>
                      <div className="text-[11px] font-mono text-slate-500">@{r.staff_username}</div>
                    </td>
                    <td className="py-3 px-3 text-center">
                      {r.face_image ? (
                        <img
                          src={r.face_image}
                          alt={r.staff_name}
                          onClick={() =>
                            setPreviewPhoto({
                              img: r.face_image || "",
                              title: `${r.staff_name} • ${r.checkin_at}`,
                            })
                          }
                          className="w-10 h-10 rounded-lg object-cover border border-emerald-300 mx-auto cursor-pointer hover:scale-105 transition"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                          <UserCheck className="w-4 h-4" />
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-700 whitespace-nowrap">{r.work_date}</td>
                    <td className="py-3 px-3 font-mono text-slate-700 whitespace-nowrap">{r.checkin_at}</td>
                    <td className="py-3 px-3 font-mono text-slate-600 whitespace-nowrap">
                      {r.checkout_at || <span className="text-amber-600 font-sans font-semibold">Chưa ra ca</span>}
                    </td>
                    <td className="py-3 px-3 font-bold text-emerald-700 whitespace-nowrap">
                      {r.status === "COMPLETED" ? formatDuration(r.duration_seconds) : "Đang tính..."}
                    </td>
                    <td className="py-3 px-3 max-w-[260px]">
                      {r.checkin_lat && r.checkin_lng ? (
                        <div className="space-y-0.5">
                          <div className="flex items-start gap-1 text-[11px] font-semibold text-slate-800">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                            <span className="line-clamp-2">{getAddressText(r)}</span>
                          </div>
                          <a
                            href={`https://www.google.com/maps?q=${r.checkin_lat},${r.checkin_lng}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] text-blue-600 hover:underline font-medium"
                          >
                            <MapPin className="w-3 h-3" /> Xem trên bản đồ <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-center">
                      {r.status === "WORKING" ? (
                        <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                          Đang trong ca
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 text-[11px] font-bold">
                          Hoàn tất
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(r)}
                        title="Xóa bản ghi"
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Filter Drawer */}
      <FilterDrawer
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        onReset={() => {
          setSearch("");
          setMonth("ALL");
          setStatusFilter("ALL");
        }}
        onApply={loadData}
        title="Lọc bảng chấm công"
      >
        <div className="space-y-4">
          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">Tìm nhân viên</label>
            <div className="relative">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tên hoặc tài khoản nhân viên..."
                className="w-full pl-3 pr-8 py-2 text-xs rounded-lg border border-slate-300"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
            </div>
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
          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">Trạng thái ca</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
            >
              <option value="ALL">-- Tất cả --</option>
              <option value="WORKING">Đang trong ca (WORKING)</option>
              <option value="COMPLETED">Đã Check-out (COMPLETED)</option>
            </select>
          </div>
        </div>
      </FilterDrawer>

      {/* Export Filter Modal */}
      <ExportFilterModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        title="Xuất bảng chấm công nhân viên"
        endpoint="/attendances/export-excel"
        fallbackFilename="BangChamCong_KAS.csv"
      />

      {/* Photo Preview Modal */}
      <Modal
        isOpen={!!previewPhoto}
        onClose={() => setPreviewPhoto(null)}
        title={previewPhoto?.title || "Ảnh xác thực khuôn mặt"}
      >
        {previewPhoto && (
          <img
            src={previewPhoto.img}
            alt={previewPhoto.title}
            className="w-full max-h-[65vh] object-contain rounded-xl"
          />
        )}
      </Modal>
    </div>
  );
}
