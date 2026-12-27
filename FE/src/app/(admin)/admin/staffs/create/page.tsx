"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ChevronLeft,
  Upload,
  Calendar,
  CheckCircle2,
  XCircle,
  Save,
  ArrowLeft,
  User,
  Image as ImageIcon,
  Eye,
  EyeOff,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import { staffsApi } from "@/lib/api";

export default function CreateStaffPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("id");
  const { success, error, info } = useToast();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Validation helpers (đồng bộ 100% với StaffController.php)
  const PHONE_REGEX = /^(0|\+84)[0-9]{9,10}$/;
  const CMND_REGEX = /^([0-9]{9}|[0-9]{12}|[A-Za-z][0-9]{7,8})$/;
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const CODE_REGEX = /^[A-Za-z0-9._-]+$/;
  const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{6,}$/;

  const getPasswordStrength = (pw: string) => {
    if (!pw) return { level: 0, label: "", color: "bg-slate-200", text: "text-slate-400" };
    let score = 0;
    if (pw.length >= 6) score++;
    if (/[A-Za-z]/.test(pw) && /\d/.test(pw)) score++;
    if (pw.length >= 10 && /[^A-Za-z0-9]/.test(pw)) score++;
    if (score <= 1) return { level: 1, label: "Yếu (cần >= 6 ký tự gồm chữ & số)", color: "bg-rose-500", text: "text-rose-600" };
    if (score === 2) return { level: 2, label: "Đạt chuẩn (Bcrypt 12 vòng)", color: "bg-amber-500", text: "text-amber-600" };
    return { level: 3, label: "Mạnh (Bcrypt 12 vòng)", color: "bg-emerald-500", text: "text-emerald-600" };
  };

  const validateForm = () => {
    const errs: Record<string, string> = {};
    const code = formData.staff_code.trim();
    const name = formData.full_name.trim();
    const phone = formData.phone.trim();
    const cmnd = formData.cmnd.trim();
    const email = formData.email.trim();
    const username = (formData.username.trim() || code);
    const pw = formData.password;

    if (!code) errs.staff_code = "Vui lòng nhập Mã nhân viên.";
    else if (!CODE_REGEX.test(code)) errs.staff_code = "Mã nhân viên chỉ chứa chữ, số và ký tự . _ - (không khoảng trắng).";

    if (!name || name.length < 2) errs.full_name = "Vui lòng nhập Họ và tên (tối thiểu 2 ký tự).";

    if (phone && !PHONE_REGEX.test(phone)) {
      errs.phone = "Số điện thoại không hợp lệ (chỉ nhập 10–11 chữ số, bắt đầu bằng 0 hoặc +84; không nhập chữ cái).";
    }

    if (cmnd && !CMND_REGEX.test(cmnd)) {
      errs.cmnd = "CMND/CCCD/Passport không hợp lệ (CMND 9 số, CCCD 12 số hoặc Hộ chiếu hợp lệ).";
    }

    if (email && !EMAIL_REGEX.test(email)) {
      errs.email = "Địa chỉ email không đúng định dạng.";
    }

    if (!username || username.length < 3 || !CODE_REGEX.test(username)) {
      errs.username = "Tài khoản phải tối thiểu 3 ký tự, chỉ gồm chữ, số và . _ -";
    }

    if (!editId) {
      if (!pw) errs.password = "Vui lòng nhập mật khẩu (tối thiểu 6 ký tự gồm cả chữ và số).";
      else if (!PASSWORD_REGEX.test(pw)) errs.password = "Mật khẩu phải tối thiểu 6 ký tự, có ít nhất 1 chữ cái và 1 chữ số.";
    } else if (pw && !PASSWORD_REGEX.test(pw)) {
      errs.password = "Mật khẩu mới phải tối thiểu 6 ký tự, có ít nhất 1 chữ cái và 1 chữ số.";
    }

    if (formData.birth_date) {
      const todayStr = new Date().toISOString().slice(0, 10);
      if (formData.birth_date > todayStr) {
        errs.birth_date = "Ngày sinh không được lớn hơn ngày hiện tại.";
      }
    }
    if (formData.start_date && formData.end_date && formData.end_date < formData.start_date) {
      errs.end_date = "Ngày kết thúc không được nhỏ hơn ngày bắt đầu làm việc.";
    }

    setFieldErrors(errs);
    return errs;
  };

  // Form state - exactly matching Image ba4e9e3c and 7ddcefc4
  const [formData, setFormData] = useState({
    // THÔNG TIN NHÂN VIÊN
    staff_code: "",
    full_name: "",
    birth_date: "",
    is_working: true, // Radio: Có (true) / Không (false)
    role_code: "MM",
    cmnd: "",
    phone: "",
    address: "",
    start_date: "",
    end_date: "",

    // THÔNG TIN ĐĂNG NHẬP
    email: "",
    username: "",
    password: "",
    is_admin: false, // Radio: Có (true) / Không (false)
    account_status: true, // Radio: Có (true) / Không (false)

    // THÔNG TIN KHÁC
    position_title: "",
    teamlead: "",
  });

  // If editing existing staff, fetch data
  useEffect(() => {
    if (!editId) return;
    const fetchStaff = async () => {
      setIsLoading(true);
      try {
        const res = await staffsApi.getStaffs({ search: editId, per_page: 1 });
        if (res.success && res.data && res.data.length > 0) {
          const item = res.data[0];
          setFormData({
            staff_code: item.staff_code || "",
            full_name: item.full_name || "",
            birth_date: item.birth_date ? item.birth_date.split("T")[0] : "",
            is_working: item.is_working ?? true,
            role_code: item.role_code || "MM",
            cmnd: item.cmnd || "",
            phone: item.phone || "",
            address: item.address || "",
            start_date: item.start_date ? item.start_date.split("T")[0] : "",
            end_date: item.end_date ? item.end_date.split("T")[0] : "",
            email: item.email || "",
            username: item.username || "",
            password: "",
            is_admin: item.is_admin ?? false,
            account_status: item.account_status ?? true,
            position_title: item.position_title || "",
            teamlead: item.teamlead || "",
          });
        }
      } catch (err: any) {
        error("Lỗi", "Không thể nạp thông tin nhân viên để chỉnh sửa.");
      } finally {
        setIsLoading(false);
      }
    };
    fetchStaff();
  }, [editId, error]);

  // Handle Avatar selection
  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      setAvatarPreview(event.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  // Submit Form
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateForm();
    const firstErr = Object.values(errs)[0];
    if (firstErr) {
      error("Dữ liệu chưa hợp lệ", firstErr);
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: Record<string, any> = {
        ...formData,
        staff_code: formData.staff_code.trim(),
        full_name: formData.full_name.trim(),
        phone: formData.phone.trim() || null,
        cmnd: formData.cmnd.trim() || null,
        email: formData.email.trim() || null,
        username: formData.username.trim() || formData.staff_code.trim(),
        position_title: formData.position_title.trim() || `(${formData.role_code}) ${formData.role_code}`,
      };
      if (editId && !formData.password) {
        delete payload.password;
      }

      const handleApiFailure = (res: any, fallback: string) => {
        if (res?.errors && typeof res.errors === "object") {
          const mapped: Record<string, string> = {};
          Object.entries(res.errors).forEach(([k, v]) => {
            mapped[k] = Array.isArray(v) ? String(v[0]) : String(v);
          });
          setFieldErrors(mapped);
          error("Dữ liệu bị từ chối bởi máy chủ", Object.values(mapped)[0] || res.message || fallback);
        } else {
          error("Lỗi", res?.message || res?.error || fallback);
        }
      };

      if (editId) {
        const res: any = await staffsApi.updateStaff(editId, payload);
        if (res.success) {
          success("Thành công", `Đã lưu cập nhật cho nhân viên ${formData.full_name}`);
          setTimeout(() => router.push("/admin/staffs"), 600);
        } else {
          handleApiFailure(res, "Không thể cập nhật.");
        }
      } else {
        const res: any = await staffsApi.createStaff(payload);
        if (res.success) {
          success("Thành công", `Đã tạo mới nhân viên ${formData.full_name} (${formData.staff_code})`);
          setTimeout(() => router.push("/admin/staffs"), 600);
        } else {
          handleApiFailure(res, "Không thể tạo nhân viên.");
        }
      }
    } catch (err: any) {
      error("Lỗi", err.message || "Đã xảy ra lỗi khi lưu.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in text-slate-800">
      {/* Back button matching Image ba4e9e3c */}
      <div>
        <Link
          href="/admin/staffs"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition shadow-sm"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          QUAY LẠI
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-8">
        {/* =========================================================================
            SECTION 1: THÔNG TIN NHÂN VIÊN
        ========================================================================= */}
        <div>
          <div className="inline-block border-b-2 border-[#1e1b4b] pb-1 mb-5">
            <h2 className="text-sm font-bold uppercase tracking-wide text-[#1e1b4b]">
              THÔNG TIN NHÂN VIÊN
            </h2>
          </div>

          <div className="space-y-4 text-xs">
            {/* Ảnh đại diện */}
            <div>
              <label className="block text-slate-700 font-medium mb-1.5">Ảnh đại diện</label>
              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                onChange={handleAvatarChange}
                className="hidden"
              />
              <div
                onClick={() => fileInputRef.current?.click()}
                className="w-28 h-24 rounded border border-dashed border-slate-300 flex flex-col items-center justify-center cursor-pointer hover:bg-slate-50 hover:border-slate-400 transition bg-slate-50/40 overflow-hidden"
              >
                {avatarPreview ? (
                  <img src={avatarPreview} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <Upload className="w-6 h-6 text-slate-400" />
                )}
              </div>
            </div>

            {/* Mã nhân viên */}
            <div>
              <label className="block text-slate-700 font-medium mb-1">Mã nhân viên</label>
              <input
                type="text"
                required
                value={formData.staff_code}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    staff_code: e.target.value,
                    username: formData.username || e.target.value,
                  })
                }
                className="w-full px-3 py-2 text-xs rounded border border-slate-300 focus:outline-none focus:border-indigo-500 bg-white"
              />
            </div>

            {/* Họ và tên */}
            <div>
              <label className="block text-slate-700 font-medium mb-1">Họ và tên</label>
              <input
                type="text"
                required
                value={formData.full_name}
                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded border border-slate-300 focus:outline-none focus:border-indigo-500 bg-white"
              />
            </div>

            {/* Ngày sinh */}
            <div>
              <label className="block text-slate-700 font-medium mb-1">Ngày sinh</label>
              <div className="relative">
                <input
                  type="date"
                  placeholder="Chọn thời điểm"
                  value={formData.birth_date}
                  onChange={(e) => setFormData({ ...formData, birth_date: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded border border-slate-300 focus:outline-none focus:border-indigo-500 bg-white"
                />
              </div>
            </div>

            {/* Tình trạng làm việc (Radio) */}
            <div>
              <label className="block text-slate-700 font-medium mb-1.5">Tình trạng làm việc</label>
              <div className="flex items-center gap-6">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="is_working"
                    checked={formData.is_working === true}
                    onChange={() => setFormData({ ...formData, is_working: true })}
                    className="w-4 h-4 text-indigo-600 focus:ring-0"
                  />
                  <span>Có</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="is_working"
                    checked={formData.is_working === false}
                    onChange={() => setFormData({ ...formData, is_working: false })}
                    className="w-4 h-4 text-indigo-600 focus:ring-0"
                  />
                  <span>Không</span>
                </label>
              </div>
            </div>

            {/* Vị trí làm việc (Dropdown select) */}
            <div>
              <label className="block text-slate-700 font-medium mb-1">Vị trí làm việc</label>
              <select
                value={formData.role_code}
                onChange={(e) => {
                  const r = e.target.value;
                  let pos = `(${r}) ${r}`;
                  if (r === "MM") pos = "(MM) Male-Mer";
                  if (r === "KAS") pos = "KAS";
                  if (r === "QC") pos = "(QC) QC Smollan";
                  if (r === "PC") pos = "(PC) PC Team";
                  if (r === "CLIENT") pos = "(client_view) SS/ASM/RCM";
                  setFormData({
                    ...formData,
                    role_code: r,
                    position_title: formData.position_title || pos,
                  });
                }}
                className="w-full px-3 py-2 text-xs rounded border border-slate-300 focus:outline-none focus:border-indigo-500 bg-white"
              >
                <option value="">-- Lựa chọn --</option>
                <option value="MM">(MM) Male-Mer</option>
                <option value="KAS">KAS (Giám sát chuỗi)</option>
                <option value="QC">(QC) QC Smollan</option>
                <option value="CLIENT">(client_view) SS/ASM/RCM / DSM</option>
                <option value="PC">(PC) PC Team</option>
                <option value="subadmin">subadmin</option>
                <option value="SP">SP (Sales Promoter)</option>
              </select>
            </div>

            {/* CMND/Passport */}
            <div>
              <label className="block text-slate-700 font-medium mb-1">
                CMND/CCCD/Passport{" "}
                <span className="text-[10px] text-emerald-600 font-semibold">(Tự động mã hóa AES-256 trong CSDL)</span>
              </label>
              <input
                type="text"
                placeholder="VD: 079201012345 (9 hoặc 12 chữ số)"
                value={formData.cmnd}
                onChange={(e) => {
                  const val = e.target.value;
                  setFormData({ ...formData, cmnd: val });
                  if (val.trim() && !CMND_REGEX.test(val.trim())) {
                    setFieldErrors((prev) => ({ ...prev, cmnd: "CMND/CCCD phải gồm 9 hoặc 12 chữ số (hoặc Hộ chiếu hợp lệ)." }));
                  } else {
                    setFieldErrors((prev) => { const n = { ...prev }; delete n.cmnd; return n; });
                  }
                }}
                className={`w-full px-3 py-2 text-xs rounded border focus:outline-none bg-white ${
                  fieldErrors.cmnd ? "border-rose-500 focus:border-rose-500" : "border-slate-300 focus:border-indigo-500"
                }`}
              />
              {fieldErrors.cmnd && (
                <p className="mt-1 text-[11px] text-rose-600 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {fieldErrors.cmnd}
                </p>
              )}
            </div>

            {/* Số điện thoại */}
            <div>
              <label className="block text-slate-700 font-medium mb-1">Số điện thoại</label>
              <input
                type="tel"
                inputMode="tel"
                placeholder="VD: 0901234567 hoặc +84901234567"
                value={formData.phone}
                onChange={(e) => {
                  const val = e.target.value;
                  setFormData({ ...formData, phone: val });
                  if (val.trim() && !PHONE_REGEX.test(val.trim())) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      phone: "Số điện thoại không hợp lệ (chỉ nhập 10–11 chữ số, bắt đầu bằng 0 hoặc +84; không nhập chữ cái).",
                    }));
                  } else {
                    setFieldErrors((prev) => { const n = { ...prev }; delete n.phone; return n; });
                  }
                }}
                className={`w-full px-3 py-2 text-xs rounded border focus:outline-none bg-white ${
                  fieldErrors.phone ? "border-rose-500 focus:border-rose-500" : "border-slate-300 focus:border-indigo-500"
                }`}
              />
              {fieldErrors.phone && (
                <p className="mt-1 text-[11px] text-rose-600 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {fieldErrors.phone}
                </p>
              )}
            </div>

            {/* Địa chỉ */}
            <div>
              <label className="block text-slate-700 font-medium mb-1">Địa chỉ</label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded border border-slate-300 focus:outline-none focus:border-indigo-500 bg-white"
              />
            </div>

            {/* Ngày bắt đầu làm việc */}
            <div>
              <label className="block text-slate-700 font-medium mb-1">Ngày bắt đầu làm việc</label>
              <input
                type="date"
                placeholder="Chọn thời điểm"
                value={formData.start_date}
                onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded border border-slate-300 focus:outline-none focus:border-indigo-500 bg-white"
              />
            </div>

            {/* Ngày nghỉ việc */}
            <div>
              <label className="block text-slate-700 font-medium mb-1">Ngày nghỉ việc</label>
              <input
                type="date"
                placeholder="Chọn thời điểm"
                value={formData.end_date}
                onChange={(e) => {
                  const d = e.target.value;
                  setFormData({ ...formData, end_date: d, is_working: !d });
                }}
                className="w-full px-3 py-2 text-xs rounded border border-slate-300 focus:outline-none focus:border-indigo-500 bg-white"
              />
            </div>
          </div>
        </div>

        {/* =========================================================================
            SECTION 2: THÔNG TIN ĐĂNG NHẬP
        ========================================================================= */}
        <div>
          <div className="inline-block border-b-2 border-[#1e1b4b] pb-1 mb-5">
            <h2 className="text-sm font-bold uppercase tracking-wide text-[#1e1b4b]">
              THÔNG TIN ĐĂNG NHẬP
            </h2>
          </div>

          <div className="space-y-4 text-xs">
            {/* Email */}
            <div>
              <label className="block text-slate-700 font-medium mb-1">Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded border border-slate-300 focus:outline-none focus:border-indigo-500 bg-white"
              />
            </div>

            {/* Tài khoản */}
            <div>
              <label className="block text-slate-700 font-medium mb-1">Tài khoản</label>
              <input
                type="text"
                value={formData.username}
                placeholder="Mặc định trùng với Mã nhân viên"
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded border border-slate-300 focus:outline-none focus:border-indigo-500 bg-white"
              />
            </div>

            {/* Mật khẩu */}
            <div>
              <label className="block text-slate-700 font-medium mb-1">
                Mật khẩu {!editId && <span className="text-rose-500">*</span>}{" "}
                <span className="text-[10px] text-emerald-600 font-semibold">(Băm Bcrypt 1 chiều, ẩn khỏi API)</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required={!editId}
                  placeholder={editId ? "Để trống nếu giữ nguyên mật khẩu cũ" : "Tối thiểu 6 ký tự, gồm cả chữ cái và chữ số"}
                  value={formData.password}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFormData({ ...formData, password: val });
                    if (val && !PASSWORD_REGEX.test(val)) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        password: "Mật khẩu phải tối thiểu 6 ký tự, gồm ít nhất 1 chữ cái và 1 chữ số.",
                      }));
                    } else {
                      setFieldErrors((prev) => { const n = { ...prev }; delete n.password; return n; });
                    }
                  }}
                  className={`w-full pl-3 pr-9 py-2 text-xs rounded border focus:outline-none bg-white ${
                    fieldErrors.password ? "border-rose-500 focus:border-rose-500" : "border-slate-300 focus:border-indigo-500"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {formData.password && (() => {
                const st = getPasswordStrength(formData.password);
                return (
                  <div className="mt-1.5 space-y-1">
                    <div className="flex gap-1 h-1">
                      {[1, 2, 3].map((i) => (
                        <div key={i} className={`flex-1 rounded-full ${st.level >= i ? st.color : "bg-slate-200"}`} />
                      ))}
                    </div>
                    <p className={`text-[10px] font-semibold flex items-center gap-1 ${st.text}`}>
                      <ShieldCheck className="w-3 h-3" /> {st.label}
                    </p>
                  </div>
                );
              })()}
              {fieldErrors.password && (
                <p className="mt-1 text-[11px] text-rose-600 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {fieldErrors.password}
                </p>
              )}
            </div>

            {/* Quyền quản trị viên (Radio) */}
            <div>
              <label className="block text-slate-700 font-medium mb-1.5">Quyền quản trị viên</label>
              <div className="flex items-center gap-6">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="is_admin"
                    checked={formData.is_admin === true}
                    onChange={() => setFormData({ ...formData, is_admin: true })}
                    className="w-4 h-4 text-indigo-600 focus:ring-0"
                  />
                  <span>Có</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="is_admin"
                    checked={formData.is_admin === false}
                    onChange={() => setFormData({ ...formData, is_admin: false })}
                    className="w-4 h-4 text-indigo-600 focus:ring-0"
                  />
                  <span>Không</span>
                </label>
              </div>
            </div>

            {/* Tình trạng tài khoản (Radio) */}
            <div>
              <label className="block text-slate-700 font-medium mb-1.5">Tình trạng tài khoản</label>
              <div className="flex items-center gap-6">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="account_status"
                    checked={formData.account_status === true}
                    onChange={() => setFormData({ ...formData, account_status: true })}
                    className="w-4 h-4 text-indigo-600 focus:ring-0"
                  />
                  <span>Có</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="account_status"
                    checked={formData.account_status === false}
                    onChange={() => setFormData({ ...formData, account_status: false })}
                    className="w-4 h-4 text-indigo-600 focus:ring-0"
                  />
                  <span>Không</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* =========================================================================
            SECTION 3: THÔNG TIN KHÁC
        ========================================================================= */}
        <div>
          <div className="inline-block border-b-2 border-[#1e1b4b] pb-1 mb-5">
            <h2 className="text-sm font-bold uppercase tracking-wide text-[#1e1b4b]">
              THÔNG TIN KHÁC
            </h2>
          </div>

          <div className="space-y-4 text-xs">
            {/* positionTitle */}
            <div>
              <label className="block text-slate-700 font-medium mb-1">positionTitle</label>
              <input
                type="text"
                placeholder="VD: (MM) Male-Mer, KAS, DSM, SR..."
                value={formData.position_title}
                onChange={(e) => setFormData({ ...formData, position_title: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded border border-slate-300 focus:outline-none focus:border-indigo-500 bg-white"
              />
            </div>

            {/* Teamlead */}
            <div>
              <label className="block text-slate-700 font-medium mb-1">Teamlead</label>
              <input
                type="text"
                placeholder="VD: TIẾN ĐỖ, TUẤN LÊ..."
                value={formData.teamlead}
                onChange={(e) => setFormData({ ...formData, teamlead: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded border border-slate-300 focus:outline-none focus:border-indigo-500 bg-white"
              />
            </div>
          </div>
        </div>

        {/* Bottom Save Button - Vibrant purple button matching Image 7ddcefc4 */}
        <div className="pt-4">
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-6 py-2.5 rounded bg-[#3b2fc9] hover:bg-[#3227b0] text-white text-xs font-bold uppercase tracking-wider transition shadow-sm disabled:opacity-60"
          >
            {isSubmitting ? "Đang lưu..." : "LƯU LẠI"}
          </button>
        </div>
      </form>
    </div>
  );
}
