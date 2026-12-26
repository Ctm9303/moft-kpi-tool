"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  Search,
  Map,
  Home,
  Store,
  Package,
  User,
  Calendar,
  Menu,
  CheckCircle2,
  Clock,
  ArrowRight,
  Trash2,
  FileEdit,
  BarChart3,
  History,
  MapPin,
} from "lucide-react";
import { adminApi, staffOrgApi } from "@/lib/api";
import { auditStore } from "@/lib/auditStore";
import { useToast } from "@/components/ui/Toast";

interface TaskOutlet {
  id: string;
  name: string;
  address: string;
  toVisit: number;
  channel: string;
  segment: string;
  tier: string;
  leadBrand: string;
  nnd: string;
  outletType: string;
  area: string;
  bu: string;
  recommendedTime: string;
  auditProgram: string;
  status: "PENDING" | "COMPLETED";
}

export default function PortalTasksPage() {
  const router = useRouter();
  const { success, info } = useToast();
  const [tasks, setTasks] = useState<TaskOutlet[]>([]);
  const [isLoadingTasks, setIsLoadingTasks] = useState(true);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "DRAFT" | "PENDING" | "DONE">("ALL");
  const [activeTab, setActiveTab] = useState<"HOME" | "STORES" | "PRODUCTS" | "ACCOUNT">("STORES");
  const [auditVersion, setAuditVersion] = useState(0);
  const [mounted, setMounted] = useState(false);

  // Lắng nghe sự kiện khi KAS vừa hoàn tất và lưu bài audit
  useEffect(() => {
    setMounted(true);
    auditStore.syncFromServer().then(() => setAuditVersion((v) => v + 1)).catch(() => {});
    const handleUpdate = () => setAuditVersion((v) => v + 1);
    window.addEventListener("moft_audit_updated", handleUpdate);
    window.addEventListener("focus", handleUpdate);
    return () => {
      window.removeEventListener("moft_audit_updated", handleUpdate);
      window.removeEventListener("focus", handleUpdate);
    };
  }, []);

  // KAS Portal CHỈ tải danh sách cửa hàng thực tế ĐÃ ĐƯỢC PHÂN BỔ (ToVisit / Nhân viên) từ MySQL
  useEffect(() => {
    async function loadTasks() {
      setIsLoadingTasks(true);
      const baseTasks: TaskOutlet[] = [];

      try {
        const res = await staffOrgApi.getPortalMyStores();
        if (res.success && Array.isArray(res.data)) {
          res.data.forEach((s: any) => {
            const code = String(s.outlet_code || s.outlet_id);
            if (!baseTasks.some((t) => t.id === code)) {
              baseTasks.push({
                id: code,
                name: s.outlet_name || `Cửa hàng ${code}`,
                address: s.address || "",
                toVisit: Number(s.tovisit_type) || 1,
                channel: s.channel || s.segment || "Mini",
                segment: s.segment || "Mini",
                tier: s.tier || "Gold",
                leadBrand: "HEINEKEN SILVER",
                nnd: "Theo phân bổ sản phẩm & Target kỳ hiện tại",
                outletType: s.account || "Key Account",
                area: s.area || "GHCM",
                bu: s.region || "",
                recommendedTime: "08h-18h",
                auditProgram: "HVN EOE",
                status: "PENDING",
              });
            }
          });
          // Dọn bản nháp cũ của các cửa hàng đã bị xóa khỏi danh sách phân bổ
          auditStore.pruneDrafts(new Set(baseTasks.map((t) => t.id)));
        }
      } catch {
        // Không dùng dữ liệu mẫu giả khi mất kết nối / trống DB
      } finally {
        setIsLoadingTasks(false);
      }

      // Bổ sung các cửa hàng thay thế (Replace Outlet) nếu KAS vừa thực hiện ngoại lệ trên cửa hàng còn tồn tại
      const allAudits = auditStore.getAll();
      Object.values(allAudits).forEach((aud) => {
        if (aud.replacedByOutletId && !baseTasks.some((t) => t.id === aud.replacedByOutletId)) {
          baseTasks.push({
            id: aud.replacedByOutletId,
            name: `CH Thay Thế [${aud.replacedByOutletId}]`,
            address: "Cửa hàng dự phòng kích hoạt thay thế",
            toVisit: 1,
            channel: "Mini",
            segment: "Mini",
            tier: "Gold",
            leadBrand: "HEINEKEN SILVER",
            nnd: "Theo phân bổ sản phẩm & Target kỳ hiện tại",
            outletType: "Backup Outlet",
            area: "GHCM",
            bu: "",
            recommendedTime: "08h-18h",
            auditProgram: "HVN EOE (Dự phòng)",
            status: "PENDING",
          });
        }
      });
      setTasks(baseTasks);
    }
    loadTasks();
  }, [auditVersion]);

  // Filter tasks by code, name, and status pill
  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const hasDraft = mounted ? Boolean(auditStore.getDraft(t.id)) : false;
      const isDone = (mounted && auditStore.isAuditedByKas(t.id)) || t.status === "COMPLETED";
      if (statusFilter === "DRAFT" && !hasDraft) return false;
      if (statusFilter === "DONE" && !isDone) return false;
      if (statusFilter === "PENDING" && (isDone || hasDraft)) return false;

      if (!searchTerm.trim()) return true;
      const term = searchTerm.toLowerCase().trim();
      return (
        t.id.toLowerCase().includes(term) ||
        t.name.toLowerCase().includes(term) ||
        t.address.toLowerCase().includes(term) ||
        t.leadBrand.toLowerCase().includes(term)
      );
    });
  }, [tasks, searchTerm, statusFilter, auditVersion, mounted]);

  return (
    <div className="flex-1 flex flex-col justify-between pb-16 bg-slate-50">
      {/* 1. Top Header Bar - Heineken Emerald Pro */}
      <header className="bg-gradient-to-br from-[#064e3b] via-[#047857] to-[#059669] text-white px-4 py-3 shadow-md sticky top-0 z-20">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Link href="/portal" className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white transition">
              <ChevronLeft className="w-4 h-4" />
            </Link>
            <div className="flex flex-col">
              <span className="font-extrabold text-xs uppercase tracking-wide">
                DANH SÁCH CỬA HÀNG (TÁC VỤ)
              </span>
              <span className="text-[10px] text-emerald-100">
                KAS • {tasks.length} cửa hàng được phân bổ
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {mounted && auditStore.isPeriodLocked() && (
              <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-900 font-bold text-[10px]">
                🔒 KHÓA KỲ
              </span>
            )}
          </div>
        </div>
      </header>

      {/* 2. Search & Status Pills */}
      <div className="sticky top-[56px] z-10 bg-white border-b border-slate-200 px-3 py-2.5 space-y-2 shadow-xs">
        <div className="relative">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm mã cửa hàng, tên siêu thị, địa chỉ..."
            className="w-full pl-3 pr-9 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white"
          />
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 text-[11px] font-bold">
          {[
            { id: "ALL", label: `Tất cả (${tasks.length})` },
            { id: "DRAFT", label: `Đang làm dở (${mounted ? Object.keys(auditStore.getAllDrafts()).length : 0})` },
            { id: "PENDING", label: "Chưa đi" },
            { id: "DONE", label: "Đã thực hiện" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id as any)}
              className={`px-3 py-1 rounded-full whitespace-nowrap transition cursor-pointer ${
                statusFilter === tab.id
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3. List of Store Task Cards matching Image 2 */}
      <main className="p-3 space-y-3 flex-1 overflow-y-auto">
        {isLoadingTasks ? (
          <div className="bg-white rounded-2xl p-8 text-center text-slate-500 border border-slate-200 shadow-xs">
            <div className="w-7 h-7 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p className="text-xs font-semibold">Đang đồng bộ danh sách cửa hàng từ hệ thống...</p>
          </div>
        ) : tasks.length === 0 ? (
          <div className="bg-white rounded-2xl p-6 text-center text-slate-500 border border-dashed border-slate-300 shadow-xs space-y-1.5">
            <p className="text-xs font-extrabold text-slate-700">
              Chưa có cửa hàng nào được phân bổ trong kỳ này
            </p>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Dữ liệu sẽ tự động hiển thị tại đây sau khi Admin <strong>Import Danh sách Cửa hàng</strong> và thực hiện <strong>Phân bổ ToVisit / Nhân viên</strong>.
            </p>
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="bg-white rounded-2xl p-6 text-center text-slate-500 border border-slate-200 shadow-xs">
            <p className="text-xs font-semibold">Không tìm thấy cửa hàng nào phù hợp.</p>
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setStatusFilter("ALL");
              }}
              className="mt-2 text-xs text-emerald-700 font-bold hover:underline cursor-pointer"
            >
              Xóa bộ lọc tìm kiếm
            </button>
          </div>
        ) : (
          filteredTasks.map((task) => {
            const savedAudit = mounted ? auditStore.getByOutletId(task.id) : null;
            const draft = mounted ? auditStore.getDraft(task.id) : null;
            const isDone = (mounted && auditStore.isAuditedByKas(task.id)) || task.status === "COMPLETED";
            const isRejected = savedAudit?.status === "REJECTED";
            const isDisputed = savedAudit?.status === "DISPUTED";
            const isApproved = savedAudit?.status === "APPROVED";
            const hasRevisit = Boolean(savedAudit?.revisitDate);

            return (
              <div
                key={task.id}
                className={`bg-white rounded-2xl border shadow-xs overflow-hidden transition-all hover:shadow-md ${
                  draft ? "border-l-4 border-l-amber-500 border-amber-200" : "border-l-4 border-l-emerald-500 border-slate-200"
                }`}
              >
                {/* Card Header: Store ID - Name */}
                <div className="px-3.5 py-2.5 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between gap-2">
                  <h3 className="font-extrabold text-xs text-slate-900 tracking-tight truncate">
                    {task.id} - {task.name}
                  </h3>
                  {draft ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 flex items-center gap-1 shrink-0">
                      <FileEdit className="w-3 h-3" /> Đang làm dở
                    </span>
                  ) : isRejected ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 flex items-center gap-1">
                      ⚠ QC Từ chối
                    </span>
                  ) : isDisputed ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 flex items-center gap-1">
                      ⚖ Đang khiếu nại
                    </span>
                  ) : isApproved ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 flex items-center gap-1">
                      ✓ Đã duyệt QC
                    </span>
                  ) : hasRevisit ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-700 flex items-center gap-1">
                      📅 Revisit: {savedAudit?.revisitDate}
                    </span>
                  ) : isDone ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-700 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-blue-600" />
                      <span>Đã thực hiện</span>
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                      Chưa thực hiện
                    </span>
                  )}
                </div>

                {/* Card Body: Key-Value Table matching Image 2 */}
                <div className="p-3 text-[11px] leading-relaxed text-slate-700 space-y-1">
                  <div className="grid grid-cols-12 gap-1">
                    <span className="col-span-4 font-semibold text-slate-500">Địa chỉ:</span>
                    <span className="col-span-8 text-slate-800 font-medium">{task.address}</span>
                  </div>
                  <div className="grid grid-cols-12 gap-1">
                    <span className="col-span-4 font-semibold text-slate-500">ToVisit:</span>
                    <span className="col-span-8 text-slate-800">{task.toVisit}</span>
                  </div>
                  <div className="grid grid-cols-12 gap-1">
                    <span className="col-span-4 font-semibold text-slate-500">Channel:</span>
                    <span className="col-span-8 text-slate-800">{task.channel}</span>
                  </div>
                  <div className="grid grid-cols-12 gap-1">
                    <span className="col-span-4 font-semibold text-slate-500">Segment:</span>
                    <span className="col-span-8 text-slate-800">{task.segment}</span>
                  </div>
                  <div className="grid grid-cols-12 gap-1">
                    <span className="col-span-4 font-semibold text-slate-500">Tier:</span>
                    <span className="col-span-8 font-semibold text-amber-600">{task.tier}</span>
                  </div>
                  <div className="grid grid-cols-12 gap-1">
                    <span className="col-span-4 font-semibold text-slate-500">LeadBrand:</span>
                    <span className="col-span-8 font-bold text-slate-900">{task.leadBrand}</span>
                  </div>
                  <div className="grid grid-cols-12 gap-1">
                    <span className="col-span-4 font-semibold text-slate-500">NND:</span>
                    <span className="col-span-8 text-slate-800 leading-snug">{task.nnd}</span>
                  </div>
                  <div className="grid grid-cols-12 gap-1">
                    <span className="col-span-4 font-semibold text-slate-500">Loại outlet:</span>
                    <span className="col-span-8 text-slate-800">{task.outletType}</span>
                  </div>
                  <div className="grid grid-cols-12 gap-1">
                    <span className="col-span-4 font-semibold text-slate-500">Area:</span>
                    <span className="col-span-8 text-slate-800">{task.area}</span>
                  </div>
                  <div className="grid grid-cols-12 gap-1">
                    <span className="col-span-4 font-semibold text-slate-500">BU:</span>
                    <span className="col-span-8 text-slate-800">{task.bu}</span>
                  </div>
                  <div className="grid grid-cols-12 gap-1">
                    <span className="col-span-4 font-semibold text-slate-500">Thời gian audit:</span>
                    <span className="col-span-8 text-slate-800 font-semibold text-indigo-700">
                      {task.recommendedTime}
                    </span>
                  </div>

                  <div className="pt-1">
                    <span className="font-bold text-[10px] uppercase tracking-wider text-slate-500 block">
                      {task.auditProgram}
                    </span>
                  </div>
                </div>

                {/* Action Buttons: Google Maps + Vào khảo sát / Tiếp tục + Xóa bản nháp */}
                <div className="px-3 pb-3 flex items-center gap-2">
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(task.name + " " + task.address)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-[11px] font-bold inline-flex items-center gap-1 shrink-0 transition"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    Maps
                  </a>
                  <Link
                    href={`/portal/tasks/${task.id}`}
                    className={`flex-1 py-2 rounded-xl text-center text-xs font-bold block transition-all shadow-xs cursor-pointer ${
                      draft
                        ? "bg-amber-500 text-white hover:bg-amber-600"
                        : isRejected
                        ? "bg-rose-600 text-white hover:bg-rose-700"
                        : isDisputed
                        ? "bg-amber-600 text-white hover:bg-amber-700"
                        : isApproved
                        ? "bg-emerald-600 text-white hover:bg-emerald-700"
                        : hasRevisit
                        ? "bg-purple-600 text-white hover:bg-purple-700"
                        : isDone
                        ? "bg-blue-600 text-white hover:bg-blue-700"
                        : "bg-emerald-600 text-white hover:bg-emerald-700"
                    }`}
                  >
                    {draft
                      ? "Tiếp tục bản nháp →"
                      : isRejected
                      ? "Bị từ chối • Sửa lại"
                      : isDisputed
                      ? "Đang khiếu nại"
                      : isApproved
                      ? "Đã duyệt • Xem lại"
                      : hasRevisit
                      ? `Revisit (${savedAudit?.revisitDate})`
                      : isDone
                      ? "Đã gửi • Sửa lại"
                      : "Vào khảo sát →"}
                  </Link>
                  {(draft || (savedAudit && !isApproved)) && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!confirm(`Bạn có chắc chắn muốn xóa ${draft ? "bản nháp" : "phiếu chưa duyệt"} của ${task.name}?`)) return;
                        if (draft) {
                          auditStore.deleteDraft(task.id);
                          success("Đã xóa bản nháp", `Đã gỡ bản nháp của ${task.name}.`);
                        } else {
                          auditStore.deleteAudit(task.id);
                          success("Đã xóa phiếu khảo sát", `Đã gỡ phiếu chưa duyệt của ${task.name}.`);
                        }
                        setAuditVersion((v) => v + 1);
                      }}
                      title="Xóa bản nháp / phiếu chưa duyệt"
                      className="p-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 transition cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </main>

      {/* 4. Bottom Navigation Bar - Heineken Emerald Pro */}
      <nav className="fixed bottom-0 inset-x-0 w-full sm:max-w-lg md:max-w-2xl mx-auto bg-white/95 backdrop-blur-md border-t border-slate-200 text-slate-500 z-30 grid grid-cols-4 py-2 text-center text-[10px] font-bold shadow-lg">
        <Link href="/portal" className="flex flex-col items-center gap-0.5 hover:text-emerald-700">
          <Home className="w-4 h-4" />
          <span>Trang chủ</span>
        </Link>
        <Link href="/portal/tasks" className="flex flex-col items-center gap-0.5 text-emerald-700">
          <Store className="w-4 h-4" />
          <span>Cửa hàng</span>
        </Link>
        <Link href="/portal/attendance" className="flex flex-col items-center gap-0.5 hover:text-emerald-700">
          <Clock className="w-4 h-4" />
          <span>Chấm công</span>
        </Link>
        <Link href="/portal/kpi" className="flex flex-col items-center gap-0.5 hover:text-emerald-700">
          <BarChart3 className="w-4 h-4" />
          <span>Tiến độ KPI</span>
        </Link>
      </nav>
    </div>
  );
}
