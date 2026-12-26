"use client";

import React, { useState, useEffect } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardContent } from "@/components/ui/Card";
import { staffOrgApi } from "@/lib/api";
import { User } from "lucide-react";

export default function StaffOrganizationPage() {
  const [stats, setStats] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    staffOrgApi
      .getOrganization()
      .then((res) => {
        if (res.success && res.data?.stats) {
          setStats(res.data.stats);
        }
      })
      .finally(() => setIsLoading(false));
  }, []);

  const topNodes = stats.filter((s) => !s.parent_code || s.parent_code === "ADMIN");
  const getChildren = (code: string) => stats.filter((s) => s.parent_code === code);

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Tổ chức"
        description="Thống kê nhân sự theo chức vụ và biểu đồ cấp bậc phân quyền."
        breadcrumbs={[
          { label: "Smollan Admin", href: "/admin/dashboard" },
          { label: "Danh sách Nhân viên", href: "/admin/staffs" },
          { label: "Tổ chức" },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Thống kê */}
        <Card className="lg:col-span-3">
          <div className="px-4 py-3 border-b border-slate-200 font-semibold text-sm text-slate-800">
            Thống kê
          </div>
          <CardContent className="p-0 divide-y divide-slate-100">
            {isLoading ? (
              <div className="p-4 text-xs text-slate-400">Đang tải...</div>
            ) : (
              stats.map((s) => (
                <div key={s.code} className="px-4 py-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-800">{s.display_name}</p>
                    <p className="text-[11px] text-slate-400">{s.code}</p>
                  </div>
                  <div className="flex items-center gap-1 text-sm font-semibold text-slate-700">
                    <span>{s.staff_count}</span>
                    <User className="w-3.5 h-3.5 text-slate-400" />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Right: Biểu đồ cấp bậc phân quyền */}
        <Card className="lg:col-span-9">
          <div className="px-4 py-3 border-b border-slate-200 font-semibold text-sm text-slate-800">
            Biểu đồ cấp bậc phân quyền
          </div>
          <CardContent className="p-6 overflow-x-auto">
            <div className="min-w-[720px] flex flex-col items-center">
              <div className="px-6 py-2 rounded bg-sky-400 text-white font-semibold text-xs shadow-sm">
                Admin
              </div>
              <div className="w-px h-6 bg-slate-300" />
              <div className="w-full border-t border-slate-300" />
              <div className="flex flex-wrap justify-center gap-4 pt-4">
                {topNodes.map((node) => {
                  const children = getChildren(node.code);
                  return (
                    <div key={node.code} className="flex flex-col items-center">
                      <div className="px-3 py-1.5 rounded bg-sky-400 text-white text-[11px] font-medium shadow-xs text-center whitespace-nowrap">
                        {node.display_name}
                      </div>
                      {children.length > 0 && (
                        <>
                          <div className="w-px h-5 bg-slate-300" />
                          <div className="flex flex-col gap-2 items-center">
                            {children.map((c) => (
                              <div
                                key={c.code}
                                className="px-3 py-1.5 rounded bg-sky-400 text-white text-[11px] font-medium shadow-xs text-center whitespace-nowrap"
                              >
                                {c.display_name}
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
