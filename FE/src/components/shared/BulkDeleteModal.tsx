"use client";

import React, { useState, useEffect } from "react";
import { Modal } from "@/components/ui/Modal";
import { AlertTriangle, Trash2, Search } from "lucide-react";
import { useToast } from "@/components/ui/Toast";

export interface BulkDeletePayload {
  scope: "SELECTED" | "FILTERED" | "ALL";
  dry_run?: boolean;
  ids?: (string | number)[];
  search?: string;
  month?: string;
  province?: string;
  area_id?: string;
  account?: string;
  segment?: string;
  tier?: string;
  group_name?: string;
  brand?: string;
  role_code?: string;
  is_working?: string;
  tovisit_type?: string;
}

export interface BulkDeleteModalProps {
  isOpen: boolean;
  onClose: () => void;
  entityLabel: string;
  selectedIds?: (string | number)[];
  showProvince?: boolean;
  showArea?: boolean;
  showAccount?: boolean;
  showSegment?: boolean;
  showTier?: boolean;
  showGroup?: boolean;
  showBrand?: boolean;
  showRole?: boolean;
  showWorking?: boolean;
  showToVisitType?: boolean;
  searchPlaceholder?: string;
  onConfirmDelete: (payload: BulkDeletePayload) => Promise<any>;
  onSuccess?: () => void;
}

/**
 * Modal Xóa dữ liệu thiết kế gọn gàng chuẩn giống Modal "Xuất danh sách" của Smollan:
 * - Để trống / "-- Lựa chọn --" hết tất cả các ô -> XÓA TOÀN BỘ danh sách mục đó.
 * - Chọn 1 hoặc nhiều điều kiện (Tháng, Tỉnh, Khu vực, Loại CH, Tier, Nhóm, Mã...) -> Xóa đúng theo điều kiện lọc.
 * - Nhấn nút "XÓA" -> Kiểm tra số bản ghi thực tế -> Hỏi "Bạn có chắc chắn muốn xóa hay không?" -> Nhấn "XÓA" để thực thi ngay.
 */
