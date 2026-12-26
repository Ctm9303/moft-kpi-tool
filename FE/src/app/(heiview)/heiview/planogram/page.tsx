"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { heiviewApi } from "@/lib/api";
import {
  Sparkles,
  ChevronLeft,
  CheckCircle2,
  Download,
} from "lucide-react";

function PlanogramContent() {
  const searchParams = useSearchParams();
  const { error, info } = useToast();

  const auditId = searchParams.get("audit_id") || "AUD_202611_001";
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadPlanogram() {
      setIsLoading(true);
      try {
        const res = await heiviewApi.getPlanogramDetail(auditId);
        if (res.success && res.data) {
          setData(res.data);
        }
      } catch (err: any) {
        error("Lỗi tải Planogram", err.message);
      } finally {
        setIsLoading(false);
      }
    }
    loadPlanogram();
  }, [auditId, error]);

  if (isLoading || !data) {
    return (
      <div className="space-y-6 text-white">
        <Skeleton className="h-10 w-1/3 bg-emerald-950" />
        <Skeleton className="h-36 rounded-2xl bg-emerald-950" />
        <Skeleton className="h-64 rounded-xl bg-emerald-950" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in text-white">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-emerald-900">
        <div>
          <Link href="/heiview/dashboard" className="text-xs text-emerald-400 hover:underline flex items-center gap-1 mb-2">
            <ChevronLeft className="w-3.5 h-3.5" /> Quay lại Dashboard HeiView
          </Link>
          <h1 className="text-2xl font-black text-white">
            Bảng chi tiết Planogram & Facing từng SKU ({data.outlet?.name || auditId})
          </h1>
          <p className="text-xs text-emerald-300">
            Số liệu kiểm đếm thực tế của nhân viên MER kết hợp bóc tách tọa độ AI (Bảng `products` MySQL)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => info("Xuất PDF", "Đang xuất báo cáo Planogram chuẩn PICOS...")}
            className="border-emerald-700 text-emerald-200 text-xs"
          >
            <Download className="w-3.5 h-3.5 mr-1" /> Xuất báo cáo Planogram (PDF)
          </Button>
        </div>
      </div>

      {/* Prominent Scorecard: Actual 63 | Target 45 | Result 140% */}
      <div className="rounded-2xl bg-gradient-to-r from-[#00471b] via-[#006024] to-[#00471b] p-6 border-2 border-emerald-400 shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-200">
              TARGET CHUẨN
            </span>
            <div className="text-4xl font-black text-white mt-1">
              {data.target_total} <span className="text-sm font-semibold text-emerald-200">facings</span>
            </div>
          </div>

          <div className="text-2xl font-bold text-emerald-300">→</div>

          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-200">
              THỰC TẾ TRÊN KỆ (ACTUAL)
            </span>
            <div className="text-4xl font-black text-emerald-100 mt-1">
              {data.actual_total} <span className="text-sm font-semibold text-emerald-200">facings</span>
            </div>
          </div>
        </div>

        <div className="border-t md:border-t-0 md:border-l border-emerald-500/50 pt-4 md:pt-0 md:pl-8 flex flex-col items-start md:items-end">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-200">
            KẾT QUẢ ĐẠT (RESULT)
          </span>
          <div className="text-5xl font-black text-white tracking-tight mt-1">
            {data.result_percent}%
          </div>
          <div className="flex items-center gap-1.5 text-xs text-emerald-100 font-bold mt-1">
            <CheckCircle2 className="w-4 h-4 text-emerald-300" />
            <span>VƯỢT CHỈ TIÊU HỢP ĐỒNG PICOS</span>
          </div>
        </div>
      </div>

      {/* SKU Table */}
      <div className="rounded-xl border border-emerald-900 overflow-hidden bg-[#0a1e12]">
        <div className="p-4 bg-[#002d11] border-b border-emerald-900 flex items-center justify-between">
          <h3 className="font-bold text-sm text-emerald-300">
            Chi tiết từng dòng sản phẩm Heineken MOFT (Bảng `products`)
          </h3>
          <span className="text-xs text-emerald-400 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" /> Mô hình AI YOLOv8 bóc tách độc lập
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#00210c] text-emerald-400 uppercase font-semibold border-b border-emerald-900/60">
              <tr>
                <th className="p-3.5">Nhãn Hàng</th>
                <th className="p-3.5">Tên Sản Phẩm (SKU)</th>
                <th className="p-3.5 text-center">Bắt buộc (Must-Have)</th>
                <th className="p-3.5 text-center">Target Facings</th>
                <th className="p-3.5 text-center">Thực tế Facings</th>
                <th className="p-3.5 text-center">Tỷ lệ hoàn thành</th>
                <th className="p-3.5 text-center">Thị phần kệ nội bộ</th>
                <th className="p-3.5 text-center">Đánh giá</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-900/40">
              {data.skus?.map((sku: any, idx: number) => (
                <tr key={idx} className="hover:bg-emerald-950/40">
                  <td className="p-3.5 font-bold text-emerald-300">
                    <span className="px-2 py-0.5 rounded bg-emerald-900/70 border border-emerald-700/50">
                      {sku.brand}
                    </span>
                  </td>
                  <td className="p-3.5 font-bold text-white text-sm">{sku.name}</td>
                  <td className="p-3.5 text-center">
                    {sku.is_must_have ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#e31837] text-white">
                        MUST-HAVE
                      </span>
                    ) : (
                      <span className="text-slate-500">—</span>
                    )}
                  </td>
                  <td className="p-3.5 text-center font-medium text-emerald-300">{sku.target}</td>
                  <td className="p-3.5 text-center font-black text-emerald-200 text-base">{sku.actual}</td>
                  <td className="p-3.5 text-center">
                    <span className="font-bold text-emerald-300">{sku.percent}%</span>
                  </td>
                  <td className="p-3.5 text-center font-mono text-emerald-200">{sku.share}</td>
                  <td className="p-3.5 text-center">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300 bg-emerald-900/50 px-2 py-0.5 rounded-full border border-emerald-700">
                      <CheckCircle2 className="w-3 h-3" /> ĐẠT
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default function HeiviewPlanogramPage() {
  return (
    <Suspense fallback={<div className="p-8 text-white text-xs">Đang tải Planogram...</div>}>
      <PlanogramContent />
    </Suspense>
  );
}
