"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Layers,
  Star,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  Lock,
  User,
  ExternalLink,
} from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import { authApi } from "@/lib/api";

export default function UnifiedLoginPage() {
  const router = useRouter();
  const { success, error } = useToast();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("reason") === "session_timeout") {
      setSessionNotice("Phiên làm việc đã hết hạn do không thao tác trong 30 phút. Vui lòng đăng nhập lại.");
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const res = await authApi.login({ username, password });

      if (res.success && res.data) {
        const { access_token, role, redirect, user: userInfo } = res.data;

        localStorage.setItem("smollan_token", access_token);
        localStorage.setItem("smollan_user", JSON.stringify(userInfo));
        localStorage.setItem("smollan_role", role);

        const targetName = redirect === "/heiview/dashboard" ? "HeiView Realtime Report" : "Cổng Quản trị Vận hành (Portal)";
        success(
          "Đăng nhập thành công!",
          `Chào mừng ${userInfo?.full_name || username} (${role}). Đang chuyển hướng vào ${targetName}...`
        );

        setTimeout(() => {
          router.push(redirect || "/admin/dashboard");
        }, 300);
      } else {
        error("Đăng nhập thất bại", res.message || "Tài khoản hoặc mật khẩu không chính xác.");
      }
    } catch (err: any) {
      error("Đăng nhập thất bại", err.message || "Tài khoản hoặc mật khẩu không chính xác.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col justify-between p-4 selection:bg-emerald-600 selection:text-white"
      style={{
        background: "radial-gradient(ellipse at 50% 20%, #0d1e3d 0%, #060e22 55%, #020713 100%)",
      }}
    >
      {/* Top Brand Bar */}
      <div className="w-full max-w-6xl mx-auto flex items-center justify-between py-3 px-2">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-emerald-500 flex items-center justify-center shadow-lg border border-white/20">
            <Layers className="w-5 h-5 text-white" />
          </div>
          <div className="flex flex-col">
            <span className="font-extrabold text-sm tracking-wider text-white">SMOLLAN VIETNAM</span>
            <span className="text-[10px] text-slate-400">Heineken MOFT Project</span>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-950/70 border border-emerald-600/40 text-emerald-400 text-xs">
            <Star className="w-3.5 h-3.5 fill-[#e31837] text-[#e31837]" />
            <span className="font-semibold text-[11px]">Đối tác Heineken Vietnam</span>
          </div>
        </div>
      </div>

      {/* Main Login Card */}
      <div className="w-full max-w-md mx-auto my-auto py-6">
        <div className="bg-white rounded-3xl p-8 shadow-2xl border border-slate-100 relative overflow-hidden">
          {/* Top Brand Ribbon */}
          <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-blue-600 via-emerald-500 to-amber-500" />

          {/* Heading */}
          <div className="text-center mb-6">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold uppercase tracking-wider mb-3">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              <span>Hệ thống Đăng nhập Hợp nhất</span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">ĐĂNG NHẬP</h1>
            <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
              Nhập tài khoản để tự động kiểm tra quyền và chuyển hướng theo phân quyền hệ thống
            </p>
          </div>

          {/* Session Timeout Notice */}
          {sessionNotice && (
            <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium">
              {sessionNotice}
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Username Input */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                TÀI KHOẢN / MÃ NHÂN VIÊN
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Nhập admin, KAS ID, Auditor ID hoặc client1..."
                  required
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm font-medium focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none transition-all"
                />
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              </div>
            </div>

            {/* Password Input */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  MẬT KHẨU
                </label>
                <span className="text-[10px] text-slate-400 font-medium">Mặc định: 123456</span>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu..."
                  required
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm font-medium focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none transition-all"
                />
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-emerald-600 hover:from-blue-500 hover:to-emerald-500 text-white font-bold text-sm shadow-lg shadow-blue-500/25 flex items-center justify-center gap-2 transition-all transform active:scale-[0.99] disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Đang xác thực thông tin...</span>
                </>
              ) : (
                <>
                  <span>Đăng nhập hệ thống</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Role Routing Rules Explanatory Box */}
          <div className="mt-5 pt-4 border-t border-slate-100 text-[11px] text-slate-500 space-y-2 bg-slate-50/70 p-3 rounded-xl border">
            <span className="font-bold text-slate-700 block text-[10px] uppercase tracking-wider">
              TRẢI NGHIỆM TRỰC TIẾP THEO VAI TRÒ (RBAC):
            </span>
            <div className="grid grid-cols-3 gap-1.5 pt-1">
              <Link
                href="/portal"
                className="p-2 rounded-lg bg-purple-50 border border-purple-200 text-purple-800 text-center font-bold text-[10px] hover:bg-purple-100 transition-colors flex flex-col items-center justify-center"
              >
                <span>Portal KAS / EOE</span>
                <span className="text-[9px] font-normal text-purple-600">(Hình 1, 2, 3)</span>
              </Link>
              <Link
                href="/admin/dashboard"
                className="p-2 rounded-lg bg-blue-50 border border-blue-200 text-blue-800 text-center font-bold text-[10px] hover:bg-blue-100 transition-colors flex flex-col items-center justify-center"
              >
                <span>Admin Ops</span>
                <span className="text-[9px] font-normal text-blue-600">(Master/KPI)</span>
              </Link>
              <Link
                href="/heiview/dashboard"
                className="p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-center font-bold text-[10px] hover:bg-emerald-100 transition-colors flex flex-col items-center justify-center"
              >
                <span>HeiView Report</span>
                <span className="text-[9px] font-normal text-emerald-600">(Khách hàng)</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="w-full max-w-6xl mx-auto py-3 text-center text-xs text-slate-500 flex flex-wrap items-center justify-center gap-4">
        <span>© 2026 Smollan Vietnam Co., Ltd. Hệ Thống Vận Hành Merchandising Heineken MOFT.</span>
        <Link href="/privacy-faq" className="text-emerald-700 hover:underline font-semibold">
          Chính sách bảo mật &amp; FAQ
        </Link>
      </div>
    </div>
  );
}
