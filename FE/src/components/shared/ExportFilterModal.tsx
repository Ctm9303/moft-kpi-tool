"use client";

import React, { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Download } from "lucide-react";
import { downloadFilteredExport } from "@/lib/api";
import { useToast } from "@/components/ui/Toast";

export interface ExportFilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  endpoint: string;
  fallbackFilename: string;
  showAccount?: boolean;
  showArea?: boolean;
  showProvince?: boolean;
  showSegment?: boolean;
  showGroup?: boolean;
  showRole?: boolean;
  showToVisitType?: boolean;
}

export function ExportFilterModal({
  isOpen,
  onClose,
  title = "Xuất danh sách",
  endpoint,
  fallbackFilename,
  showAccount = false,
  showArea = false,
  showProvince = false,
  showSegment = false,
  showGroup = false,
  showRole = false,
  showToVisitType = false,
}: ExportFilterModalProps) {
  const { success, info, error } = useToast();
  const [month, setMonth] = useState("ALL");
  const [account, setAccount] = useState("ALL");
  const [areaId, setAreaId] = useState("ALL");
  const [province, setProvince] = useState("ALL");
  const [segment, setSegment] = useState("ALL");
  const [groupName, setGroupName] = useState("ALL");
  const [roleCode, setRoleCode] = useState("ALL");
  const [tovisitType, setTovisitType] = useState("ALL");
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const res = await downloadFilteredExport(
        endpoint,
        {
          month: month !== "ALL" ? month : undefined,
          account: showAccount && account !== "ALL" ? account : undefined,
          area_id: showArea && areaId !== "ALL" ? areaId : undefined,
          province: showProvince && province !== "ALL" ? province : undefined,
          segment: showSegment && segment !== "ALL" ? segment : undefined,
          group_name: showGroup && groupName !== "ALL" ? groupName : undefined,
          role_code: showRole && roleCode !== "ALL" ? roleCode : undefined,
          tovisit_type: showToVisitType && tovisitType !== "ALL" ? tovisitType : undefined,
        },
        fallbackFilename
      );
      if (!res.ok) {
        error("Xuất file thất bại", res.error || "Không thể tải tệp xuất dữ liệu.");
      } else if (res.rowCount === 0) {
        info(
          "Không có dữ liệu phù hợp (0 bản ghi)",
          `Điều kiện lọc hiện tại chưa có dữ liệu — hệ thống đã xuất file mẫu rỗng (${res.filename}) gồm đầy đủ tiêu đề cột.`
        );
        onClose();
      } else {
        success(
          "Xuất danh sách thành công!",
          res.rowCount > 0
            ? `Đã xuất ${res.rowCount.toLocaleString()} dòng dữ liệu ra file ${res.filename}.`
            : `Đã tải xuống tệp ${res.filename}.`
        );
        onClose();
      }
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="md">
      <div className="space-y-4 text-xs">
        {/* Lọc theo Tháng */}
        <div>
          <label className="block text-slate-700 font-semibold mb-1.5">Tháng dữ liệu</label>
          <select
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#3b2fc9]"
          >
            <option value="ALL">-- Tất cả các tháng --</option>
            <option value="2026-07">Tháng 07/2026</option>
            <option value="2026-08">Tháng 08/2026</option>
            <option value="2026-09">Tháng 09/2026</option>
            <option value="2026-10">Tháng 10/2026</option>
            <option value="2026-11">Tháng 11/2026</option>
            <option value="2026-12">Tháng 12/2026</option>
          </select>
        </div>

        {showAccount && (
          <div>
            <label className="block text-slate-700 font-semibold mb-1.5">Nhóm cửa hàng (Chuỗi)</label>
            <select
              value={account}
              onChange={(e) => setAccount(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#3b2fc9]"
            >
              <option value="ALL">-- Lựa chọn --</option>
              <option value="WIN">WINMART / WIN+</option>
              <option value="BHX">Bách Hóa Xanh (BHX)</option>
              <option value="COOP">Co.opmart / Co.opXtra</option>
              <option value="GO">GO! / Big C</option>
              <option value="AEON">AEON</option>
              <option value="LOTTE">LOTTE Mart</option>
              <option value="MEGA">MM Mega Market</option>
            </select>
          </div>
        )}

        {showSegment && (
          <div>
            <label className="block text-slate-700 font-semibold mb-1.5">Loại cửa hàng</label>
            <select
              value={segment}
              onChange={(e) => setSegment(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#3b2fc9]"
            >
              <option value="ALL">-- Lựa chọn --</option>
              <option value="HYPER">HYPER / Siêu thị lớn</option>
              <option value="SUPER">SUPER / Siêu thị</option>
              <option value="H&S">H&amp;S</option>
              <option value="Mini">Mini / Mini Mart</option>
              <option value="CVS">CVS (Tiện lợi)</option>
            </select>
          </div>
        )}

        {showArea && (
          <div>
            <label className="block text-slate-700 font-semibold mb-1.5">Khu vực</label>
            <select
              value={areaId}
              onChange={(e) => setAreaId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#3b2fc9]"
            >
              <option value="ALL">-- Lựa chọn --</option>
              <option value="MF1">MF1 (Miền Nam)</option>
              <option value="MF2">MF2 (Miền Trung)</option>
              <option value="MF3">MF3 (Miền Bắc)</option>
              <option value="GREATER HCM">Greater HCM</option>
            </select>
          </div>
        )}

        {showProvince && (
          <div>
            <label className="block text-slate-700 font-semibold mb-1.5">Tỉnh/Thành phố</label>
            <select
              value={province}
              onChange={(e) => setProvince(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#3b2fc9]"
            >
              <option value="ALL">-- Lựa chọn --</option>
              <option value="Hồ Chí Minh">TP. Hồ Chí Minh</option>
              <option value="Hà Nội">TP. Hà Nội</option>
              <option value="Đà Nẵng">TP. Đà Nẵng</option>
              <option value="Cần Thơ">TP. Cần Thơ</option>
              <option value="Bình Dương">Bình Dương</option>
              <option value="Đồng Nai">Đồng Nai</option>
              <option value="Quảng Ninh">Quảng Ninh</option>
              <option value="Lâm Đồng">Lâm Đồng</option>
              <option value="Tây Ninh">Tây Ninh</option>
            </select>
          </div>
        )}

        {showGroup && (
          <div>
            <label className="block text-slate-700 font-semibold mb-1.5">Nhóm sản phẩm</label>
            <select
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#3b2fc9]"
            >
              <option value="ALL">-- Lựa chọn --</option>
              <option value="Price Com">Price Com</option>
              <option value="CTKM">CTKM</option>
              <option value="Heineken">Heineken</option>
              <option value="Tiger">Tiger</option>
              <option value="LARUE">LARUE</option>
            </select>
          </div>
        )}

        {showRole && (
          <div>
            <label className="block text-slate-700 font-semibold mb-1.5">Chức vụ nhân viên</label>
            <select
              value={roleCode}
              onChange={(e) => setRoleCode(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#3b2fc9]"
            >
              <option value="ALL">-- Lựa chọn --</option>
              <option value="MM">(MM) Male-Mer</option>
              <option value="KAS">KAS</option>
              <option value="QC">QC</option>
              <option value="CLIENT">CLIENT</option>
              <option value="SP">SP</option>
            </select>
          </div>
        )}

        {showToVisitType && (
          <div>
            <label className="block text-slate-700 font-semibold mb-1.5">Loại tuyến ToVisit</label>
            <select
              value={tovisitType}
              onChange={(e) => setTovisitType(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#3b2fc9]"
            >
              <option value="ALL">-- Tất cả (T1 &amp; T2) --</option>
              <option value="1">ToVisit 1 (Chính thức)</option>
              <option value="2">ToVisit 2 (Dự phòng)</option>
            </select>
          </div>
        )}

        {/* OK button right-aligned matching Image 2 */}
        <div className="pt-2 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={handleExport}
            className="px-5 py-2 rounded-lg bg-[#4a1fd1] hover:bg-[#3c17b3] text-white font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-60"
          >
            <span>{isExporting ? "Đang xuất..." : "OK"}</span>
            <Download className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </Modal>
  );
}
