"use client";

import React, { useState, useEffect, useCallback } from "react";
import { feedbackApi } from "@/lib/api";
import { useToast } from "@/components/ui/Toast";
import {
  MessageSquare,
  Send,
  RefreshCw,
  UserCheck,
  Building2,
  ShieldCheck,
  Trash2,
  Clock,
} from "lucide-react";

export interface StoreFeedbackItem {
  id: number;
  outlet_id: string;
  audit_id?: string | null;
  sender_role: "KAS" | "CLIENT" | "ADMIN";
  sender_name: string;
  sender_username?: string | null;
  content: string;
  created_at: string;
}

interface StoreFeedbackPanelProps {
  outletId: string;
  auditId?: string;
  viewerRole: "CLIENT" | "ADMIN";
  theme?: "dark" | "light";
  storeName?: string;
}

export function StoreFeedbackPanel({
  outletId,
  auditId,
  viewerRole,
  theme = "light",
  storeName,
}: StoreFeedbackPanelProps) {
  const { success, error } = useToast();
  const [items, setItems] = useState<StoreFeedbackItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [content, setContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isDark = theme === "dark";

  const loadFeedbacks = useCallback(async () => {
    if (!outletId) return;
    setIsLoading(true);
    try {
      const res = await feedbackApi.list({ outlet_id: String(outletId) });
      if (res.success) {
        const list = Array.isArray(res.data)
          ? res.data
          : Array.isArray(res.data?.items)
          ? res.data.items
          : [];
        setItems(list);
      }
    } catch {
      // silent fallback
    } finally {
      setIsLoading(false);
    }
  }, [outletId]);

  useEffect(() => {
    loadFeedbacks();
  }, [loadFeedbacks]);

  useEffect(() => {
    const handler = () => loadFeedbacks();
    window.addEventListener("moft_feedback_updated", handler);
    return () => window.removeEventListener("moft_feedback_updated", handler);
  }, [loadFeedbacks]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed) {
      error("Thiếu nội dung", "Vui lòng nhập nội dung phản hồi trước khi gửi.");
      return;
    }

    let senderName =
      viewerRole === "CLIENT" ? "Khách hàng HVN (HeiView)" : "Quản trị viên (Admin)";
    let senderUsername = viewerRole === "CLIENT" ? "client_heiview" : "admin";
    try {
      const raw = localStorage.getItem("smollan_user");
      if (raw) {
        const u = JSON.parse(raw);
        if (u?.full_name || u?.name) senderName = u.full_name || u.name;
        if (u?.username) senderUsername = u.username;
      }
    } catch {
      // ignore
    }

    setIsSubmitting(true);
    try {
      const res = await feedbackApi.create({
        outlet_id: String(outletId),
        audit_id: auditId ? String(auditId) : undefined,
        sender_role: viewerRole,
        sender_name: senderName,
        sender_username: senderUsername,
        content: trimmed,
      });
      if (res.success) {
        setContent("");
        success(
          "Đã gửi phản hồi!",
          viewerRole === "CLIENT"
            ? "Phản hồi của khách hàng đã được lưu và đồng bộ qua Admin Portal."
            : "Phản hồi của Admin đã được lưu thành công."
        );
        await loadFeedbacks();
        window.dispatchEvent(new Event("moft_feedback_updated"));
      } else {
        error("Không thể gửi phản hồi", res.message || "Vui lòng thử lại.");
      }
    } catch (err: any) {
      error("Lỗi kết nối", err?.message || "Không thể gửi phản hồi lên máy chủ.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Bạn có chắc chắn muốn xóa phản hồi này không?")) return;
    try {
      const res = await feedbackApi.remove(id);
      if (res.success) {
        success("Đã xóa phản hồi", "Bản ghi phản hồi đã được xóa.");
        await loadFeedbacks();
        window.dispatchEvent(new Event("moft_feedback_updated"));
      }
    } catch (err: any) {
      error("Lỗi xóa phản hồi", err?.message || "Không thể xóa.");
    }
  };

  const kasFeedbacks = items.filter((f) => f.sender_role === "KAS");
  const clientAndAdminFeedbacks = items.filter(
    (f) => f.sender_role === "CLIENT" || f.sender_role === "ADMIN"
  );

  const formatTime = (iso?: string) => {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div
      className={
        isDark
          ? "mx-6 mt-4 rounded-xl border border-[#1e3a6c] bg-[#030e24] text-white overflow-hidden shadow-lg"
          : "bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden"
      }
    >
      {/* Header */}
      <div
        className={
          isDark
            ? "bg-[#00205b] px-5 py-3 flex items-center justify-between border-b border-[#1e3a6c]"
            : "bg-[#05132d] text-white px-5 py-2.5 flex items-center justify-between"
        }
      >
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-emerald-400" />
          <span className="font-bold text-xs uppercase tracking-wider">
            PHẢN HỒI CỬA HÀNG 2 CHIỀU (KAS &amp; KHÁCH HÀNG)
            {storeName ? ` — ${storeName}` : ""}
          </span>
          <span
            className={
              isDark
                ? "px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold"
                : "px-2 py-0.5 rounded-full bg-white/15 text-emerald-300 text-[10px] font-bold"
            }
          >
            {items.length} ghi nhận
          </span>
        </div>
        <button
          type="button"
          onClick={loadFeedbacks}
          disabled={isLoading}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold bg-white/10 hover:bg-white/20 text-slate-100 transition-colors cursor-pointer"
          title="Tải lại phản hồi mới nhất"
        >
          <RefreshCw className={`w-3 h-3 ${isLoading ? "animate-spin" : ""}`} />
          <span>Làm mới</span>
        </button>
      </div>

      {/* 2-Column Split: Part 1 (KAS) & Part 2 (Client + Admin) */}
      <div className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* ================= PHẦN 1: PHẢN HỒI CỦA KAS ================= */}
        <div
          className={
            isDark
              ? "rounded-lg border border-emerald-700/50 bg-[#051838] p-4 flex flex-col"
              : "rounded-lg border border-emerald-200 bg-emerald-50/40 p-4 flex flex-col"
          }
        >
          <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-emerald-500/20">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[11px] font-black">
                1
              </span>
              <div>
                <h4
                  className={`text-xs font-bold uppercase ${
                    isDark ? "text-emerald-300" : "text-emerald-900"
                  }`}
                >
                  Phản hồi của KAS hiện trường
                </h4>
                <p
                  className={`text-[11px] ${
                    isDark ? "text-slate-400" : "text-slate-500"
                  }`}
                >
                  Các vấn đề phát sinh thực tế ngoài form app do KAS ghi nhận khi đi khảo sát
                </p>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600/20 text-emerald-500">
              {kasFeedbacks.length} mục
            </span>
          </div>

          <div className="space-y-2.5 flex-1 max-h-72 overflow-y-auto pr-1">
            {kasFeedbacks.length === 0 ? (
              <div
                className={`p-4 rounded-lg border border-dashed text-center text-xs ${
                  isDark
                    ? "border-slate-700 text-slate-400 bg-[#030e24]/50"
                    : "border-emerald-200 text-slate-500 bg-white/70"
                }`}
              >
                Chưa có ghi nhận phản hồi nào từ nhân viên KAS cho cửa hàng này.
              </div>
            ) : (
              kasFeedbacks.map((fb) => (
                <div
                  key={fb.id}
                  className={
                    isDark
                      ? "p-3 rounded-lg bg-[#08224f] border border-emerald-500/30 space-y-1.5"
                      : "p-3 rounded-lg bg-white border border-emerald-200 shadow-xs space-y-1.5"
                  }
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span
                        className={`text-xs font-bold ${
                          isDark ? "text-emerald-300" : "text-emerald-800"
                        }`}
                      >
                        {fb.sender_name || "Nhân viên KAS"}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-bold uppercase">
                        KAS
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] ${
                          isDark ? "text-slate-400" : "text-slate-400"
                        }`}
                      >
                        <Clock className="w-3 h-3" />
                        {formatTime(fb.created_at)}
                      </span>
                      {viewerRole === "ADMIN" && (
                        <button
                          type="button"
                          onClick={() => handleDelete(fb.id)}
                          title="Xóa phản hồi này"
                          className="text-rose-400 hover:text-rose-600 p-0.5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p
                    className={`text-xs leading-relaxed whitespace-pre-wrap ${
                      isDark ? "text-slate-100" : "text-slate-700"
                    }`}
                  >
                    {fb.content}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* ================= PHẦN 2: PHẢN HỒI CỦA KHÁCH HÀNG & ADMIN ================= */}
        <div
          className={
            isDark
              ? "rounded-lg border border-amber-500/40 bg-[#051838] p-4 flex flex-col"
              : "rounded-lg border border-indigo-200 bg-indigo-50/30 p-4 flex flex-col"
          }
        >
          <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-indigo-500/20">
            <div className="flex items-center gap-2">
              <span
                className={`w-6 h-6 rounded-full text-white flex items-center justify-center text-[11px] font-black ${
                  isDark ? "bg-amber-500 text-slate-950" : "bg-indigo-600"
                }`}
              >
                2
              </span>
              <div>
                <h4
                  className={`text-xs font-bold uppercase ${
                    isDark ? "text-amber-300" : "text-indigo-900"
                  }`}
                >
                  Phản hồi của Khách hàng (HeiView) &amp; Trao đổi Admin
                </h4>
                <p
                  className={`text-[11px] ${
                    isDark ? "text-slate-400" : "text-slate-500"
                  }`}
                >
                  {viewerRole === "CLIENT"
                    ? "Khách hàng nhập ý kiến riêng tại đây — tự động đồng bộ sang Admin Portal"
                    : "Theo dõi ý kiến Khách hàng từ HeiView và phản hồi trực tiếp từ Admin"}
                </p>
              </div>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                isDark
                  ? "bg-amber-500/20 text-amber-300"
                  : "bg-indigo-600/15 text-indigo-700"
              }`}
            >
              {clientAndAdminFeedbacks.length} mục
            </span>
          </div>

          {/* List of Client & Admin comments */}
          <div className="space-y-2.5 flex-1 max-h-56 overflow-y-auto pr-1 mb-3">
            {clientAndAdminFeedbacks.length === 0 ? (
              <div
                className={`p-4 rounded-lg border border-dashed text-center text-xs ${
                  isDark
                    ? "border-slate-700 text-slate-400 bg-[#030e24]/50"
                    : "border-indigo-200 text-slate-500 bg-white/70"
                }`}
              >
                Chưa có phản hồi nào từ Khách hàng hoặc Admin cho cửa hàng này.
              </div>
            ) : (
              clientAndAdminFeedbacks.map((fb) => {
                const isClient = fb.sender_role === "CLIENT";
                return (
                  <div
                    key={fb.id}
                    className={
                      isDark
                        ? `p-3 rounded-lg border space-y-1.5 ${
                            isClient
                              ? "bg-amber-500/10 border-amber-500/40"
                              : "bg-indigo-500/15 border-indigo-400/40"
                          }`
                        : `p-3 rounded-lg bg-white border shadow-xs space-y-1.5 ${
                            isClient ? "border-amber-200" : "border-indigo-200"
                          }`
                    }
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {isClient ? (
                          <Building2 className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        ) : (
                          <ShieldCheck className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                        )}
                        <span
                          className={`text-xs font-bold ${
                            isDark
                              ? isClient
                                ? "text-amber-300"
                                : "text-indigo-300"
                              : isClient
                              ? "text-amber-800"
                              : "text-indigo-800"
                          }`}
                        >
                          {fb.sender_name || (isClient ? "Khách hàng" : "Admin")}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                            isClient
                              ? "bg-amber-500 text-slate-950"
                              : "bg-indigo-600 text-white"
                          }`}
                        >
                          {isClient ? "KHÁCH HÀNG" : "ADMIN"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
                          <Clock className="w-3 h-3" />
                          {formatTime(fb.created_at)}
                        </span>
                        {viewerRole === "ADMIN" && (
                          <button
                            type="button"
                            onClick={() => handleDelete(fb.id)}
                            title="Xóa phản hồi này"
                            className="text-rose-400 hover:text-rose-600 p-0.5 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p
                      className={`text-xs leading-relaxed whitespace-pre-wrap ${
                        isDark ? "text-slate-100" : "text-slate-700"
                      }`}
                    >
                      {fb.content}
                    </p>
                  </div>
                );
              })
            )}
          </div>

          {/* Input Form for Client (HeiView) or Admin */}
          <form onSubmit={handleSubmit} className="space-y-2 pt-2 border-t border-slate-500/20">
            <textarea
              rows={2}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={
                viewerRole === "CLIENT"
                  ? "Nhập ý kiến / phản hồi riêng của Khách hàng về cửa hàng này..."
                  : "Nhập phản hồi của Admin gửi tới Khách hàng & KAS..."
              }
              className={
                isDark
                  ? "w-full px-3 py-2 rounded-lg bg-[#030e24] border border-slate-700 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-400 resize-none"
                  : "w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 resize-none"
              }
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSubmitting || !content.trim()}
                className={
                  isDark
                    ? "inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs transition-colors cursor-pointer"
                    : "inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs transition-colors cursor-pointer"
                }
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  {isSubmitting
                    ? "Đang gửi..."
                    : viewerRole === "CLIENT"
                    ? "Gửi phản hồi khách hàng"
                    : "Gửi phản hồi Admin"}
                </span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
