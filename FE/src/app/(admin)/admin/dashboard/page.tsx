"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { adminApi } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import {
  Store,
  CalendarCheck,
  CheckCircle2,
  Award,
  TrendingUp,
  MapPin,
  Clock,
  ArrowRight,
  RefreshCw,
  ExternalLink,
} from "lucide-react";

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchLiveStats = async () => {
    setIsRefreshing(true);
    try {
      const res = await adminApi.getDashboardStats();
      if (res.success && res.data) {
        setStats(res.data);
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchLiveStats();
  }, []);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-14 w-1/3" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      <PageHeader
        title="Tổng quan điều hành dự án HVN EOE"
        description="Báo cáo số liệu thời gian thực được tổng hợp 100% từ cơ sở dữ liệu MySQL (Smollan WampServer)."
        breadcrumbs={[
          { label: "Smollan Admin", href: "/admin/dashboard" },
          { label: "Dashboard" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchLiveStats}
              isLoading={isRefreshing}
              className="text-xs"
            >
              <RefreshCw className="w-3.5 h-3.5 mr-1" />
              Làm mới số liệu Live
            </Button>
            <Link href="/admin/tasks/hvn-eoe">
              <Button size="sm" className="text-xs bg-blue-600 hover:bg-blue-700">
                Xem tất cả khảo sát <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </Button>
            </Link>
          </div>
        }
      />

      {/* 4 Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1 */}
        <Card className="hover:shadow-md transition-shadow border-l-4 border-l-blue-600">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Tổng cửa hàng phụ trách
              </p>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                {stats?.total_outlets || 0} <span className="text-xs font-normal text-slate-500">điểm bán</span>
              </h3>
              <p className="text-[11px] text-emerald-600 font-medium flex items-center gap-1 mt-1">
                <TrendingUp className="w-3 h-3" />
                <span>100% dữ liệu MySQL Live</span>
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400 flex items-center justify-center">
              <Store className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        {/* Card 2 */}
        <Card className="hover:shadow-md transition-shadow border-l-4 border-l-indigo-600">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Tỷ lệ viếng thăm ToVisit
              </p>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                {stats?.tovisit_rate || 0}%
              </h3>
              <p className="text-[11px] text-indigo-600 font-medium flex items-center gap-1 mt-1">
                <span>{stats?.completed_plans || 0}/{stats?.total_plans || 0} kế hoạch hoàn tất</span>
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400 flex items-center justify-center">
              <CalendarCheck className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        {/* Card 3 */}
        <Card className="hover:shadow-md transition-shadow border-l-4 border-l-emerald-600">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Khảo sát thành công
              </p>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                {stats?.survey_success_rate || 0}%
              </h3>
              <p className="text-[11px] text-emerald-600 font-medium flex items-center gap-1 mt-1">
                <CheckCircle2 className="w-3 h-3" />
                <span>GPS ≤ 200m & Ảnh hợp lệ</span>
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        {/* Card 4 */}
        <Card className="hover:shadow-md transition-shadow border-l-4 border-l-amber-500">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Đạt chuẩn Perfect Store
              </p>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                {stats?.perfect_store_rate || 0}%
              </h3>
              <p className="text-[11px] text-amber-600 font-medium flex items-center gap-1 mt-1">
                <Award className="w-3 h-3" />
                <span>Planogram ≥ 100% & Đầy đủ SKU</span>
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400 flex items-center justify-center">
              <Award className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Progress by Area & Chain Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Progress by Area */}
        <Card>
          <CardHeader>
            <CardTitle>Tiến độ khảo sát theo Vùng (Area - Live DB)</CardTitle>
            <CardDescription>
              Tỷ lệ hoàn thành chỉ tiêu các vùng từ cơ sở dữ liệu
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {stats?.area_progress?.map((a: any, i: number) => {
              const pct = a.total > 0 ? Math.round((a.completed / a.total) * 100) : 0;
              return (
                <div key={i} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">Khu vực {a.area}</span>
                    <span className="text-slate-500 font-medium">
                      {a.completed}/{a.total} cửa hàng ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div className="h-full rounded-full bg-blue-600 transition-all duration-500" style={{ width: `${Math.max(pct, 15)}%` }} />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Progress by Retail Chain */}
        <Card>
          <CardHeader>
            <CardTitle>Phân bổ theo Chuỗi bán lẻ (Subaccount - Live DB)</CardTitle>
            <CardDescription>
              Số lượng cửa hàng thực tế phân loại theo hệ thống chuỗi siêu thị
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {stats?.subaccount_progress?.map((c: any, i: number) => (
              <div key={i} className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{c.account}</span>
                  <span className="text-slate-500 font-medium">
                    {c.count} điểm bán
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full rounded-full bg-emerald-500 transition-all duration-500" style={{ width: `${(c.count / stats.total_outlets) * 100}%` }} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Live Stream: Hoạt động gần đây */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Hoạt động khảo sát gần đây (Realtime Feed)</CardTitle>
            <CardDescription>
              Các phiên audit thực tế trong bảng `audits` được gửi về từ hiện trường
            </CardDescription>
          </div>
          <Link href="/admin/tasks/hvn-eoe">
            <Button variant="ghost" size="sm" className="text-xs text-blue-600">
              Xem tất cả
            </Button>
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {stats?.recent_audits?.map((audit: any) => (
              <div
                key={audit.id}
                className="flex flex-col md:flex-row md:items-center justify-between p-4 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors gap-3"
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                    {audit.outlet?.tier?.[0] || "P"}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-slate-900 dark:text-white">
                        {audit.outlet?.name}
                      </span>
                      <span className="text-xs text-slate-500 font-mono">({audit.outlet_id})</span>
                      <StatusBadge status={audit.status} />
                    </div>
                    <div className="flex items-center gap-4 text-xs text-slate-500 mt-1 flex-wrap">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {audit.outlet?.district}, {audit.outlet?.province} (Lệch {audit.distance_meters}m)
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {formatDate(audit.checkin_time, true)}
                      </span>
                      <span>
                        MER: <strong className="text-slate-700 dark:text-slate-300">{audit.merchandiser?.full_name}</strong>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end md:self-center">
                  <Link href={`/admin/tasks/hvn-eoe/${audit.id}`}>
                    <Button variant="outline" size="sm" className="text-xs">
                      Chi tiết KQ <ExternalLink className="w-3.5 h-3.5 ml-1" />
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
