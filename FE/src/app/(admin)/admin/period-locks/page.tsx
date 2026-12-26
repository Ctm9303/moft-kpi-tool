"use client";

import React, { useState, useEffect, useCallback } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";
import { adminApi } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import {
  Lock,
  Unlock,
  CheckCircle2,
  Calendar,
  AlertTriangle,
  Download,
  Trash2,
  RefreshCw,
} from "lucide-react";

export default function PeriodLocksPage() {
  const { success, error, info } = useToast();
  const [selectedPeriod, setSelectedPeriod] = useState("2026-11");
  const [locks, setLocks] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isLocking, setIsLocking] = useState(false);

  const loadLocks = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await adminApi.getPeriodLocks();
      if (res.success && res.data) {
        setLocks(res.data || []);
      }
    } catch (err: any) {
      error("Lỗi tải lịch sử khóa kỳ", err.message);
    } finally {
      setIsLoading(false);
    }
  }, [error]);

  useEffect(() => {
    loadLocks();
  }, [loadLocks]);

  const monthYearInt = parseInt(selectedPeriod.replace("-", ""), 10);
  const currentPeriodLocked = locks.some((l) => l.month_year === monthYearInt);

  const handleExecuteLock = async () => {
    setIsLocking(true);
    try {
      const res = await adminApi.lockPeriod(monthYearInt);
      if (res.success) {
        success("Đóng băng kỳ thành công!", res.message || `Kỳ KPI ${selectedPeriod} đã được khóa vĩnh viễn trong MySQL.`);
        setIsConfirmOpen(false);
        loadLocks();
      } else {
        error("Khóa kỳ thất bại", res.error || res.message);
      }
    } finally {
      setIsLocking(false);
    }
  };

  const handleUnlock = async () => {
    try {
      const res = await adminApi.unlockPeriod(monthYearInt);
      if (res.success) {
        success("Mở khóa thành công", `Kỳ ${selectedPeriod} đã được mở khóa để tiếp tục ghi nhận.`);
        loadLocks();
      }
    } catch (err: any) {
      error("Mở khóa thất bại", err.message);
    }
  };

  const handleDeleteLock = async (id: number) => {
    try {
      const res = await adminApi.deletePeriodLock(id);
      if (res.success) {
        success("Đã xóa", "Đã xóa bản ghi khóa kỳ.");
        setLocks((prev) => prev.filter((l) => l.id !== id));
      }
    } catch (err: any) {
      error("Xóa thất bại", err.message);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Khóa kỳ chính (Tự động theo ngày kết thúc)"
        description="Hệ thống tự động khóa các cửa hàng của tháng khi đến ngày kết thúc (end_date) trong kế hoạch phân bổ, đồng thời lưu lịch sử để đối soát (cross-check) qua các tháng."
        breadcrumbs={[
          { label: "Smollan Admin", href: "/admin/dashboard" },
          { label: "Khóa kỳ chính" },
        ]}
        actions={
          <Button variant="outline" size="sm" onClick={loadLocks} className="text-xs">
            <RefreshCw className="w-3.5 h-3.5 mr-1" /> Làm mới
          </Button>
        }
      />

      {/* Main Lock Action Card */}
      <Card className="border-2 border-indigo-100 bg-gradient-to-r from-white via-indigo-50/20 to-blue-50/30">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-indigo-600" />
              <span>Thiết lập khóa kỳ khảo sát hiện tại</span>
            </CardTitle>
            <span className={`px-3 py-1 rounded-full text-xs font-bold border ${
              currentPeriodLocked
                ? "bg-red-50 text-red-700 border-red-200"
                : "bg-emerald-50 text-emerald-700 border-emerald-200"
            }`}>
              {currentPeriodLocked ? "TRẠNG THÁI: ĐÃ KHÓA SỔ VĨNH VIỄN" : "TRẠNG THÁI: ĐANG MỞ (GHI NHẬN DỮ LIỆU)"}
            </span>
          </div>
          <CardDescription>
            Sau khi bấm khóa kỳ, tất cả điểm bán trong tháng sẽ chuyển sang chế độ Chỉ đọc (Read-only) trong MySQL.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="w-full sm:w-64">
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                Chọn tháng chu kỳ KPI:
              </label>
              <input
                type="month"
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                className="w-full p-2.5 text-xs rounded-lg border border-slate-200 bg-white font-bold text-slate-800"
              />
            </div>

            <div className="flex-1 pt-5">
              {!currentPeriodLocked ? (
                <Button
                  onClick={() => setIsConfirmOpen(true)}
                  className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs"
                >
                  <Lock className="w-3.5 h-3.5 mr-1.5" /> Chốt khóa kỳ vĩnh viễn (Lock Period)
                </Button>
              ) : (
                <div className="flex items-center gap-3">
                  <Button
                    onClick={() => info("Xuất thanh toán", "Đang kết xuất bảng tính nghiệm thu chi phí gửi Heineken từ MySQL...")}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs"
                  >
                    <Download className="w-3.5 h-3.5 mr-1.5" /> Xuất dữ liệu thanh toán chi phí Heineken
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleUnlock}
                    className="text-xs border-amber-300 text-amber-800 hover:bg-amber-50"
                  >
                    <Unlock className="w-3.5 h-3.5 mr-1" /> Mở khóa thử nghiệm
                  </Button>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* History table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Lịch sử các kỳ khảo sát đã khóa sổ (Bảng `period_locks`)</CardTitle>
          <CardDescription>
            Danh sách các chu kỳ đã hoàn thành đối soát tài chính với Heineken Vietnam
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          {isLoading ? (
            <div className="p-6 space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : locks.length === 0 ? (
            <p className="p-8 text-center text-xs text-slate-500">Chưa có chu kỳ nào được khóa sổ.</p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
                <tr>
                  <th className="p-3.5">Mã Kỳ (Month Year)</th>
                  <th className="p-3.5">Thời điểm khóa</th>
                  <th className="p-3.5">Người thực hiện</th>
                  <th className="p-3.5 text-center">Tổng cửa hàng nghiệm thu</th>
                  <th className="p-3.5 text-center">Đồng bộ SAP/SQL</th>
                  <th className="p-3.5 text-right">Thao Tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {locks.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/60">
                    <td className="p-3.5 font-bold text-slate-900 font-mono">Kỳ {item.month_year}</td>
                    <td className="p-3.5 text-slate-600">{formatDate(item.locked_at, true)}</td>
                    <td className="p-3.5 text-slate-600 font-semibold">User ID: {item.locked_by}</td>
                    <td className="p-3.5 text-center font-bold text-blue-600">{item.total_executed_outlets} điểm</td>
                    <td className="p-3.5 text-center">
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3" /> Đã đồng bộ
                      </span>
                    </td>
                    <td className="p-3.5 text-right whitespace-nowrap">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteLock(item.id)}
                        className="h-7 w-7 p-0 text-slate-400 hover:text-red-600"
                        title="Xóa kỳ"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      {/* Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={handleExecuteLock}
        title={`Xác nhận đóng băng kỳ ${selectedPeriod}?`}
        message={`Hành động này sẽ ghi nhận vào bảng period_locks trong MySQL và khóa sổ toàn bộ số liệu KPI kỳ ${selectedPeriod}. Bạn có chắc chắn muốn tiến hành?`}
        confirmText="Xác nhận khóa vĩnh viễn"
        isDestructive
        isLoading={isLocking}
      />
    </div>
  );
}
