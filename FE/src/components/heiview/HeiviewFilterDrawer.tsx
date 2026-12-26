"use client";

import React from "react";
import { X, Search, RotateCcw, Calendar } from "lucide-react";
import { useHeiviewFilter } from "@/context/HeiviewFilterContext";

const PROVINCE_OPTIONS = [
  "Tất cả",
  "Thành Phố Hồ Chí Minh",
  "Thành Phố Hà Nội",
  "Thành Phố Đà Nẵng",
  "Tỉnh Quảng Ninh",
  "Tỉnh Bình Dương",
  "Tỉnh Đồng Nai",
  "Tỉnh Hải Phòng",
  "Tỉnh Khánh Hòa",
  "Tỉnh Cần Thơ",
  "Tỉnh Long An",
  "Tỉnh Thừa Thiên Huế",
  "Tỉnh Lâm Đồng",
  "Tỉnh Bà Rịa - Vũng Tàu",
  "Tỉnh Kiên Giang",
  "Tỉnh Đắk Lắk",
];

const ZONE_OPTIONS = [
  "Tất cả",
  "GREATER HCM",
  "NORTH",
  "Central Mid",
  "Central Coast",
  "Central Highland",
  "MEKONG",
];

const ACCOUNT_OPTIONS = [
  "Tất cả",
  "COOPXTRA",
  "CO.OPMART",
  "WIN+",
  "BHX",
  "SATRAFOODS",
  "LOTTE",
  "BIG C",
  "AEON",
  "GS25",
  "CIRCLE K",
  "Others",
];

const CHANNEL_OPTIONS = [
  "Tất cả",
  "H&S",
  "Mini",
  "CVS",
  "Hyper",
  "Supermarket",
  "Provision",
];

const RESULT_OPTIONS = [
  { label: "Tất cả", value: "" },
  { label: "ĐẠT", value: "PASS" },
  { label: "RỚT", value: "FAIL" },
];

