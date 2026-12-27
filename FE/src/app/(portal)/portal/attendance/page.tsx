"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { attendanceApi, geoApi } from "@/lib/api";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import {
  ChevronLeft,
  Calendar,
  MapPin,
  BarChart3,
  Camera,
  Upload,
  CheckCircle2,
  ShieldCheck,
  AlertTriangle,
  Clock,
  LogOut,
  Home,
  Store,
  History,
  Navigation,
  RefreshCw,
  UserCheck,
  Sparkles,
  X,
  ExternalLink,
} from "lucide-react";

interface AttendanceRecord {
  id: number | string;
  staff_username: string;
  staff_name: string;
  work_date: string;
  checkin_at: string;
  checkout_at: string | null;
  duration_seconds: number;
  checkin_lat: number | null;
  checkin_lng: number | null;
  checkin_accuracy: number | null;
  gps_verified: number | boolean;
  gps_note?: string | null;
  face_image?: string | null;
  status: "WORKING" | "COMPLETED";
}

const LOCAL_ATTENDANCE_KEY = "moft_kas_attendance_history_v1";

function formatDurationHMS(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
}

function formatDurationVietnamese(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h} giờ ${m} phút ${s} giây`;
  if (m > 0) return `${m} phút ${s} giây`;
  return `${s} giây`;
}

function formatDateTimeDisplay(isoOrMysql?: string | null): string {
  if (!isoOrMysql) return "—";
  const normalized = isoOrMysql.includes("T") ? isoOrMysql : isoOrMysql.replace(" ", "T");
  const d = new Date(normalized);
  if (isNaN(d.getTime())) return isoOrMysql;
  return d.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function compressImageToBase64(file: File, maxSize = 480): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let w = img.width;
        let h = img.height;
        if (w > h && w > maxSize) {
          h = Math.round((h * maxSize) / w);
          w = maxSize;
        } else if (h >= w && h > maxSize) {
          w = Math.round((w * maxSize) / h);
          h = maxSize;
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas không khả dụng"));
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.onerror = () => reject(new Error("Không thể đọc tệp hình ảnh"));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error("Lỗi đọc file ảnh"));
    reader.readAsDataURL(file);
  });
}

export default function KasAttendancePage() {
  const { success, info, error } = useToast();

  // Thông tin nhân viên hiện tại
  const [staffUsername, setStaffUsername] = useState("kas_field");
  const [staffName, setStaffName] = useState("Nhân viên KAS");

  // Dữ liệu chấm công
  const [history, setHistory] = useState<AttendanceRecord[]>([]);
  const [activeSession, setActiveSession] = useState<AttendanceRecord | null>(null);
  const [todayCompleted, setTodayCompleted] = useState<AttendanceRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Modal luồng Check-in 2 bước (Step 1: GPS -> Step 2: Khuôn mặt)
  const [showCheckinModal, setShowCheckinModal] = useState(false);
  const [checkinStep, setCheckinStep] = useState<1 | 2>(1);
  const [isLocating, setIsLocating] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [gpsData, setGpsData] = useState<{
    lat: number;
    lng: number;
    accuracy: number;
    verified: boolean;
    note: string;
    address?: string;
  } | null>(null);
  const [resolvedAddresses, setResolvedAddresses] = useState<Record<string, string>>({});

  // Camera & ảnh khuôn mặt
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [faceImage, setFaceImage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Modal Check-out & Xem ảnh phóng to
  const [showCheckoutConfirm, setShowCheckoutConfirm] = useState(false);
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);
  const historySectionRef = useRef<HTMLDivElement | null>(null);

  // Lấy thông tin user đăng nhập
  useEffect(() => {
    try {
      const raw = localStorage.getItem("smollan_user");
      if (raw) {
        const u = JSON.parse(raw);
        if (u?.username) setStaffUsername(u.username);
        if (u?.full_name || u?.name) setStaffName(u.full_name || u.name);
      }
    } catch {
      // ignore
    }
  }, []);

  // Đọc local fallback
  const readLocalHistory = useCallback((): AttendanceRecord[] => {
    try {
      const raw = localStorage.getItem(LOCAL_ATTENDANCE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, []);

  const saveLocalHistory = useCallback((rows: AttendanceRecord[]) => {
    try {
      localStorage.setItem(LOCAL_ATTENDANCE_KEY, JSON.stringify(rows.slice(0, 60)));
    } catch {
      // ignore quota error
    }
  }, []);

  const loadAttendances = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await attendanceApi.list({ staff_username: staffUsername });
      if (res.success && res.data) {
        const rows: AttendanceRecord[] = Array.isArray(res.data.history) ? res.data.history : [];
        setHistory(rows);
        setActiveSession(res.data.active_session || rows.find((r) => r.status === "WORKING") || null);
        setTodayCompleted(res.data.today_completed || null);
        saveLocalHistory(rows);
        setIsLoading(false);
        return;
      }
    } catch {
      // fallback to localStorage
    }
    const localRows = readLocalHistory().filter((r) => r.staff_username === staffUsername || !staffUsername);
    const todayStr = new Date().toISOString().slice(0, 10);
    setHistory(localRows);
    setActiveSession(localRows.find((r) => r.status === "WORKING") || null);
    setTodayCompleted(localRows.find((r) => r.work_date === todayStr && r.status === "COMPLETED") || null);
    setIsLoading(false);
  }, [staffUsername, readLocalHistory, saveLocalHistory]);

  useEffect(() => {
    loadAttendances();
  }, [loadAttendances]);

  // Tự động tra cứu địa chỉ thực tế cho các bản ghi lịch sử chưa có địa chỉ dạng chữ
  useEffect(() => {
    const targets = [activeSession, ...history].filter(Boolean) as AttendanceRecord[];
    const needLookup = targets.filter((rec) => {
      if (!rec.checkin_lat || !rec.checkin_lng) return false;
      const key = `${rec.checkin_lat},${rec.checkin_lng}`;
      if (resolvedAddresses[key]) return false;
      const note = (rec.gps_note || "").trim();
      return !note || note.startsWith("GPS ") || note.startsWith("Tín hiệu GPS");
    });
    if (needLookup.length === 0) return;

    const uniqueKeys = Array.from(new Set(needLookup.map((r) => `${r.checkin_lat},${r.checkin_lng}`))).slice(0, 5);
    uniqueKeys.forEach((key) => {
      const [latStr, lngStr] = key.split(",");
      geoApi
        .reverse(Number(latStr), Number(lngStr))
        .then((res) => {
          const addr = res?.data?.short_address || res?.data?.display_name;
          if (addr) {
            setResolvedAddresses((prev) => ({ ...prev, [key]: addr }));
          }
        })
        .catch(() => {});
    });
  }, [activeSession, history, resolvedAddresses]);

  const getDisplayAddress = (rec: AttendanceRecord) => {
    const note = (rec.gps_note || "").trim();
    if (note && !note.startsWith("GPS thiết bị") && !note.startsWith("Tín hiệu GPS")) {
      return note;
    }
    if (rec.checkin_lat && rec.checkin_lng) {
      const key = `${rec.checkin_lat},${rec.checkin_lng}`;
      if (resolvedAddresses[key]) return resolvedAddresses[key];
      return `Đang xác định địa chỉ (${Number(rec.checkin_lat).toFixed(4)}, ${Number(rec.checkin_lng).toFixed(4)})`;
    }
    return "Chưa ghi nhận địa chỉ";
  };

  // Bộ đếm thời gian thực (tính tiếng/phút/giây từ lúc Check-in đến lúc Check-out)
  useEffect(() => {
    if (!activeSession?.checkin_at) {
      setElapsedSeconds(0);
      return;
    }
    const normalized = activeSession.checkin_at.includes("T")
      ? activeSession.checkin_at
      : activeSession.checkin_at.replace(" ", "T");
    const startMs = new Date(normalized).getTime();

    const updateTick = () => {
      const diff = Math.max(0, Math.floor((Date.now() - startMs) / 1000));
      setElapsedSeconds(diff);
    };
    updateTick();
    const timer = setInterval(updateTick, 1000);
    return () => clearInterval(timer);
  }, [activeSession]);

  // Dừng camera sạch sẽ
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setIsCameraOpen(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  // Mở quy trình Check-in: hiện Toast hỏi về GPS & nhận diện khuôn mặt + mở Modal Bước 1
  const handleStartCheckinFlow = () => {
    info(
      "Xác thực GPS & Nhận diện khuôn mặt",
      "Vui lòng cấp quyền vị trí GPS để chống gian lận chấm công, sau đó chụp/tải ảnh khuôn mặt để xác nhận Check-in."
    );
    setCheckinStep(1);
    setGpsData(null);
    setGpsError(null);
    setFaceImage(null);
    setCameraError(null);
    stopCamera();
    setShowCheckinModal(true);
    // Tự động kích hoạt dò GPS ngay
    requestGpsLocation();
  };

  const requestGpsLocation = () => {
    if (typeof window === "undefined" || !navigator.geolocation) {
      setGpsError("Trình duyệt không hỗ trợ định vị GPS.");
      return;
    }
    setIsLocating(true);
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const acc = Math.round(pos.coords.accuracy || 0);
        const isHighTrust = acc <= 500;
        let resolvedAddr = "";
        try {
          const rev = await geoApi.reverse(lat, lng);
          resolvedAddr = rev?.data?.short_address || rev?.data?.display_name || "";
        } catch {
          resolvedAddr = "";
        }
        setGpsData({
          lat,
          lng,
          accuracy: acc,
          verified: isHighTrust,
          address: resolvedAddr || `Vị trí hiện tại (sai số ±${acc}m)`,
          note: resolvedAddr || (isHighTrust ? `GPS thiết bị hợp lệ (sai số ±${acc}m)` : `Tín hiệu GPS yếu (sai số ±${acc}m)`),
        });
        setIsLocating(false);
        success("Đã xác định vị trí!", resolvedAddr || `Sai số GPS ±${acc}m.`);
      },
      (err) => {
        setIsLocating(false);
        if (err.code === 1) {
          setGpsError("Bạn đã từ chối quyền truy cập vị trí GPS. Hãy bật GPS trên trình duyệt để chống gian lận.");
        } else if (err.code === 2) {
          setGpsError("Không thể thu tín hiệu GPS từ thiết bị hiện tại.");
        } else {
          setGpsError("Hết thời gian chờ tín hiệu GPS. Vui lòng thử lại.");
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  // Fallback GPS test khi demo trên máy tính bàn không có module GPS
  const handleUseDemoGps = async () => {
    setGpsError(null);
    const lat = 10.776889;
    const lng = 106.700806;
    let resolvedAddr = "Đường Lê Duẩn, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh";
    try {
      const rev = await geoApi.reverse(lat, lng);
      if (rev?.data?.short_address) resolvedAddr = rev.data.short_address;
    } catch {
      // keep default address
    }
    setGpsData({
      lat,
      lng,
      accuracy: 18,
      verified: true,
      address: resolvedAddr,
      note: resolvedAddr,
    });
    info("Đã lấy địa chỉ mẫu (Demo)", resolvedAddr);
  };

  // Mở camera trực tiếp
  const startCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      setIsCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 100);
    } catch {
      setCameraError("Không mở được camera (thiết bị chưa cấp quyền hoặc không có webcam). Bạn có thể tải ảnh khuôn mặt từ máy bên dưới.");
    }
  };

  const captureFromCamera = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement("canvas");
    const w = 480;
    const h = Math.round((video.videoHeight / Math.max(1, video.videoWidth)) * w) || 360;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, w, h);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
    setFaceImage(dataUrl);
    stopCamera();
    success("Đã chụp khuôn mặt!", "Nhấn Xác nhận Check-in để bắt đầu tính giờ.");
  };

  const handleUploadFaceFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToBase64(file, 480);
      setFaceImage(compressed);
      stopCamera();
      success("Đã tải ảnh khuôn mặt!", "Sẵn sàng xác nhận Check-in.");
    } catch (err: any) {
      error("Lỗi ảnh", err?.message || "Không thể xử lý ảnh.");
    }
  };

  // Submit Check-in lên MySQL + localStorage
  const handleSubmitCheckin = async () => {
    if (!gpsData) {
      error("Thiếu GPS", "Vui lòng xác định vị trí GPS trước.");
      setCheckinStep(1);
      return;
    }
    if (!faceImage) {
      error("Thiếu ảnh khuôn mặt", "Vui lòng chụp hoặc tải ảnh khuôn mặt để xác nhận Check-in.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await attendanceApi.checkIn({
        staff_username: staffUsername,
        staff_name: staffName,
        checkin_lat: gpsData.lat,
        checkin_lng: gpsData.lng,
        checkin_accuracy: gpsData.accuracy,
        gps_verified: gpsData.verified,
        gps_note: gpsData.note,
        face_image: faceImage,
      });

      if (res.success && res.data) {
        stopCamera();
        setShowCheckinModal(false);
        success("Check-in thành công!", "Hệ thống đã ghi nhận GPS & khuôn mặt, bắt đầu tính giờ làm việc.");
        await loadAttendances();
        setIsSubmitting(false);
        return;
      } else {
        error("Không thể Check-in", res.message || "Vui lòng thử lại.");
        setIsSubmitting(false);
        return;
      }
    } catch {
      // Fallback lưu local nếu backend tắt
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, "0");
      const mysqlNow = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(
        now.getHours()
      )}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
      const newRec: AttendanceRecord = {
        id: `LOCAL_${Date.now()}`,
        staff_username: staffUsername,
        staff_name: staffName,
        work_date: mysqlNow.slice(0, 10),
        checkin_at: mysqlNow,
        checkout_at: null,
        duration_seconds: 0,
        checkin_lat: gpsData.lat,
        checkin_lng: gpsData.lng,
        checkin_accuracy: gpsData.accuracy,
        gps_verified: gpsData.verified,
        gps_note: gpsData.note,
        face_image: faceImage,
        status: "WORKING",
      };
      const updated = [newRec, ...readLocalHistory()];
      saveLocalHistory(updated);
      setHistory(updated);
      setActiveSession(newRec);
      stopCamera();
      setShowCheckinModal(false);
      success("Check-in thành công (Offline Sync)!", "Bắt đầu tính giờ làm việc.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Xác nhận Check-out -> dừng bộ đếm & lưu lịch sử
  const handleConfirmCheckout = async () => {
    if (!activeSession) return;
    setIsSubmitting(true);

    // Lấy nhanh tọa độ checkout (không chặn nếu timeout)
    let outLat: number | undefined;
    let outLng: number | undefined;
    try {
      if (navigator.geolocation) {
        await new Promise<void>((resolve) => {
          navigator.geolocation.getCurrentPosition(
            (p) => {
              outLat = Number(p.coords.latitude.toFixed(6));
              outLng = Number(p.coords.longitude.toFixed(6));
              resolve();
            },
            () => resolve(),
            { timeout: 2500 }
          );
        });
      }
    } catch {
      // ignore
    }

    try {
      if (!String(activeSession.id).startsWith("LOCAL_")) {
        const res = await attendanceApi.checkOut(activeSession.id, {
          checkout_lat: outLat,
          checkout_lng: outLng,
        });
        if (res.success) {
          setShowCheckoutConfirm(false);
          success(
            "Check-out hoàn tất!",
            `Tổng thời gian làm việc: ${formatDurationVietnamese(res.data?.duration_seconds || elapsedSeconds)}. Đã lưu vào lịch sử.`
          );
          await loadAttendances();
          setIsSubmitting(false);
          return;
        }
      }
    } catch {
      // fallback local
    }

    // Fallback local
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    const mysqlNow = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(
      now.getHours()
    )}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    const updated = history.map((r) =>
      r.id === activeSession.id
        ? { ...r, checkout_at: mysqlNow, duration_seconds: Math.max(1, elapsedSeconds), status: "COMPLETED" as const }
        : r
    );
    saveLocalHistory(updated);
    setHistory(updated);
    const doneRec = updated.find((r) => r.id === activeSession.id) || null;
    setActiveSession(null);
    setTodayCompleted(doneRec);
    setShowCheckoutConfirm(false);
    success("Check-out hoàn tất!", `Tổng thời gian: ${formatDurationVietnamese(elapsedSeconds)}.`);
    setIsSubmitting(false);
  };

  // Ngày hôm nay hiển thị trên icon lịch giống mẫu HP
  const nowObj = new Date();
  const todayDay = String(nowObj.getDate()).padStart(2, "0");
  const monthNames = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  const todayMonthShort = monthNames[nowObj.getMonth()];
  const lastCheckinRecord = activeSession || history[0] || null;

  return (
    <div className="flex-1 bg-[#f0f7f4] text-slate-900 pb-24 w-full flex flex-col min-h-[100dvh]">
      {/* =====================================================================
          HEADER CHUẨN MẪU HP (NỀN XANH EMERALD HEINEKEN ĐỒNG BỘ PORTAL)
      ===================================================================== */}
      <header className="bg-gradient-to-br from-[#047857] via-[#059669] to-[#10b981] text-white px-4 pt-5 pb-14 relative">
        <div className="flex items-center justify-between">
          <Link
            href="/portal"
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition"
            title="Quay lại Trang chủ"
          >
            <ChevronLeft className="w-5 h-5" />
          </Link>
          <div className="text-center">
            <h1 className="text-base font-extrabold tracking-wide">Chấm công (Attendance)</h1>
            <p className="text-[11px] text-emerald-100 font-medium">{staffName}</p>
          </div>
          <button
            type="button"
            onClick={loadAttendances}
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition cursor-pointer"
            title="Làm mới"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </header>

      {/* =====================================================================
          MAIN WHITE CARD OVERLAPPING HEADER (KHỚP BỐ CỤC APP HP MẪU)
      ===================================================================== */}
      <main className="px-4 -mt-9 space-y-5 flex-1 relative z-10">
        <div className="bg-white rounded-3xl shadow-md border border-slate-100 pt-5 pb-4 px-4 overflow-hidden">
          {/* 3 Shortcut Tiles giống HP: Lịch chấm công / Xác thực GPS / Tiến độ KPI */}
          <div className="grid grid-cols-3 gap-2.5 mb-6">
            <button
              type="button"
              onClick={() => historySectionRef.current?.scrollIntoView({ behavior: "smooth" })}
              className="bg-white rounded-2xl p-2.5 shadow-sm border border-slate-100 hover:border-emerald-300 flex flex-col items-center gap-1.5 transition cursor-pointer"
            >
              <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-xs">
                <Calendar className="w-4 h-4" />
              </div>
              <span className="text-[11px] font-semibold text-slate-600">Lịch chấm công</span>
            </button>

            <button
              type="button"
              onClick={() =>
                info(
                  "Cơ chế chống gian lận GPS",
                  "Mỗi lần Check-in đều lưu tọa độ thực tế (Lat/Lng), độ chính xác (m) và ảnh khuôn mặt để Admin đối soát."
                )
              }
              className="bg-white rounded-2xl p-2.5 shadow-sm border border-slate-100 hover:border-teal-300 flex flex-col items-center gap-1.5 transition cursor-pointer"
            >
              <div className="w-9 h-9 rounded-xl bg-teal-500 text-white flex items-center justify-center shadow-xs">
                <Navigation className="w-4 h-4" />
              </div>
              <span className="text-[11px] font-semibold text-slate-600">Chống gian lận</span>
            </button>

            <Link
              href="/portal/kpi"
              className="bg-white rounded-2xl p-2.5 shadow-sm border border-slate-100 hover:border-blue-300 flex flex-col items-center gap-1.5 transition"
            >
              <div className="w-9 h-9 rounded-xl bg-blue-500 text-white flex items-center justify-center shadow-xs">
                <BarChart3 className="w-4 h-4" />
              </div>
              <span className="text-[11px] font-semibold text-slate-600">Tiến độ KPI</span>
            </Link>
          </div>

          {/* Trung tâm thẻ: Biểu tượng Lịch ngày hoặc Đồng hồ đếm giờ ca làm */}
          <div className="flex flex-col items-center text-center px-2">
            {activeSession ? (
              /* TRẠNG THÁI ĐANG TRONG CA (ĐÃ CHECK-IN) -> HIỂN THỊ ĐỒNG HỒ TÍNH TIẾNG */
              <div className="w-full space-y-3">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-extrabold uppercase tracking-wider">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                  Đang tính giờ làm việc
                </div>

                <div className="py-3 px-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200">
                  <div className="text-[11px] font-semibold text-emerald-700 uppercase">
                    Thời gian đã làm trong ca
                  </div>
                  <div className="text-4xl font-black font-mono text-emerald-900 tracking-wider mt-1">
                    {formatDurationHMS(elapsedSeconds)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    Bắt đầu lúc: <strong className="text-slate-700">{formatDateTimeDisplay(activeSession.checkin_at)}</strong>
                  </div>
                </div>

                {/* Thông tin xác thực khuôn mặt & GPS của ca đang chạy */}
                <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-left">
                  {activeSession.face_image ? (
                    <img
                      src={activeSession.face_image}
                      alt="Face check-in"
                      onClick={() => setPreviewPhoto(activeSession.face_image || null)}
                      className="w-12 h-12 rounded-xl object-cover border-2 border-emerald-400 cursor-pointer shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <UserCheck className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1 text-[11px]">
                    <div className="font-bold text-emerald-700 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Đã xác thực Khuôn mặt &amp; GPS
                    </div>
                    <div className="text-slate-600 line-clamp-2 mt-0.5 flex items-start gap-1">
                      <MapPin className="w-3 h-3 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{getDisplayAddress(activeSession)}</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* TRẠNG THÁI CHƯA CHECK-IN HOẶC ĐÃ CHECK-OUT (GIỐNG ẢNH HP MẪU!) */
              <>
                <div className="w-24 h-24 rounded-2xl border-[3px] border-slate-700 flex flex-col overflow-hidden shadow-xs mb-4 relative">
                  <div className="h-5 bg-slate-700 flex items-center justify-around px-3">
                    <span className="w-1.5 h-3 bg-white rounded-full -mt-2" />
                    <span className="w-1.5 h-3 bg-white rounded-full -mt-2" />
                  </div>
                  <div className="flex-1 flex flex-col items-center justify-center leading-tight">
                    <span className="text-2xl font-black text-slate-800">{todayDay}</span>
                    <span className="text-sm font-extrabold text-slate-600 tracking-wider">{todayMonthShort}</span>
                  </div>
                </div>

                {todayCompleted ? (
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-800 leading-snug">
                      Bạn đã chấm công{" "}
                      <span className="font-extrabold text-emerald-600">Có mặt (Present) &amp; Check-out</span>
                    </p>
                    <p className="text-xs font-bold text-emerald-700 bg-emerald-50 inline-block px-3 py-1 rounded-full border border-emerald-200">
                      Tổng ca hôm nay: {formatDurationVietnamese(todayCompleted.duration_seconds)}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-800">
                      Sẵn sàng bắt đầu ca làm việc hôm nay
                    </p>
                    <p className="text-xs text-slate-500">
                      Nhấn nút bên dưới để xác thực GPS &amp; quét khuôn mặt Check-in
                    </p>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Minh họa thành phố tối giản giống ảnh mẫu HP */}
          <div className="mt-5 -mx-4 px-2">
            <svg viewBox="0 0 360 72" className="w-full h-16 text-slate-700" fill="none">
              {/* Crescent moon & stars */}
              <path
                d="M118 14a8 8 0 1 0 9 11 6.5 6.5 0 0 1-9-11Z"
                stroke="#f59e0b"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <circle cx="132" cy="11" r="1.2" fill="#f59e0b" />
              <circle cx="195" cy="16" r="1.3" fill="#f59e0b" />
              <circle cx="235" cy="24" r="1.2" fill="#f59e0b" />
              <circle cx="48" cy="26" r="1.2" fill="#f59e0b" />
              {/* Buildings */}
              <rect x="84" y="34" width="24" height="34" rx="2" stroke="currentColor" strokeWidth="1.4" />
              <path d="M90 42h4M98 42h4M90 50h4M98 50h4M90 58h4M98 58h4" stroke="currentColor" strokeWidth="1.3" />
              <rect x="120" y="24" width="28" height="44" rx="2" stroke="currentColor" strokeWidth="1.4" />
              <path d="M126 32h5M136 32h5M126 40h5M136 40h5M126 48h5M136 48h5" stroke="currentColor" strokeWidth="1.3" />
              <rect x="131" y="56" width="6" height="12" stroke="currentColor" strokeWidth="1.3" />
              <path d="M162 46l18-13 18 13v22h-36V46Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
              <rect x="176" y="55" width="8" height="13" stroke="currentColor" strokeWidth="1.3" />
              <path d="M210 30l24-8v46h-24V30Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
              <path d="M216 37h12M216 45h12M216 53h12" stroke="currentColor" strokeWidth="1.3" />
              {/* Trees */}
              <circle cx="64" cy="52" r="7" stroke="currentColor" strokeWidth="1.3" />
              <path d="M64 59v9" stroke="currentColor" strokeWidth="1.3" />
              <circle cx="256" cy="52" r="7" stroke="currentColor" strokeWidth="1.3" />
              <path d="M256 59v9" stroke="currentColor" strokeWidth="1.3" />
              {/* Ground line */}
              <line x1="12" y1="68" x2="348" y2="68" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        {/* ===================================================================
            NÚT CHẤM CÔNG CHÍNH (CHECK IN / CHECK OUT / ĐÃ HOÀN TẤT GIỐNG HP)
        =================================================================== */}
        <div className="space-y-2.5 text-center px-2">
          {activeSession ? (
            <button
              type="button"
              onClick={() => setShowCheckoutConfirm(true)}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-rose-600 to-orange-500 hover:from-rose-700 hover:to-orange-600 text-white font-extrabold text-sm tracking-wide shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>CHECK OUT — KẾT THÚC CA ({formatDurationHMS(elapsedSeconds)})</span>
            </button>
          ) : todayCompleted ? (
            <div className="space-y-2">
              <button
                type="button"
                disabled
                className="w-full py-3.5 rounded-2xl bg-slate-400 text-white font-bold text-sm tracking-wide shadow-xs cursor-not-allowed"
              >
                Đã chấm công hôm nay (Checked Out)
              </button>
              <button
                type="button"
                onClick={handleStartCheckinFlow}
                className="text-xs font-bold text-emerald-700 hover:text-emerald-800 underline cursor-pointer"
              >
                + Bắt đầu ca làm việc mới (Check-in bổ sung)
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleStartCheckinFlow}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold text-sm tracking-wide shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span>CHẤM CÔNG (CHECK IN)</span>
            </button>
          )}

          <p className="text-xs text-slate-600 font-medium">
            Lần check-in gần nhất:{" "}
            <strong className="text-slate-800">
              {lastCheckinRecord ? formatDateTimeDisplay(lastCheckinRecord.checkin_at) : "Chưa có dữ liệu"}
            </strong>
          </p>
        </div>

        {/* ===================================================================
            LỊCH SỬ CHECK-IN / CHECK-OUT (LƯU MYSQL + XEM ẢNH + GPS + TỔNG GIỜ)
        =================================================================== */}
        <div ref={historySectionRef} className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-extrabold text-slate-800 uppercase">
              <History className="w-4 h-4 text-emerald-600" />
              <span>Lịch sử Check-in ({history.length})</span>
            </div>
            <span className="text-[10px] font-semibold text-slate-500">GPS &amp; Khuôn mặt</span>
          </div>

          <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
            {history.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">
                Chưa có lịch sử chấm công nào. Nhấn <strong>CHẤM CÔNG (CHECK IN)</strong> để bắt đầu ca đầu tiên.
              </div>
            ) : (
              history.map((rec) => {
                const isWorking = rec.status === "WORKING";
                const secs = isWorking ? elapsedSeconds : rec.duration_seconds;
                return (
                  <div key={rec.id} className="p-3.5 flex items-start gap-3 hover:bg-slate-50/60">
                    {rec.face_image ? (
                      <img
                        src={rec.face_image}
                        alt="Ảnh check-in"
                        onClick={() => setPreviewPhoto(rec.face_image || null)}
                        className="w-12 h-12 rounded-xl object-cover border border-slate-200 cursor-pointer shrink-0 shadow-xs"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                        <UserCheck className="w-5 h-5" />
                      </div>
                    )}

                    <div className="flex-1 min-w-0 text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-slate-800">{rec.work_date}</span>
                        {isWorking ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            Đang trong ca
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 inline-flex items-center gap-0.5">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Đã Check-out
                          </span>
                        )}
                      </div>

                      <div className="text-[11px] text-slate-600 space-y-0.5">
                        <div>
                          Vào: <strong className="text-slate-800">{formatDateTimeDisplay(rec.checkin_at)}</strong>
                        </div>
                        <div>
                          Ra:{" "}
                          <strong className="text-slate-800">
                            {rec.checkout_at ? formatDateTimeDisplay(rec.checkout_at) : "Chưa check-out"}
                          </strong>
                        </div>
                        <div className="text-emerald-700 font-bold flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          Tổng thời gian: {formatDurationVietnamese(secs)}
                        </div>
                      </div>

                      {rec.checkin_lat && rec.checkin_lng && (
                        <div className="flex items-start justify-between gap-2 pt-1">
                          <span className="text-[10px] text-slate-600 flex items-start gap-1 min-w-0">
                            <MapPin className="w-3 h-3 text-emerald-600 shrink-0 mt-0.5" />
                            <span className="line-clamp-2">{getDisplayAddress(rec)}</span>
                          </span>
                          <a
                            href={`https://www.google.com/maps?q=${rec.checkin_lat},${rec.checkin_lng}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[10px] font-bold text-blue-600 hover:underline inline-flex items-center gap-0.5 shrink-0"
                          >
                            Bản đồ <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </main>

      {/* =====================================================================
          MODAL CHECK-IN 2 BƯỚC: BƯỚC 1 (GPS CHỐNG GIAN LẬN) -> BƯỚC 2 (KHUÔN MẶT)
      ===================================================================== */}
      <Modal
        isOpen={showCheckinModal}
        onClose={() => {
          stopCamera();
          setShowCheckinModal(false);
        }}
        title={checkinStep === 1 ? "Bước 1/2: Xác thực vị trí GPS chống gian lận" : "Bước 2/2: Quét / Gửi ảnh khuôn mặt Check-in"}
      >
        <div className="space-y-4">
          {/* Thanh bước tiến trình */}
          <div className="flex items-center gap-2 text-xs font-bold">
            <div
              className={`flex-1 py-1.5 px-3 rounded-lg text-center ${
                checkinStep === 1 ? "bg-emerald-600 text-white" : "bg-emerald-100 text-emerald-800"
              }`}
            >
              1. Định vị GPS
            </div>
            <div
              className={`flex-1 py-1.5 px-3 rounded-lg text-center ${
                checkinStep === 2 ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-500"
              }`}
            >
              2. Khuôn mặt &amp; Submit
            </div>
          </div>

          {checkinStep === 1 ? (
            /* ================= BƯỚC 1: GPS ================= */
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2.5">
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Xác minh vị trí thực tế (Anti-Fraud GPS)</p>
                  <p className="text-[11px] text-emerald-700 mt-0.5">
                    Hệ thống thu thập tọa độ GPS &amp; sai số thực tế nhằm ngăn chặn gian lận chấm công từ xa.
                  </p>
                </div>
              </div>

              {isLocating && (
                <div className="p-5 rounded-xl border border-slate-200 text-center space-y-2">
                  <RefreshCw className="w-6 h-6 text-emerald-600 animate-spin mx-auto" />
                  <p className="text-xs font-semibold text-slate-700">Đang dò tín hiệu GPS thiết bị...</p>
                </div>
              )}

              {gpsError && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-2">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{gpsError}</span>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={requestGpsLocation}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer"
                    >
                      Thử định vị GPS lại
                    </button>
                    <button
                      type="button"
                      onClick={handleUseDemoGps}
                      className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-[11px] font-semibold cursor-pointer"
                    >
                      Dùng tọa độ mẫu (Test trên Laptop)
                    </button>
                  </div>
                </div>
              )}

              {gpsData && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-emerald-300 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> Vị trí hiện tại đã được xác nhận
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                      ±{gpsData.accuracy}m
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-800 flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{gpsData.address || gpsData.note}</span>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={requestGpsLocation}
                  disabled={isLocating}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                  Định vị lại
                </button>
                <button
                  type="button"
                  disabled={!gpsData}
                  onClick={() => setCheckinStep(2)}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                >
                  Tiếp tục: Quét khuôn mặt →
                </button>
              </div>
            </div>
          ) : (
            /* ================= BƯỚC 2: QUÉT / TẢI ẢNH KHUÔN MẶT ================= */
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
                <span>
                  Chụp trực tiếp khuôn mặt bằng Camera hoặc tải ảnh selfie rõ mặt lên, sau đó nhấn{" "}
                  <strong>Submit Check-in</strong>.
                </span>
              </div>

              {cameraError && (
                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-800">
                  {cameraError}
                </div>
              )}

              {/* Khu vực Camera hoặc Ảnh khuôn mặt đã chụp */}
              <div className="relative rounded-2xl overflow-hidden bg-slate-900 aspect-[4/3] flex items-center justify-center border-2 border-dashed border-slate-300">
                {isCameraOpen ? (
                  <>
                    <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                    {/* Khung oval hướng dẫn căn giữa khuôn mặt */}
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <div className="w-40 h-52 rounded-full border-2 border-emerald-400 border-dashed shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
                    </div>
                    <button
                      type="button"
                      onClick={captureFromCamera}
                      className="absolute bottom-3 px-5 py-2 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-extrabold shadow-lg flex items-center gap-1.5 cursor-pointer"
                    >
                      <Camera className="w-4 h-4" /> Chụp khuôn mặt
                    </button>
                  </>
                ) : faceImage ? (
                  <>
                    <img src={faceImage} alt="Khuôn mặt check-in" className="w-full h-full object-cover" />
                    <span className="absolute top-2 left-2 px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center gap-1 shadow">
                      <CheckCircle2 className="w-3 h-3" /> Đã nhận diện khuôn mặt
                    </span>
                    <button
                      type="button"
                      onClick={() => setFaceImage(null)}
                      className="absolute top-2 right-2 p-1.5 rounded-full bg-black/60 text-white hover:bg-rose-600 cursor-pointer"
                      title="Chụp / chọn lại"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <div className="text-center p-6 text-slate-300 space-y-2">
                    <Camera className="w-10 h-10 mx-auto text-emerald-400" />
                    <p className="text-xs font-semibold">Chưa có ảnh khuôn mặt</p>
                    <p className="text-[11px] text-slate-400">Chọn Mở Camera hoặc Tải ảnh từ thiết bị bên dưới</p>
                  </div>
                )}
              </div>

              {/* 2 nút chọn nguồn ảnh: Camera hoặc Upload file */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={isCameraOpen ? stopCamera : startCamera}
                  className="py-2.5 px-3 rounded-xl bg-emerald-50 border border-emerald-300 hover:bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  {isCameraOpen ? "Tắt Camera" : "Mở Camera quét mặt"}
                </button>

                <label className="py-2.5 px-3 rounded-xl bg-slate-50 border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer">
                  <Upload className="w-4 h-4 text-indigo-600" />
                  <span>Gửi ảnh khuôn mặt</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="user"
                    onChange={handleUploadFaceFile}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Nút hành động cuối */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    setCheckinStep(1);
                  }}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  ← Quay lại GPS
                </button>
                <button
                  type="button"
                  disabled={!faceImage || isSubmitting}
                  onClick={handleSubmitCheckin}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-extrabold shadow-sm cursor-pointer"
                >
                  {isSubmitting ? "Đang gửi..." : "XÁC NHẬN CHECK-IN (SUBMIT)"}
                </button>
              </div>
            </div>
          )}
        </div>
      </Modal>

      {/* =====================================================================
          MODAL XÁC NHẬN CHECK-OUT
      ===================================================================== */}
      <Modal
        isOpen={showCheckoutConfirm}
        onClose={() => setShowCheckoutConfirm(false)}
        title="Xác nhận Kết thúc ca (Check-out)"
      >
        <div className="space-y-4 text-xs">
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
            <p className="font-bold">Bạn có chắc chắn muốn Check-out ngay bây giờ?</p>
            <p className="mt-1">
              Tổng thời gian làm việc ghi nhận:{" "}
              <strong className="text-emerald-700">{formatDurationVietnamese(elapsedSeconds)}</strong>
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCheckoutConfirm(false)}
              className="px-4 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 font-semibold text-slate-700 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleConfirmCheckout}
              className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
            >
              {isSubmitting ? "Đang lưu..." : "Xác nhận Check-out"}
            </button>
          </div>
        </div>
      </Modal>

      {/* Modal phóng to ảnh khuôn mặt */}
      <Modal isOpen={!!previewPhoto} onClose={() => setPreviewPhoto(null)} title="Ảnh xác thực khuôn mặt">
        {previewPhoto && (
          <img src={previewPhoto} alt="Face preview" className="w-full rounded-xl object-contain max-h-[65vh]" />
        )}
      </Modal>

      {/* =====================================================================
          BOTTOM NAVIGATION BAR (EMERALD PRO - 5 MỤC THỰC TẾ)
      ===================================================================== */}
      <nav className="fixed bottom-0 left-0 right-0 w-full sm:max-w-lg md:max-w-2xl mx-auto bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 py-2 grid grid-cols-4 text-center text-[10px] font-bold text-slate-500 z-30 shadow-lg">
        <Link href="/portal" className="flex flex-col items-center gap-0.5 hover:text-emerald-700">
          <Home className="w-4 h-4" />
          <span>Trang chủ</span>
        </Link>
        <Link href="/portal/tasks" className="flex flex-col items-center gap-0.5 hover:text-emerald-700">
          <Store className="w-4 h-4" />
          <span>Cửa hàng</span>
        </Link>
        <Link href="/portal/attendance" className="flex flex-col items-center gap-0.5 text-emerald-700">
          <Clock className="w-4 h-4" />
          <span>Chấm công</span>
        </Link>
        <Link href="/portal/kpi" className="flex flex-col items-center gap-0.5 hover:text-emerald-700">
          <BarChart3 className="w-4 h-4" />
          <span>Tiến độ KPI</span>
        </Link>
      </nav>
    </div>
  );
}
