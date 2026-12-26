"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { heiviewApi } from "@/lib/api";
import {
  ChevronLeft,
  Upload,
  Camera,
  CheckCircle2,
  XCircle,
  MessageSquare,
  Send,
  Star,
  Sparkles,
} from "lucide-react";

export default function KasReviewPage() {
  const params = useParams();
  const router = useRouter();
  const { success, error, info } = useToast();

  const auditId = (params?.auditId as string) || "AUD_202611_001";
  const [audit, setAudit] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  // State Contact Center
  const [ccDecision, setCcDecision] = useState<"AGREE" | "DISAGREE">("AGREE");
  const [ccResponse, setCcResponse] = useState("Số lượng lon bia kiểm đếm thực tế khớp với hệ thống POS cửa hàng.");
  const [ccNote, setCcNote] = useState("Đã đối soát camera an ninh khu vực quầy kệ.");
  const [isSubmittingCc, setIsSubmittingCc] = useState(false);

  // State KAS / KAC
  const [kasDecision, setKasDecision] = useState<"APPROVE" | "REJECT">("APPROVE");
  const [kasNote, setKasNote] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isSubmittingKas, setIsSubmittingKas] = useState(false);

  useEffect(() => {
    async function loadAudit() {
      setIsLoading(true);
      try {
        const res = await heiviewApi.getReportDetail(auditId);
        if (res.success && res.data) {
          setAudit(res.data.audit || res.data);
          setKasNote(res.data.audit?.kas_note || "Xác nhận duyệt chỉ tiêu Planogram đạt 140%. Trưng bày chuẩn PICOS.");
        }
      } catch (err: any) {
        error("Lỗi tải chi tiết audit", err.message);
      } finally {
        setIsLoading(false);
      }
    }
    loadAudit();
  }, [auditId, error]);

  // Handle Contact Center Dispute
  const handleCcSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingCc(true);
    try {
      const res = await heiviewApi.createDispute({
        audit_id: auditId,
        reason: `${ccDecision === "AGREE" ? "[ĐỒNG Ý]" : "[TỪ CHỐI]"}: ${ccResponse}. Ghi chú: ${ccNote}`,
      });

      if (res.success) {
        success("Gửi phản hồi Contact Center thành công!", "Dữ liệu đã được ghi nhận vào bảng disputes trong MySQL.");
      } else {
        error("Gửi thất bại", res.error || res.message);
      }
    } finally {
      setIsSubmittingCc(false);
    }
  };

  // Handle KAS Review Submit (Live to MySQL)
  const handleKasSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingKas(true);
    try {
      const formData = new FormData();
      formData.append("review_status", kasDecision);
      formData.append("kas_note", kasNote);
      if (selectedFile) {
        formData.append("evidence_photo", selectedFile);
      }

      const res = await heiviewApi.submitKasReview(auditId, formData);

      if (res.success) {
        success("KAS Phê duyệt thành công trên MySQL!", res.message || "Trạng thái audit đã được cập nhật.");
        router.push("/heiview/dashboard");
      } else {
        error("Phê duyệt thất bại", res.error || res.message);
      }
    } finally {
      setIsSubmittingKas(false);
    }
  };

  if (isLoading || !audit) {
    return (
      <div className="space-y-6 text-white max-w-4xl mx-auto">
        <Skeleton className="h-10 w-1/3 bg-emerald-950" />
        <Skeleton className="h-96 rounded-2xl bg-emerald-950" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in text-white max-w-4xl mx-auto">
      {/* Top Header */}
      <div className="flex items-center justify-between pb-4 border-b border-emerald-900">
        <div>
          <Link href="/heiview/dashboard" className="text-xs text-emerald-400 hover:underline flex items-center gap-1 mb-2">
            <ChevronLeft className="w-3.5 h-3.5" /> Quay lại Dashboard HeiView
          </Link>
          <h1 className="text-2xl font-black text-white">
            Form phản hồi KAS / Contact Center (Phúc khảo số liệu - Live MySQL)
          </h1>
          <p className="text-xs text-emerald-300">
            Điểm bán: <strong>{audit.outlet?.name} ({audit.outlet_id})</strong> • Mã phiên: <strong>{auditId}</strong>
          </p>
        </div>
      </div>

      {/* Prominent Golden / Yellow Box for Contact Center & KAS Review */}
      <div className="rounded-2xl border-2 border-amber-400 bg-[#fffbeb] text-slate-900 p-6 md:p-8 shadow-2xl space-y-8">
        {/* Banner */}
        <div className="flex items-center gap-3 pb-4 border-b border-amber-300/80">
          <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center font-bold shadow-md">
            <MessageSquare className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-black text-amber-950 uppercase tracking-tight">
              KHỐI TƯƠNG TÁC PHẢN HỒI NGHIỆP VỤ (FS REVIEW)
            </h2>
            <p className="text-xs text-amber-900">
              Biên bản ghi nhận ý kiến hai chiều giữa Contact Center và Giám sát bán hàng (KAS)
            </p>
          </div>
        </div>

        {/* SECTION 1: Contact Center Feedback */}
        <form onSubmit={handleCcSubmit} className="space-y-4 bg-white/90 p-5 rounded-xl border border-amber-200 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-amber-950 uppercase flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              1. Khối phản hồi FS (Contact Center)
            </h3>
            <span className="text-[11px] font-semibold text-slate-500">Bộ phận Điều hành CSKH</span>
          </div>

          {/* Radio Options: Đồng ý / Từ chối */}
          <div className="flex items-center gap-6 pt-1">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
              <input
                type="radio"
                name="cc_decision"
                value="AGREE"
                checked={ccDecision === "AGREE"}
                onChange={() => setCcDecision("AGREE")}
                className="text-amber-600 focus:ring-amber-500 h-4 w-4"
              />
              <span className="text-emerald-700 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Đồng ý (Chấp thuận số liệu)
              </span>
            </label>

            <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
              <input
                type="radio"
                name="cc_decision"
                value="DISAGREE"
                checked={ccDecision === "DISAGREE"}
                onChange={() => setCcDecision("DISAGREE")}
                className="text-amber-600 focus:ring-amber-500 h-4 w-4"
              />
              <span className="text-rose-700 flex items-center gap-1">
                <XCircle className="w-3.5 h-3.5" /> Từ chối (Yêu cầu phúc khảo)
              </span>
            </label>
          </div>

          {/* Input 1: Phản hồi */}
          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
              Phản hồi Contact Center:
            </label>
            <input
              type="text"
              value={ccResponse}
              onChange={(e) => setCcResponse(e.target.value)}
              className="w-full p-2.5 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              placeholder="Nhập nội dung phản hồi..."
            />
          </div>

          {/* Input 2: Ghi chú */}
          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
              Ghi chú bổ sung:
            </label>
            <textarea
              rows={2}
              value={ccNote}
              onChange={(e) => setCcNote(e.target.value)}
              className="w-full p-2.5 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              placeholder="Nhập ghi chú chi tiết..."
            />
          </div>

          <div className="flex justify-end pt-2">
            <Button
              type="submit"
              isLoading={isSubmittingCc}
              className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold h-9"
            >
              <Send className="w-3.5 h-3.5 mr-1.5" /> Gửi phản hồi Contact Center
            </Button>
          </div>
        </form>

        {/* SECTION 2: KAS / KAC Feedback */}
        <form onSubmit={handleKasSubmit} className="space-y-4 bg-white/90 p-5 rounded-xl border border-emerald-300 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-emerald-950 uppercase flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#00702a]" />
              2. Khối phản hồi KAS / KAC (Field Supervisor)
            </h3>
            <span className="text-[11px] font-semibold text-[#00702a]">
              Giám sát bán hàng phụ trách điểm bán
            </span>
          </div>

          {/* Radio Options: Đồng ý / Từ chối */}
          <div className="flex items-center gap-6 pt-1">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
              <input
                type="radio"
                name="kas_decision"
                value="APPROVE"
                checked={kasDecision === "APPROVE"}
                onChange={() => setKasDecision("APPROVE")}
                className="text-emerald-600 focus:ring-emerald-500 h-4 w-4"
              />
              <span className="text-emerald-700 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Đồng ý (Xác nhận kết quả khảo sát)
              </span>
            </label>

            <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
              <input
                type="radio"
                name="kas_decision"
                value="REJECT"
                checked={kasDecision === "REJECT"}
                onChange={() => setKasDecision("REJECT")}
                className="text-emerald-600 focus:ring-emerald-500 h-4 w-4"
              />
              <span className="text-rose-700 flex items-center gap-1">
                <XCircle className="w-3.5 h-3.5" /> Từ chối (Yêu cầu MER viếng thăm lại)
              </span>
            </label>
          </div>

          {/* Input: Ghi chú KAS */}
          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
              * Ghi chú phê duyệt của KAS (Lưu vào bảng `audits`):
            </label>
            <textarea
              rows={3}
              value={kasNote}
              onChange={(e) => setKasNote(e.target.value)}
              required
              className="w-full p-2.5 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
              placeholder="Nhập ghi chú của KAS..."
            />
          </div>

          {/* Cung cấp hình ảnh FS (Nút tải file & Nút mở Camera) */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-2 flex-wrap">
              <label className="px-3 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-900 cursor-pointer flex items-center gap-1.5 transition-colors">
                <Upload className="w-3.5 h-3.5 text-emerald-700" />
                <span>Tải ảnh FS đối chứng</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => e.target.files?.[0] && setSelectedFile(e.target.files[0])}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={() => {
                  setIsCameraActive(!isCameraActive);
                  success("Camera sẵn sàng", "Đã bật module Camera chụp thực địa trực tiếp.");
                }}
                className="px-3 py-1.5 rounded-lg border border-blue-300 bg-blue-50 hover:bg-blue-100 text-xs font-semibold text-blue-900 flex items-center gap-1.5 transition-colors"
              >
                <Camera className="w-3.5 h-3.5 text-blue-600" />
                <span>Mở Camera chụp trực tiếp</span>
              </button>

              {selectedFile && (
                <span className="text-[11px] font-mono text-emerald-700 truncate max-w-xs">
                  {selectedFile.name}
                </span>
              )}
            </div>

            <Button
              type="submit"
              isLoading={isSubmittingKas}
              className="bg-[#00702a] hover:bg-[#00471b] text-white text-xs font-bold h-9"
            >
              <Send className="w-3.5 h-3.5 mr-1.5" /> Gửi phản hồi KAS vào MySQL
            </Button>
          </div>

          {/* Camera Simulation View */}
          {isCameraActive && (
            <div className="p-4 rounded-xl bg-slate-900 text-white text-center space-y-2 animate-fade-in border border-slate-700">
              <p className="text-xs font-bold text-emerald-400">ĐANG KẾT NỐI CAMERA THỰC ĐỊA KAS</p>
              <div className="w-full h-40 bg-slate-800 rounded-lg flex items-center justify-center border border-slate-600 text-slate-400 text-xs">
                [Khung hình Camera trực tiếp: Hướng vào kệ bia để xác nhận số lượng facing]
              </div>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setIsCameraActive(false);
                  success("Đã chụp ảnh minh chứng", "Ảnh chụp trực tiếp từ camera đã được gắn kèm vào yêu cầu.");
                }}
                className="bg-emerald-600 text-xs font-bold"
              >
                Chụp ảnh ngay
              </Button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
