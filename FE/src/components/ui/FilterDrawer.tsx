"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Filter, X, RotateCcw, Search } from "lucide-react";

interface FilterTriggerButtonProps {
  onClick: () => void;
  activeCount?: number;
  title?: string;
}

/**
 * Nút ô vuông chỉ có icon phễu đặt bên trái nút "TẠO MỚI" (khớp chuẩn hình ảnh Smollan)
 */
export function FilterTriggerButton({
  onClick,
  activeCount = 0,
  title = "Lọc & Tìm kiếm dữ liệu",
}: FilterTriggerButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      className={`relative inline-flex items-center justify-center w-8 h-8 rounded-lg border transition-all cursor-pointer shadow-xs shrink-0 ${
        activeCount > 0
          ? "border-[#3b2fc9] bg-indigo-50 text-[#3b2fc9] hover:bg-indigo-100"
          : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50 hover:border-slate-400"
      }`}
    >
      <Filter className="w-3.5 h-3.5" />
      {activeCount > 0 && (
        <span className="absolute -top-1.5 -right-1.5 inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full text-[9px] font-bold bg-[#3b2fc9] text-white shadow-xs">
          {activeCount}
        </span>
      )}
    </button>
  );
}

interface FilterDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onReset?: () => void;
  onApply?: () => void;
  title?: string;
  children: React.ReactNode;
}

/**
 * Ngăn kéo trượt bên phải "Lọc dữ liệu" render qua Portal cố định toàn màn hình
 */
export function FilterDrawer({
  isOpen,
  onClose,
  onReset,
  onApply,
  title = "Lọc dữ liệu",
  children,
}: FilterDrawerProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px] transition-opacity"
        onClick={onClose}
      />

      {/* Right Slide-over Panel */}
      <div className="relative z-10 w-full max-w-sm bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50/70">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-md text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 transition cursor-pointer"
              aria-label="Đóng bộ lọc"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-sm font-bold text-slate-800">{title}</h3>
          </div>
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-rose-600 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Đặt lại
            </button>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 text-xs">
          {children}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50/70 flex items-center gap-2">
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="flex-1 py-2 px-3 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-100 transition cursor-pointer"
            >
              Xóa bộ lọc
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onApply?.();
              onClose();
            }}
            className="flex-1 py-2 px-3 rounded-lg bg-[#3b2fc9] hover:bg-[#3227b0] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer shadow-xs"
          >
            <Search className="w-3.5 h-3.5" />
            Áp dụng
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
