import React from "react";
import Link from "next/link";
import { AlertTriangle, Home } from "lucide-react";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl shadow-lg p-8 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-7 h-7" />
        </div>
        <div className="text-4xl font-black text-slate-900">404</div>
        <h1 className="text-base font-extrabold text-slate-800">Không tìm thấy trang yêu cầu</h1>
        <p className="text-xs text-slate-500 leading-relaxed">
          Đường dẫn bạn truy cập không tồn tại hoặc đã bị di chuyển trong hệ thống Smollan MOFT KPI Tool.
        </p>
        <div className="pt-2 flex items-center justify-center gap-3">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition"
          >
            <Home className="w-4 h-4" />
            Về trang chủ / Đăng nhập
          </Link>
        </div>
      </div>
    </div>
  );
}
