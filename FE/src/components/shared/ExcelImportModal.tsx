"use client";

import React, { useState, useRef, useEffect } from "react";
import { Modal } from "@/components/ui/Modal";
import { ChevronLeft, ChevronRight, Check } from "lucide-react";

export interface ExcelColumnDef {
  name: string;
  description?: string;
  type: string;
  required?: boolean;
}

interface ExcelImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  sheetName?: string;
  columns: ExcelColumnDef[];
  templateUrl?: string;
  onExportTemplate?: () => void;
  exportButtonLabel?: string;
  uploadButtonLabel?: string;
  accept?: string;
  onUpload: (file: File) => Promise<void>;
  isUploading?: boolean;
}

export function ExcelImportModal({
  isOpen,
  onClose,
  title = "NHẬP DỮ LIỆU",
  sheetName = "sheet_1",
  columns,
  templateUrl,
  onExportTemplate,
  exportButtonLabel = "XUẤT DANH SÁCH",
  uploadButtonLabel = "TẢI LÊN",
  accept = ".xlsx,.xls,.csv",
  onUpload,
  isUploading = false,
}: ExcelImportModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [page, setPage] = useState(1);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(columns.length / pageSize));
  const pagedCols = columns.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    if (!isOpen) {
      setSelectedFile(null);
      setPage(1);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }, [isOpen]);

  const handleUploadClick = async () => {
    if (!selectedFile || isUploading) return;
    await onUpload(selectedFile);
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleExport = () => {
    if (onExportTemplate) {
      onExportTemplate();
    } else if (templateUrl) {
      window.open(templateUrl, "_blank");
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="2xl">
      <div className="space-y-4">
        {/* Sheet tab pill matching Smollan screenshot */}
        <div>
          <span className="inline-block px-3.5 py-1.5 text-xs font-medium border border-slate-200 rounded-md bg-white text-slate-700 shadow-2xs">
            {sheetName}
          </span>
        </div>

        {/* 4-column Schema Table matching Smollan screenshot */}
        <div className="overflow-x-auto border border-slate-100 rounded-md">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-slate-50/90 border-b border-slate-200 text-slate-700 font-semibold uppercase text-[11px]">
              <tr>
                <th className="px-3.5 py-3 w-[38%]">TÊN CỘT</th>
                <th className="px-3.5 py-3 w-[22%] border-l border-slate-200/70">MÔ TẢ</th>
                <th className="px-3.5 py-3 w-[24%] border-l border-slate-200/70">LOẠI DỮ LIỆU</th>
                <th className="px-3.5 py-3 w-[16%] text-center border-l border-slate-200/70">BẮT BUỘC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {pagedCols.map((col, idx) => (
                <tr key={`${page}-${idx}`} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-3.5 py-2.5 text-slate-800 font-normal">{col.name}</td>
                  <td className="px-3.5 py-2.5 text-slate-500">{col.description || ""}</td>
                  <td className="px-3.5 py-2.5 text-slate-700">{col.type}</td>
                  <td className="px-3.5 py-2.5 text-center">
                    {col.required ? (
                      <span className="inline-flex items-center justify-center w-4 h-4 rounded border border-slate-300 bg-slate-50 text-slate-500">
                        <Check className="w-3 h-3 stroke-[2.5]" />
                      </span>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination right-aligned matching Smollan screenshot (< 1 2 3 >) */}
        {totalPages > 1 && (
          <div className="flex items-center justify-end gap-1.5 text-xs pt-0.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="w-7 h-7 flex items-center justify-center rounded text-slate-500 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            {Array.from({ length: totalPages }).map((_, i) => {
              const p = i + 1;
              const active = page === p;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPage(p)}
                  className={`w-7 h-7 flex items-center justify-center rounded-md text-xs font-medium transition cursor-pointer ${
                    active
                      ? "border border-[#4a1fd1] text-[#4a1fd1] bg-white font-semibold"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {p}
                </button>
              );
            })}
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="w-7 h-7 flex items-center justify-center rounded text-slate-500 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* XUẤT DANH SÁCH outline button matching Smollan screenshot */}
        {(templateUrl || onExportTemplate) && (
          <div className="pt-1">
            <button
              type="button"
              onClick={handleExport}
              className="px-4 py-2 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold tracking-wide transition cursor-pointer shadow-2xs"
            >
              {exportButtonLabel}
            </button>
          </div>
        )}

        {/* Inline File Selector matching Smollan screenshot */}
        <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-800 pt-1">
          <span className="font-normal">Tệp nhập liệu* (xlsx):</span>
          <input
            ref={fileInputRef}
            type="file"
            accept={accept}
            onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-2.5 py-1 rounded border border-slate-400 bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-normal cursor-pointer"
          >
            Chọn tệp
          </button>
          <span className="text-slate-600 truncate max-w-xs">
            {selectedFile ? selectedFile.name : "Không có tệp nào được chọn"}
          </span>
        </div>

        {/* Bottom-right TẢI LÊN button matching Smollan screenshot */}
        <div className="flex justify-end pt-2">
          <button
            type="button"
            disabled={!selectedFile || isUploading}
            onClick={handleUploadClick}
            className={`px-5 py-2 rounded-md text-xs font-semibold tracking-wide transition ${
              selectedFile && !isUploading
                ? "bg-[#4a1fd1] hover:bg-[#3c17b3] text-white cursor-pointer shadow-xs"
                : "bg-slate-100 border border-slate-200 text-slate-400 cursor-not-allowed"
            }`}
          >
            {isUploading ? "ĐANG TẢI LÊN..." : uploadButtonLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
