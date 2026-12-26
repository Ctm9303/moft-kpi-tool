"use client";

import React, { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { authApi } from "@/lib/api";
import { useToast } from "@/components/ui/Toast";
import { Lock, Eye, EyeOff, ShieldCheck } from "lucide-react";

interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ChangePasswordModal({ isOpen, onClose }: ChangePasswordModalProps) {
  const { success, error } = useToast();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const reset = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setShowPwd(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      error("Mật khẩu quá ngắn", "Mật khẩu mới phải có ít nhất 6 ký tự.");
      return;
    }
    if (newPassword !== confirmPassword) {
      error("Mật khẩu không khớp", "Xác nhận mật khẩu mới chưa trùng khớp.");
      return;
    }
    setIsSaving(true);
    try {
      const res = await authApi.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
        new_password_confirmation: confirmPassword,
      });
      if (res.success) {
        success("Đổi mật khẩu thành công!", "Mật khẩu của bạn đã được mã hóa Bcrypt và cập nhật vào hệ thống.");
        reset();
        onClose();
      } else {
        error("Không thể đổi mật khẩu", res.message || "Vui lòng kiểm tra mật khẩu hiện tại.");
      }
    } catch (err: any) {
      error("Lỗi đổi mật khẩu", err?.message || "Mật khẩu hiện tại không đúng hoặc phiên đã hết hạn.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        reset();
        onClose();
      }}
      title="Đổi mật khẩu cá nhân (Bảo mật Bcrypt)"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>
            Mật khẩu mới sẽ được mã hóa một chiều bằng thuật toán <strong>Bcrypt</strong> và ghi nhận vào Nhật ký bảo mật.
          </span>
        </div>

        <div>
          <label className="block font-bold text-slate-700 mb-1">Mật khẩu hiện tại *</label>
          <div className="relative">
            <input
              type={showPwd ? "text" : "password"}
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Nhập mật khẩu hiện tại..."
              className="w-full pl-3 pr-9 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
            />
            <button
              type="button"
              onClick={() => setShowPwd((v) => !v)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div>
          <label className="block font-bold text-slate-700 mb-1">Mật khẩu mới (tối thiểu 6 ký tự) *</label>
          <input
            type={showPwd ? "text" : "password"}
            required
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Nhập mật khẩu mới..."
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div>
          <label className="block font-bold text-slate-700 mb-1">Xác nhận mật khẩu mới *</label>
          <input
            type={showPwd ? "text" : "password"}
            required
            minLength={6}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Nhập lại mật khẩu mới..."
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => {
              reset();
              onClose();
            }}
            className="px-4 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 font-semibold text-slate-700 cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>{isSaving ? "Đang cập nhật..." : "Lưu mật khẩu mới"}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