export function HeiviewFilterDrawer() {
  const {
    isFilterOpen,
    setIsFilterOpen,
    filterDraft,
    setFilterDraft,
    applyFilters,
    resetFilters,
  } = useHeiviewFilter();

  if (!isFilterOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-[1px] z-40 transition-opacity"
        onClick={() => setIsFilterOpen(false)}
      />

      {/* Slide-over Drawer (Width matching user screenshot) */}
      <div className="fixed top-0 right-0 bottom-0 w-80 sm:w-96 bg-white z-50 shadow-2xl flex flex-col animate-in slide-in-from-right duration-200 text-slate-800">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-gradient-to-r from-[#021226] to-[#042d1a] text-white">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setIsFilterOpen(false)}
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title="Đóng bộ lọc"
            >
              <X className="w-4 h-4" />
            </button>
            <div>
              <h3 className="font-bold text-sm tracking-tight">Bộ lọc dữ liệu HeiView</h3>
              <p className="text-[10px] text-emerald-300/90">Lọc theo địa bàn, chuỗi, kênh &amp; kết quả KPI</p>
            </div>
          </div>
        </div>

        {/* Form Body - Scrollable */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 text-xs">
          {/* 1. Tỉnh/Thành */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Tỉnh/Thành
            </label>
            <select
              value={filterDraft.province}
              onChange={(e) => setFilterDraft((prev) => ({ ...prev, province: e.target.value === "Tất cả" ? "" : e.target.value }))}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#00702a] focus:border-[#00702a]"
            >
              {PROVINCE_OPTIONS.map((p) => (
                <option key={p} value={p === "Tất cả" ? "" : p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          {/* 2. Khu vực (Zone) */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Khu vực (Zone)
            </label>
            <select
              value={filterDraft.zone}
              onChange={(e) => setFilterDraft((prev) => ({ ...prev, zone: e.target.value === "Tất cả" ? "" : e.target.value }))}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#00702a] focus:border-[#00702a]"
            >
              {ZONE_OPTIONS.map((z) => (
                <option key={z} value={z === "Tất cả" ? "" : z}>
                  {z}
                </option>
              ))}
            </select>
          </div>

          {/* 3. Loại hình cửa hàng */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Loại hình cửa hàng
            </label>
            <select
              value={filterDraft.account}
              onChange={(e) => setFilterDraft((prev) => ({ ...prev, account: e.target.value === "Tất cả" ? "" : e.target.value }))}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#00702a] focus:border-[#00702a]"
            >
              {ACCOUNT_OPTIONS.map((a) => (
                <option key={a} value={a === "Tất cả" ? "" : a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          {/* 4. Kênh */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Kênh
            </label>
            <select
              value={filterDraft.channel}
              onChange={(e) => setFilterDraft((prev) => ({ ...prev, channel: e.target.value === "Tất cả" ? "" : e.target.value }))}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#00702a] focus:border-[#00702a]"
            >
              {CHANNEL_OPTIONS.map((c) => (
                <option key={c} value={c === "Tất cả" ? "" : c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* 5. Kết quả (Đạt/Rớt) */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Kết quả (Đạt/Rớt)
            </label>
            <select
              value={filterDraft.result}
              onChange={(e) => setFilterDraft((prev) => ({ ...prev, result: e.target.value }))}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#00702a] focus:border-[#00702a]"
            >
              {RESULT_OPTIONS.map((r) => (
                <option key={r.label} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          {/* 6. Ngày thực hiện */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Ngày thực hiện
            </label>
            <div className="flex items-center gap-1.5 border border-slate-300 rounded px-2.5 py-1 bg-white">
              <input
                type="date"
                value={filterDraft.dateFrom}
                onChange={(e) => setFilterDraft((prev) => ({ ...prev, dateFrom: e.target.value }))}
                className="w-full text-xs text-slate-800 focus:outline-none"
              />
              <span className="text-slate-400 font-bold">—</span>
              <input
                type="date"
                value={filterDraft.dateTo}
                onChange={(e) => setFilterDraft((prev) => ({ ...prev, dateTo: e.target.value }))}
                className="w-full text-xs text-slate-800 focus:outline-none"
              />
              <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </div>
          </div>

          {/* 7. Số lượng Contact center KPI đã phản hồi */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Số lượng Contact center KPI đã phản hồi
            </label>
            <input
              type="text"
              value={filterDraft.contactKpi}
              onChange={(e) => setFilterDraft((prev) => ({ ...prev, contactKpi: e.target.value }))}
              placeholder=""
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#00702a] focus:border-[#00702a]"
            />
          </div>

          {/* 8. Số lượng KAS/KAE KPI đã phản hồi */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Số lượng KAS/KAE KPI đã phản hồi
            </label>
            <input
              type="text"
              value={filterDraft.kasKpi}
              onChange={(e) => setFilterDraft((prev) => ({ ...prev, kasKpi: e.target.value }))}
              placeholder=""
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#00702a] focus:border-[#00702a]"
            />
          </div>

          {/* 9. Sales */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Sales
            </label>
            <input
              type="text"
              value={filterDraft.sales}
              onChange={(e) => setFilterDraft((prev) => ({ ...prev, sales: e.target.value }))}
              placeholder="Search: sales name/code"
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[#00702a] focus:border-[#00702a]"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={resetFilters}
            className="flex items-center gap-1.5 px-4 py-2 border border-slate-300 rounded-xl bg-white text-slate-700 text-xs font-semibold hover:bg-slate-100 transition-colors shadow-xs cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
            <span>Đặt lại</span>
          </button>

          <button
            type="button"
            onClick={applyFilters}
            className="flex items-center gap-1.5 px-6 py-2 rounded-xl bg-gradient-to-r from-[#00702a] to-[#00993d] text-white text-xs font-bold hover:from-[#005a22] hover:to-[#007a30] transition-all shadow-sm cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Áp dụng lọc</span>
          </button>
        </div>
      </div>
    </>
  );
}
