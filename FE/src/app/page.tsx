"use client";

import React from "react";
import Link from "next/link";
import { Layers, Star, ArrowRight, ShieldCheck, CheckCircle2, Database, Sparkles, MapPin, BarChart3, Users } from "lucide-react";
import { Button } from "@/components/ui/Button";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col justify-between selection:bg-blue-600">
      {/* Top Header */}
      <header className="border-b border-slate-800/80 px-8 py-5 flex items-center justify-between backdrop-blur-md sticky top-0 z-20">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center font-bold text-white shadow-lg">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-extrabold text-lg tracking-tight">SMOLLAN VIETNAM</h1>
            <p className="text-xs text-slate-400">Heineken MOFT Merchandising Operations Platform</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-950/60 text-emerald-400 text-xs border border-emerald-800">
            <ShieldCheck className="w-4 h-4" />
            {/* <span className="font-medium">Backend Live: Laravel 11 (MySQL WampServer)</span> */}
          </div>
        </div>
      </header>

      {/* Hero Content */}
      <main className="max-w-6xl mx-auto px-6 py-12 flex-1 flex flex-col justify-center items-center text-center">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-500/10 text-blue-400 text-xs font-semibold border border-blue-500/20 mb-6">
          <Sparkles className="w-3.5 h-3.5 text-blue-400" />
          {/* <span>Luận văn tốt nghiệp STU — Hệ Thống Giám Sát & Đánh Giá KPI Thực Địa</span> */}
        </div>

        <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight max-w-4xl leading-tight">
          Hệ Thống Quản Lý Vận Hành Merchandising <br />
          <span className="bg-gradient-to-r from-blue-400 via-indigo-300 to-emerald-400 bg-clip-text text-transparent">
            & Theo Dõi KPI Điểm Bán Lẻ (Heineken MOFT)
          </span>
        </h2>

        <p className="text-slate-400 text-sm md:text-base max-w-2xl mt-4 leading-relaxed">
          Tối ưu hóa toàn diện: Nhập dữ liệu Master Storelist từ Excel, thuật toán Greedy chia tuyến ToVisit P1..P10,
          khảo sát thực địa GPS ≤200m, AI bóc tách lon bia Planogram 140%, và báo cáo số liệu HeiView Realtime.
        </p>

        {/* Portals Selection Grid */}
        <div className="grid md:grid-cols-2 gap-8 w-full max-w-4xl mt-12 text-left">
          {/* Portal 1: Smollan Admin Portal */}
          <div className="group relative rounded-2xl border border-slate-800 bg-gradient-to-b from-slate-900 to-slate-950 p-8 shadow-2xl hover:border-blue-500/50 transition-all duration-300 flex flex-col justify-between">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl pointer-events-none group-hover:bg-blue-500/20 transition-colors" />
            <div>
              <div className="w-12 h-12 rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30 flex items-center justify-center mb-6">
                <Layers className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-blue-400">DÀNH CHO QUẢN TRỊ / OPS MANAGER</span>
              <h3 className="text-2xl font-bold text-white mt-1 mb-3">Smollan Admin Portal</h3>
              <p className="text-xs text-slate-400 leading-relaxed mb-6">
                Trung tâm điều hành EOE: Quản lý danh sách 195 cửa hàng, chạy thuật toán ToVisit chia ca MER, duyệt kết quả khảo sát thực địa và chốt kỳ khóa quỹ thưởng KPI.
              </p>

              <ul className="space-y-2 text-xs text-slate-300 mb-8">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-400" />
                  <span>Quản lý khảo sát HVN EOE & Chi tiết 2 cột (Audio, Ảnh, PICOS)</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-400" />
                  <span>Nạp Master Storelist Excel & Tự động chạy Greedy ToVisit</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-400" />
                  <span>Đóng băng kỳ khóa sổ (Period Lock) xuất thanh toán</span>
                </li>
              </ul>
            </div>

            <div className="flex items-center gap-3">
              <Link href="/admin/dashboard" className="flex-1">
                <Button className="w-full bg-blue-600 hover:bg-blue-500 font-semibold text-xs py-2.5">
                  Vào Dashboard Admin <ArrowRight className="w-4 h-4 ml-1.5" />
                </Button>
              </Link>
              <Link href="/login">
                <Button variant="outline" className="text-xs border-slate-700 hover:bg-slate-800 text-slate-300">
                  Đăng nhập
                </Button>
              </Link>
            </div>
          </div>

          {/* Portal 2: Heineken HeiView Portal */}
          <div className="group relative rounded-2xl border border-emerald-950 bg-gradient-to-b from-[#002810] to-[#001709] p-8 shadow-2xl hover:border-emerald-500/50 transition-all duration-300 flex flex-col justify-between">
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none group-hover:bg-emerald-500/20 transition-colors" />
            <div>
              <div className="w-12 h-12 rounded-xl bg-white text-[#00702a] flex items-center justify-center mb-6 shadow-md">
                <Star className="w-6 h-6 fill-[#e31837] text-[#e31837]" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">DÀNH CHO KAS & KHÁCH HÀNG HEINEKEN</span>
              <h3 className="text-2xl font-bold text-white mt-1 mb-3">HeiView Realtime Portal</h3>
              <p className="text-xs text-emerald-200/80 leading-relaxed mb-6">
                Báo cáo số liệu trực quan độc quyền dành cho khách hàng Heineken: Đánh giá 4 KPI trọng tâm (Attendance, NND, Planogram 140%, Images) và phúc khảo kết quả.
              </p>

              <ul className="space-y-2 text-xs text-emerald-100/90 mb-8">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>HeiView Report: KPI Facing Target 45 vs Actual 63 (Đạt 140%)</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Dãy ảnh minh chứng thực tế (Photo Strip) độ phân giải cao</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Form phúc khảo KAS Review tương tác trực tiếp</span>
                </li>
              </ul>
            </div>

            <div className="flex items-center gap-3">
              <Link href="/heiview/dashboard" className="flex-1">
                <Button className="w-full bg-[#00702a] hover:bg-[#009938] font-semibold text-xs py-2.5">
                  Vào HeiView Report <ArrowRight className="w-4 h-4 ml-1.5" />
                </Button>
              </Link>
              <Link href="/login">
                <Button variant="outline" className="text-xs border-emerald-800 hover:bg-emerald-900/60 text-emerald-200">
                  Đăng nhập
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Feature Highlights Bar */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full max-w-4xl mt-12 pt-8 border-t border-slate-800/80 text-left">
          <div className="p-3">
            <div className="flex items-center gap-2 text-blue-400 text-xs font-bold mb-1">
              <MapPin className="w-4 h-4" />
              <span>GPS ≤ 200m</span>
            </div>
            <p className="text-[11px] text-slate-400">Kiểm tra tọa độ Haversine chống gian lận chấm công</p>
          </div>
          <div className="p-3">
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold mb-1">
              <BarChart3 className="w-4 h-4" />
              <span>Planogram 140%</span>
            </div>
            <p className="text-[11px] text-slate-400">Đếm chuẩn xác 63/45 facings bia Heineken & Tiger</p>
          </div>
          <div className="p-3">
            <div className="flex items-center gap-2 text-amber-400 text-xs font-bold mb-1">
              <Users className="w-4 h-4" />
              <span>Multi-Role Auth</span>
            </div>
            <p className="text-[11px] text-slate-400">Sanctum 2 Guards tách biệt Admin & Field Users</p>
          </div>
          <div className="p-3">
            <div className="flex items-center gap-2 text-purple-400 text-xs font-bold mb-1">
              <Database className="w-4 h-4" />
              <span>15 Bảng MySQL</span>
            </div>
            <p className="text-[11px] text-slate-400">Đồng bộ hoàn chỉnh với phpMyAdmin WampServer</p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 px-8 py-4 text-center text-xs text-slate-500">
        © 2026 Smollan Vietnam Co., Ltd. Đề tài Nghiên cứu Khoa học & Luận văn tốt nghiệp Trường ĐH Công nghệ Sài Gòn (STU).
      </footer>
    </div>
  );
}
