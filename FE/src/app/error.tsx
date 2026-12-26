"use client";

import React from "react";
import Link from "next/link";
import { ShieldAlert, RefreshCw, Home } from "lucide-react";

export default function GlobalErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl shadow-lg p-8 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h1 className="text-base font-extrabold text-slate-900">Hệ thống đang gặp sự cố tạm thời</h1>
        <p className="text-xs text-slate-500 leading-relaxed">
          Yêu cầu của bạn chưa thể hoàn tất lúc này. Thông tin kỹ thuật đã được bảo mật và ghi nhận để xử lý. Vui lòng thử lại hoặc quay về trang chủ.
        </p>
        <div className="pt-2 flex items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Thử lại
          </button>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold"
          >
            <Home className="w-3.5 h-3.5" />
            Về trang chủ
          </Link>
        </div>
      </div>
    </div>
  );
}
