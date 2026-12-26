"use client";

import React, { useState } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import {
  Sliders,
  Save,
  CheckCircle2,
  FileQuestion,
  Layers,
  Sparkles,
} from "lucide-react";

export default function SettingsQuestionsPage() {
  const { success } = useToast();

  const [categoryName, setCategoryName] = useState("HVN EOE - Khảo sát Trưng bày Điểm Bán Lẻ");
  const [description, setDescription] = useState("Bộ câu hỏi tiêu chuẩn đánh giá sự hiện diện của bia Heineken, Tiger, Bia Việt, Larue.");
  const [taskType, setTaskType] = useState<"SHIFT" | "PROJECT">("SHIFT");
  const [targetAudience, setTargetAudience] = useState("MALE_MER");
  const [enableReportSubmission, setEnableReportSubmission] = useState(true);

  const handleSave = () => {
    success("Lưu cấu hình thành công", "Cấu hình bộ câu hỏi HVN EOE đã được đồng bộ xuống ứng dụng di động của nhân viên MER.");
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Cấu hình hệ thống & Bộ câu hỏi khảo sát (HVN EOE)"
        description="Quản lý danh mục tác vụ, đối tượng thực hiện, điều kiện gửi báo cáo và chỉ tiêu PICOS."
        breadcrumbs={[
          { label: "Smollan Admin", href: "/admin/dashboard" },
          { label: "Cấu hình bộ câu hỏi" },
        ]}
        actions={
          <Button onClick={handleSave} className="text-xs bg-blue-600 hover:bg-blue-700" size="sm">
            <Save className="w-3.5 h-3.5 mr-1.5" /> Lưu cấu hình tác vụ
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Form: Edit Task Configuration */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Thông tin danh mục & Loại tác vụ</CardTitle>
              <CardDescription>Thiết lập thông tin chung cho dự án khảo sát Heineken EOE</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">
                  * Tên danh mục tác vụ:
                </label>
                <input
                  type="text"
                  value={categoryName}
                  onChange={(e) => setCategoryName(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-200 bg-white font-medium focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">
                  Mô tả hướng dẫn thực hiện cho MER:
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-200 bg-white font-medium focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">
                    Loại tác vụ (Task Type):
                  </label>
                  <select
                    value={taskType}
                    onChange={(e: any) => setTaskType(e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-slate-200 bg-white font-medium"
                  >
                    <option value="SHIFT">Tác vụ theo ca làm việc (ToVisit Routine)</option>
                    <option value="PROJECT">Tác vụ theo dự án / Chiến dịch đặc biệt</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">
                    Đối tượng thực hiện:
                  </label>
                  <select
                    value={targetAudience}
                    onChange={(e) => setTargetAudience(e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-slate-200 bg-white font-medium"
                  >
                    <option value="MALE_MER">Male-Mer (Nhân viên thị trường)</option>
                    <option value="AUDITOR">Auditor Độc lập (Kiểm toán bên thứ ba)</option>
                    <option value="BOTH">Tất cả nhân sự thực địa</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-800">Bật/Tắt chức năng gửi báo cáo</p>
                  <p className="text-slate-500 text-[11px]">Cho phép MER gửi dữ liệu trực tiếp từ mobile app</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableReportSubmission}
                    onChange={(e) => setEnableReportSubmission(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Info: 4 KPIs STU Scope */}
        <div className="space-y-4">
          <Card className="border-emerald-200 bg-emerald-50/40">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                <span>Tiêu chuẩn Đồ án STU</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs text-emerald-950">
              <p className="font-semibold">Bộ 3 KPI Cốt lõi được kích hoạt:</p>
              <ul className="space-y-2 text-[11px]">
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span><strong>Attendance:</strong> GPS ≤ 200m & Selfie AI 72đ</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span><strong>NND:</strong> Heineken Silver, Tiger Crystal...</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span><strong>Planogram:</strong> Target 45 vs Actual 63 (140%)</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span><strong>Images:</strong> 6 ảnh đối chứng bắt buộc</span>
                </li>
              </ul>
              <div className="p-2.5 rounded bg-white/80 border border-emerald-200 text-[10px] text-slate-600">
                Đã loại bỏ các tiêu chí phức tạp: SOD (Trưng bày thứ cấp), Visibility (Vật phẩm phụ), Power Claim theo quyết định tinh gọn.
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