export function BulkDeleteModal({
  isOpen,
  onClose,
  entityLabel,
  showProvince = false,
  showArea = false,
  showAccount = false,
  showSegment = false,
  showTier = false,
  showGroup = false,
  showBrand = false,
  showRole = false,
  showWorking = false,
  showToVisitType = false,
  searchPlaceholder = "Để trống để xóa tất cả, hoặc nhập mã / tên...",
  onConfirmDelete,
  onSuccess,
}: BulkDeleteModalProps) {
  const { success, error, info } = useToast();

  const [step, setStep] = useState<"FORM" | "CONFIRM">("FORM");
  const [search, setSearch] = useState("");
  const [month, setMonth] = useState("ALL");
  const [province, setProvince] = useState("");
  const [areaId, setAreaId] = useState("ALL");
  const [account, setAccount] = useState("ALL");
  const [segment, setSegment] = useState("ALL");
  const [tier, setTier] = useState("ALL");
  const [groupName, setGroupName] = useState("ALL");
  const [brand, setBrand] = useState("ALL");
  const [roleCode, setRoleCode] = useState("ALL");
  const [isWorking, setIsWorking] = useState("ALL");
  const [toVisitType, setToVisitType] = useState("ALL");

  const [isChecking, setIsChecking] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [matchedCount, setMatchedCount] = useState<number>(0);
  const [sampleItems, setSampleItems] = useState<{ id: string; label: string }[]>([]);

  useEffect(() => {
    if (isOpen) {
      setStep("FORM");
      setMatchedCount(0);
      setSampleItems([]);
    }
  }, [isOpen]);

  const resetAndClose = () => {
    setStep("FORM");
    setSearch("");
    setMonth("ALL");
    setProvince("");
    setAreaId("ALL");
    setAccount("ALL");
    setSegment("ALL");
    setTier("ALL");
    setGroupName("ALL");
    setBrand("ALL");
    setRoleCode("ALL");
    setIsWorking("ALL");
    setToVisitType("ALL");
    onClose();
  };

  const getActiveFilters = (): string[] => {
    const parts: string[] = [];
    if (search.trim()) parts.push(`Mã/Tên: "${search.trim()}"`);
    if (month !== "ALL") parts.push(`Tháng: ${month}`);
    if (showAccount && account !== "ALL") parts.push(`Nhóm/Chuỗi: ${account}`);
    if (showArea && areaId !== "ALL") parts.push(`Khu vực: ${areaId}`);
    if (showProvince && province.trim()) parts.push(`Tỉnh/TP: ${province.trim()}`);
    if (showSegment && segment !== "ALL") parts.push(`Loại CH: ${segment}`);
    if (showTier && tier !== "ALL") parts.push(`Phân hạng (Tier): ${tier}`);
    if (showGroup && groupName !== "ALL") parts.push(`Nhóm SP: ${groupName}`);
    if (showBrand && brand !== "ALL") parts.push(`Thương hiệu: ${brand}`);
    if (showRole && roleCode !== "ALL") parts.push(`Chức vụ: ${roleCode}`);
    if (showWorking && isWorking !== "ALL") parts.push(`Tình trạng: ${isWorking === "true" ? "Đang làm việc" : "Đã nghỉ"}`);
    if (showToVisitType && toVisitType !== "ALL") parts.push(`Loại ToVisit: ${toVisitType}`);
    return parts;
  };

  const buildPayload = (dryRun: boolean): BulkDeletePayload => {
    const hasFilter = getActiveFilters().length > 0;
    if (!hasFilter) {
      return { scope: "ALL", dry_run: dryRun };
    }
    const p: BulkDeletePayload = { scope: "FILTERED", dry_run: dryRun };
    if (search.trim()) p.search = search.trim();
    if (month !== "ALL") p.month = month;
    if (showProvince && province.trim()) p.province = province.trim();
    if (showArea && areaId !== "ALL") p.area_id = areaId;
    if (showAccount && account !== "ALL") p.account = account;
    if (showSegment && segment !== "ALL") p.segment = segment;
    if (showTier && tier !== "ALL") p.tier = tier;
    if (showGroup && groupName !== "ALL") p.group_name = groupName;
    if (showBrand && brand !== "ALL") p.brand = brand;
    if (showRole && roleCode !== "ALL") p.role_code = roleCode;
    if (showWorking && isWorking !== "ALL") p.is_working = isWorking;
    if (showToVisitType && toVisitType !== "ALL") p.tovisit_type = toVisitType;
    return p;
  };

  const handleClickDelete = async () => {
    setIsChecking(true);
    try {
      const res = await onConfirmDelete(buildPayload(true));
      if (res?.success) {
        setMatchedCount(res.data?.matched_count ?? 0);
        setSampleItems(Array.isArray(res.data?.sample_items) ? res.data.sample_items : []);
        setStep("CONFIRM");
      } else {
        // Nếu dry_run không trả về count thì vẫn cho sang bước xác nhận để người dùng xóa được ngay
        setMatchedCount(-1);
        setSampleItems([]);
        setStep("CONFIRM");
      }
    } catch (err: any) {
      error("Không thể kiểm tra dữ liệu", err?.message || "Vui lòng đăng nhập lại bằng tài khoản Admin rồi thử lại.");
    } finally {
      setIsChecking(false);
    }
  };

  const handleExecuteDelete = async () => {
    setIsDeleting(true);
    try {
      const res = await onConfirmDelete(buildPayload(false));
      if (res?.success) {
        const cnt = res?.data?.deleted_count ?? 0;
        if (cnt === 0) {
          info("Không có dữ liệu phù hợp", res.message || `Không tìm thấy dữ liệu ${entityLabel} khớp điều kiện.`);
        } else {
          success("Đã xóa thành công!", res.message || `Đã xóa ${cnt} bản ghi.`);
        }
        onSuccess?.();
        resetAndClose();
      } else {
        error("Xóa thất bại", res?.message || res?.error || "Không thể xóa dữ liệu.");
      }
    } catch (err: any) {
      error("Lỗi xóa dữ liệu", err?.message || "Đã xảy ra lỗi khi gọi API xóa.");
    } finally {
      setIsDeleting(false);
    }
  };

  const activeFilters = getActiveFilters();
  const isDeleteAll = activeFilters.length === 0;

  return (
    <Modal isOpen={isOpen} onClose={resetAndClose} title={`Xóa ${entityLabel}`} maxWidth="md">
      {step === "FORM" ? (
        <div className="space-y-3.5 text-xs">
          <p className="text-[11px] text-slate-500">
            Để trống tất cả để <strong>xóa toàn bộ danh sách</strong>, hoặc chọn điều kiện bên dưới để xóa đúng phạm vi cần thiết.
          </p>

          {/* Tìm mã / tên */}
          <div>
            <label className="block font-medium text-slate-700 mb-1">Tìm theo Mã hoặc Tên</label>
            <div className="relative">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full pl-3 pr-8 py-2 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:border-indigo-600"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          {/* Tháng */}
          <div>
            <label className="block font-medium text-slate-700 mb-1">Tháng</label>
            <select
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:border-indigo-600"
            >
              <option value="ALL">-- Lựa chọn --</option>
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
              <label className="block font-medium text-slate-700 mb-1">Nhóm cửa hàng</label>
              <select
                value={account}
                onChange={(e) => setAccount(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:border-indigo-600"
              >
                <option value="ALL">-- Lựa chọn --</option>
                <option value="BHX">Bách Hóa Xanh (BHX)</option>
                <option value="WIN">WinMart / WinMart+</option>
                <option value="COOP">Co.opFood / Co.opmart</option>
                <option value="GS25">GS25</option>
                <option value="HVN">HVN</option>
              </select>
            </div>
          )}

          {showArea && (
            <div>
              <label className="block font-medium text-slate-700 mb-1">Khu vực</label>
              <select
                value={areaId}
                onChange={(e) => setAreaId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:border-indigo-600"
              >
                <option value="ALL">-- Lựa chọn --</option>
                <option value="GHCM">GHCM (Hồ Chí Minh)</option>
                <option value="NORTH">North (Miền Bắc)</option>
                <option value="CENTRAL">Central (Miền Trung)</option>
                <option value="SOUTH">South (Miền Nam)</option>
                <option value="MF3">MF3</option>
                <option value="QN1">QN1</option>
              </select>
            </div>
          )}

          {showProvince && (
            <div>
              <label className="block font-medium text-slate-700 mb-1">Tỉnh/Thành phố</label>
              <input
                type="text"
                value={province}
                onChange={(e) => setProvince(e.target.value)}
                placeholder="-- Lựa chọn hoặc nhập tên tỉnh (VD: Hồ Chí Minh) --"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:border-indigo-600"
              />
            </div>
          )}

          {showSegment && (
            <div>
              <label className="block font-medium text-slate-700 mb-1">Loại cửa hàng (Segment)</label>
              <select
                value={segment}
                onChange={(e) => setSegment(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:border-indigo-600"
              >
                <option value="ALL">-- Lựa chọn --</option>
                <option value="Mini">Mini</option>
                <option value="Super">Super</option>
                <option value="Hyper">Hyper</option>
                <option value="CVS">CVS</option>
              </select>
            </div>
          )}

          {showTier && (
            <div>
              <label className="block font-medium text-slate-700 mb-1">Phân hạng (Tier)</label>
              <select
                value={tier}
                onChange={(e) => setTier(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:border-indigo-600"
              >
                <option value="ALL">-- Lựa chọn --</option>
                <option value="Platinum">Platinum</option>
                <option value="Gold">Gold</option>
                <option value="Silver">Silver</option>
                <option value="Bronze">Bronze</option>
              </select>
            </div>
          )}

          {showGroup && (
            <div>
              <label className="block font-medium text-slate-700 mb-1">Nhóm sản phẩm</label>
              <select
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:border-indigo-600"
              >
                <option value="ALL">-- Lựa chọn --</option>
                <option value="Price Com">Price Com</option>
                <option value="NND">NND</option>
                <option value="CTKM">CTKM</option>
              </select>
            </div>
          )}

          {showBrand && (
            <div>
              <label className="block font-medium text-slate-700 mb-1">Thương hiệu</label>
              <select
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:border-indigo-600"
              >
                <option value="ALL">-- Lựa chọn --</option>
                <option value="Heineken">Heineken</option>
                <option value="Tiger">Tiger</option>
                <option value="Larue">Larue</option>
                <option value="Bia Việt">Bia Việt</option>
                <option value="Strongbow">Strongbow</option>
              </select>
            </div>
          )}

          {showRole && (
            <div>
              <label className="block font-medium text-slate-700 mb-1">Chức vụ</label>
              <select
                value={roleCode}
                onChange={(e) => setRoleCode(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:border-indigo-600"
              >
                <option value="ALL">-- Lựa chọn --</option>
                <option value="KAS">KAS</option>
                <option value="MER">MER</option>
                <option value="Hvnaudit">Hvnaudit</option>
                <option value="QCHVN">QCHVN</option>
              </select>
            </div>
          )}

          {showWorking && (
            <div>
              <label className="block font-medium text-slate-700 mb-1">Tình trạng làm việc</label>
              <select
                value={isWorking}
                onChange={(e) => setIsWorking(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:border-indigo-600"
              >
                <option value="ALL">-- Lựa chọn --</option>
                <option value="true">Đang làm việc</option>
                <option value="false">Đã nghỉ việc</option>
              </select>
            </div>
          )}

          {showToVisitType && (
            <div>
              <label className="block font-medium text-slate-700 mb-1">Loại ToVisit</label>
              <select
                value={toVisitType}
                onChange={(e) => setToVisitType(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:border-indigo-600"
              >
                <option value="ALL">-- Lựa chọn --</option>
                <option value="1">ToVisit 1 (Chính thức)</option>
                <option value="2">ToVisit 2 (Dự phòng)</option>
              </select>
            </div>
          )}

          {/* Bottom-right XÓA button matching Smollan "OK" button layout */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
            <span className="text-[11px] font-semibold text-rose-600">
              {isDeleteAll ? "Phạm vi: Xóa toàn bộ danh sách" : `Đang lọc theo ${activeFilters.length} tiêu chí`}
            </span>
            <button
              type="button"
              disabled={isChecking}
              onClick={handleClickDelete}
              className="px-5 py-2 rounded-md bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isChecking ? "ĐANG KIỂM TRA..." : "XÓA"}</span>
            </button>
          </div>
        </div>
      ) : (
        /* ================= BƯỚC XÁC NHẬN RÕ RÀNG ================= */
        <div className="space-y-4 text-xs">
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 space-y-2">
            <div className="flex items-center gap-2 font-extrabold text-sm">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
              <span>Bạn có chắc chắn muốn xóa hay không?</span>
            </div>
            <p>
              Phạm vi:{" "}
              <strong>
                {isDeleteAll ? `TOÀN BỘ ${entityLabel}` : activeFilters.join(" • ")}
              </strong>
            </p>
            {matchedCount >= 0 && (
              <p>
                Số bản ghi sẽ bị xóa vĩnh viễn:{" "}
                <strong className="text-rose-700 text-sm">{matchedCount} bản ghi</strong>
              </p>
            )}
          </div>

          {sampleItems.length > 0 && (
            <div className="rounded-lg border border-slate-200 overflow-hidden">
              <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600">
                Bản ghi mẫu sẽ bị xóa:
              </div>
              <ul className="divide-y divide-slate-100 max-h-36 overflow-y-auto bg-white">
                {sampleItems.map((it) => (
                  <li key={it.id} className="px-3 py-1.5 text-[11px] text-slate-700">
                    • {it.label}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={isDeleting}
              onClick={() => setStep("FORM")}
              className="px-4 py-2 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={isDeleting || matchedCount === 0}
              onClick={handleExecuteDelete}
              className="px-5 py-2 rounded-md bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isDeleting ? "ĐANG XÓA..." : "XÓA"}</span>
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
