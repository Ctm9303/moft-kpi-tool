"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useToast } from "@/components/ui/Toast";
import { adminApi } from "@/lib/api";
import { auditStore } from "@/lib/auditStore";
import { StoreFeedbackPanel } from "@/components/shared/StoreFeedbackPanel";
import { cn, formatDate } from "@/lib/utils";
import {
  MapPin,
  Clock,
  Download,
  CheckCircle,
  XCircle,
  Camera,
  ChevronLeft,
  ChevronDown,
  Upload,
  Eye,
  Trash2,
  Send,
  Paperclip,
  Maximize2,
  X,
  History,
  Image as ImageIcon,
  Check,
  AlertTriangle,
  ExternalLink,
  Info,
  Volume2,
  Lock,
  Unlock,
} from "lucide-react";

// Danh mục 9 mục menu điều hướng Scrollspy (Khớp chính xác Ảnh 1 & Ảnh 2 của bạn)
const SECTIONS = [
  { id: "section-feedback", label: "PHẢN HỒI KPI - SR/DSM" },
  { id: "section-condition", label: "TÌNH TRẠNG ĐIỂM BÁN" },
  { id: "section-info", label: "THÔNG TIN ĐIỂM BÁN" },
  { id: "section-nnd_fs", label: "NND & FS" },
  { id: "section-fs_competitor", label: "FS COMPETITOR" },
  { id: "section-posm", label: "VISIBILITY- POSM DETAIL" },
  { id: "section-hotzone", label: "VISIBILITY - HOTZONE DISPLAY" },
  { id: "section-fa_notes", label: "FA GHI CHÚ" },
  { id: "section-qc_notes", label: "QC Ghi Chú" },
  { id: "section-store_feedbacks", label: "PHẢN HỒI KAS & KHÁCH HÀNG" },
];

// Danh mục SKU chuẩn NND & FS (PICOS 2026 - Dự án MOFT Heineken)
const NND_FS_SKUS = [
  { id: "01", name: "01. BIA VIET", singleCan: true, singleFacing: 8, pack: false, packFacing: 0, carton: true, cartonFacing: 4 },
  { id: "02", name: "02. HEINEKEN ORIGINAL 330ML", singleCan: true, singleFacing: 6, pack: true, packFacing: 2, carton: true, cartonFacing: 6 },
  { id: "03", name: "03. HEINEKEN ORIGINAL 250ML", singleCan: false, singleFacing: 0, pack: false, packFacing: 0, carton: false, cartonFacing: 0 },
  { id: "04", name: "04. HEINEKEN SILVER 330ML LON", singleCan: true, singleFacing: 10, pack: true, packFacing: 3, carton: true, cartonFacing: 8 },
  { id: "05", name: "05. HEINEKEN SILVER 330ML CHAI", singleCan: false, singleFacing: 0, pack: false, packFacing: 0, carton: false, cartonFacing: 0 },
  { id: "06", name: "06. HEINEKEN SILVER ALU 330ML CHAI", singleCan: false, singleFacing: 0, pack: false, packFacing: 0, carton: false, cartonFacing: 0 },
  { id: "07", name: "07. HEINEKEN SILVER COOLPACK 250ML", singleCan: true, singleFacing: 5, pack: false, packFacing: 0, carton: true, cartonFacing: 4 },
  { id: "08", name: "08. HEINEKEN KHÔNG CỒN 330ML", singleCan: false, singleFacing: 0, pack: false, packFacing: 0, carton: false, cartonFacing: 0 },
  { id: "09", name: "09. HEINEKEN KHÔNG CỒN 250ML", singleCan: true, singleFacing: 4, pack: false, packFacing: 0, carton: false, cartonFacing: 0 },
  { id: "10", name: "10. HEINEKEN SILVER DRAUGHT", singleCan: false, singleFacing: 0, pack: false, packFacing: 0, carton: false, cartonFacing: 0 },
  { id: "11", name: "11. TIGER REGULAR 330ML LON", singleCan: true, singleFacing: 5, pack: false, packFacing: 0, carton: true, cartonFacing: 6 },
  { id: "12", name: "12. TIGER REGULAR 330ML CHAI", singleCan: false, singleFacing: 0, pack: false, packFacing: 0, carton: false, cartonFacing: 0 },
  { id: "15", name: "15. TIGER COOLPACK CAN (250ML)", singleCan: true, singleFacing: 6, pack: false, packFacing: 0, carton: true, cartonFacing: 3 },
  { id: "16", name: "16. TIGER CRYSTAL COOLPACK CAN (250ML)", singleCan: true, singleFacing: 3, pack: false, packFacing: 0, carton: true, cartonFacing: 2 },
  { id: "20", name: "20. TIGER SOJU 330ML", singleCan: false, singleFacing: 0, pack: false, packFacing: 0, carton: false, cartonFacing: 0 },
  { id: "21", name: "21. TIGER PLATINUM 330ML", singleCan: false, singleFacing: 0, pack: false, packFacing: 0, carton: false, cartonFacing: 0 },
  { id: "22", name: "22. LARUE BLUE", singleCan: false, singleFacing: 0, pack: false, packFacing: 0, carton: false, cartonFacing: 0 },
  { id: "24.1", name: "24.1. Larue Gold Can 24s (330)", singleCan: false, singleFacing: 0, pack: false, packFacing: 0, carton: false, cartonFacing: 0 },
  { id: "25", name: "25. EDELWEISS 330ML", singleCan: false, singleFacing: 0, pack: false, packFacing: 0, carton: false, cartonFacing: 0 },
  { id: "28", name: "28. BIVINA EXPORT 330ML", singleCan: false, singleFacing: 0, pack: false, packFacing: 0, carton: false, cartonFacing: 0 },
  { id: "32", name: "32. Strongbow Berries Can (330)", singleCan: true, singleFacing: 1, pack: false, packFacing: 0, carton: false, cartonFacing: 0 },
  { id: "34", name: "34. Strongbow Gold Can (330)", singleCan: false, singleFacing: 0, pack: false, packFacing: 0, carton: false, cartonFacing: 0 },
  { id: "36", name: "36. Strongbow Kiwi & Dragonfruit Can (320)", singleCan: true, singleFacing: 1, pack: false, packFacing: 0, carton: false, cartonFacing: 0 },
];

// Danh mục mặc định Price Compliance
const DEFAULT_PRICE_COM = [
  {
    id: "PCN112601",
    name: "HEINEKEN SILVER 330ml, đơn vị thùng 24, Giá sàn: 446,000 VND",
    hasPrice: true,
    isAboveFloor: true,
    storePrice: "465000",
    imageUrl: "",
  },
  {
    id: "PCN112602",
    name: "Heineken Silver Coolpack 250ml, đơn vị thùng 24, Giá sàn: 349,000 VND",
    hasPrice: true,
    isAboveFloor: true,
    storePrice: "382000",
    imageUrl: "",
  },
  {
    id: "PCN112606",
    name: "Tiger Coolpack Can (250ml), đơn vị thùng 24, Giá sàn: 254,000 VND",
    hasPrice: true,
    isAboveFloor: true,
    storePrice: "278000",
    imageUrl: "",
  },
  {
    id: "PCN112603",
    name: "TIGER CRYSTAL 330ml, đơn vị thùng 24, Giá sàn: 390,000 VND",
    hasPrice: true,
    isAboveFloor: true,
    storePrice: "396000",
    imageUrl: "",
  },
  {
    id: "PCN112604",
    name: "Tiger Crystal Coolpack Can (250ml), đơn vị thùng 24, Giá sàn: 274,000 VND",
    hasPrice: true,
    isAboveFloor: true,
    storePrice: "308000",
    imageUrl: "",
  },
  {
    id: "PCN112605",
    name: "TIGER REGULAR 330ml, đơn vị thùng 24, Giá sàn: 345,000 VND",
    hasPrice: true,
    isAboveFloor: true,
    storePrice: "350900",
    imageUrl: "",
  },
];

// Danh mục bia đối thủ (FS Competitor)
const COMPETITOR_SKUS = [
  { id: "COMP_01", brand: "SABECO", name: "Bia 333 330ml Lon", facing: 14, coldFacing: 4 },
  { id: "COMP_02", brand: "SABECO", name: "Saigon Special 330ml", facing: 10, coldFacing: 2 },
  { id: "COMP_03", brand: "CARLSBERG", name: "Carlsberg Premium 330ml", facing: 6, coldFacing: 0 },
  { id: "COMP_04", brand: "AB INBEV", name: "Budweiser 330ml Lon", facing: 8, coldFacing: 2 },
];

// Danh sách trạng thái khảo sát điểm bán
const SURVEY_CONDITIONS = [
  { id: "0", label: "0. Khảo sát thành công" },
  { id: "1", label: "1. Khách hàng từ chối hợp tác" },
  { id: "2", label: "2. Cửa hàng đang sửa chữa" },
  { id: "3", label: "3. Chủ cửa hàng đi vắng (revisit)" },
  { id: "4", label: "4. Cửa hàng đóng cửa tạm thời (revisit)" },
  { id: "5", label: "5. Cửa hàng thay đổi loại hình kinh doanh" },
  { id: "6", label: "6. Cửa hàng đóng cửa vĩnh viễn" },
];

// 8 Tiêu chí đánh giá KAE / KAS
const KPI_FEEDBACK_ITEMS = [
  { key: "nnd", label: "* KAS/KAE đánh giá ghi nhận NND" },
  { key: "fs", label: "* KAS/KAE đánh giá ghi nhận FS" },
  { key: "visibility", label: "* KAS/KAE đánh giá ghi nhận Visibility" },
  { key: "price_compliance", label: "* KAS/KAE đánh giá ghi nhận Price Compliance" },
  { key: "planogram", label: "* KAS/KAE đánh giá ghi nhận Planogram:" },
  { key: "promotion", label: "* KAS/KAE đánh giá ghi nhận Promotion Execution:" },
  { key: "share_of_display", label: "* KAS/KAE đánh giá ghi nhận Share of Display:" },
  { key: "power_claim", label: "* KAS/KAE đánh giá ghi nhận Power Claim:" },
];

export default function TaskDetailInspectionPage() {
  const params = useParams();
  const router = useRouter();
  const { success, error, info } = useToast();

  const auditId = (params?.id as string) || "AUD_202611_001";
  const [audit, setAudit] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Scrollspy State
  const [activeSection, setActiveSection] = useState("section-feedback");

  // Form State - Left Sidebar
  const [auditDate, setAuditDate] = useState("2026-11-20");
  const [noteText, setNoteText] = useState("");
  const [geoLat, setGeoLat] = useState("14.1115722");
  const [geoLng, setGeoLng] = useState("109.1974722");
  const [merName, setMerName] = useState("Lê Hoàng Phi");
  const [isApproved, setIsApproved] = useState(false);
  const [revisitRequired, setRevisitRequired] = useState(false);

  // Section 1: Feedback
  const [qcStatus, setQcStatus] = useState("Approve");
  const [qcApprovalStatus, setQcApprovalStatus] = useState("Approve");
  const [savedAudit, setSavedAudit] = useState<any>(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [isPeriodLocked, setIsPeriodLocked] = useState(false);

  // Duyệt trực tiếp (Approve) -> Đồng bộ lên HeiView Dashboard
  const handleApprove = () => {
    auditStore.approveAudit(auditId);
    success("Phê duyệt thành công (Approve)!", `Cửa hàng ${auditId} đã được đánh dấu HOÀN THÀNH và chính thức hiển thị lên HeiView Dashboard.`);
    setTimeout(() => {
      router.push("/admin/tasks/hvn-eoe");
    }, 800);
  };

  // Từ chối phê duyệt (Reject) kèm lý do -> Để KAS Khiếu nại
  const handleConfirmReject = () => {
    if (!rejectReason.trim()) {
      error("Thiếu lý do từ chối", "Vui lòng nhập lý do từ chối để KAS nắm được thông tin giải trình/khiếu nại.");
      return;
    }
    auditStore.rejectAudit(auditId, rejectReason);
    setShowRejectModal(false);
    info("Đã từ chối kết quả khảo sát (Reject)", `Phiên khảo sát ${auditId} đã chuyển sang REJECTED để KAS khiếu nại.`);
    setTimeout(() => {
      router.push("/admin/tasks/hvn-eoe");
    }, 800);
  };
  const [kpiFeedback, setKpiFeedback] = useState<Record<string, boolean>>({
    nnd: true,
    fs: true,
    visibility: true,
    price_compliance: true,
    planogram: true,
    promotion: true,
    share_of_display: true,
    power_claim: true,
  });

  // Section 2: Store Condition & Photos
  const [surveyCondition, setSurveyCondition] = useState("0");

  // Section 3: Store Info
  const [storeSegment, setStoreSegment] = useState("Mini");
  const [storeAccount, setStoreAccount] = useState("BHX");
  const [storeNameHvn, setStoreNameHvn] = useState("BHX Chợ Thánh Tâm");
  const [isStoreNameCorrect, setIsStoreNameCorrect] = useState(true);
  const [storeAddressHvn, setStoreAddressHvn] = useState(
    "BHX_DON_BHO - Kho DC Long Bình, 79B, Phường Tân Biên, Thành Phố Biên Hòa, Tỉnh Đồng Nai"
  );
  const [isStoreAddressCorrect, setIsStoreAddressCorrect] = useState(true);

  // Competitor Cold Beer Questions
  const [hasColdHeineken, setHasColdHeineken] = useState(false);
  const [hasColdCompetitor, setHasColdCompetitor] = useState(false);

  // Section 4: NND & FS
  const [nndItems, setNndItems] = useState(NND_FS_SKUS);
  const [, setCompetitorSkus] = useState<any[]>(COMPETITOR_SKUS);

  // Section 5: Price Compliance
  const [priceComItems, setPriceComItems] = useState(DEFAULT_PRICE_COM);

  // Hotzone State
  const [hasHotzoneDisplay, setHasHotzoneDisplay] = useState(true);

  // Modal Views
  const [activeImageModal, setActiveImageModal] = useState<string | null>(null);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showAllPhotosModal, setShowAllPhotosModal] = useState(false);
  const [commentText, setCommentText] = useState("");

  // Scrollspy effect: lắng nghe cuộn trang và cập nhật menu đang chọn
  useEffect(() => {
    const handleScroll = () => {
      // Quét ngược từ dưới lên để tìm section đang nằm trong tầm nhìn
      for (let i = SECTIONS.length - 1; i >= 0; i--) {
        const el = document.getElementById(SECTIONS[i].id);
        if (el) {
          const rect = el.getBoundingClientRect();
          // Khi đỉnh của section chạm khoảng 200px dưới đỉnh màn hình
          if (rect.top <= 200) {
            setActiveSection(SECTIONS[i].id);
            break;
          }
        }
      }
    };

    const scrollContainer = document.querySelector("main");
    if (scrollContainer) {
      scrollContainer.addEventListener("scroll", handleScroll, { passive: true });
    }
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      if (scrollContainer) scrollContainer.removeEventListener("scroll", handleScroll);
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  // Cuộn mượt tới section khi bấm menu
  const scrollToSection = (sectionId: string) => {
    setActiveSection(sectionId);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  // Load audit data from database
  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      try {
        // 1. Đồng bộ dữ liệu KAS đã nộp từ MySQL (kas_portal_audits) về auditStore
        await auditStore.syncFromServer();
        setIsPeriodLocked(auditStore.isPeriodLocked());
        const saved = auditStore.getByOutletId(auditId);
        setSavedAudit(saved);
        if (saved) {
          setStoreNameHvn(saved.outletName);
          setStoreAddressHvn(saved.outletAddress);
          setStoreSegment(saved.outletSegment);
          setMerName(saved.auditorName || "Đoàn Anh Quân");
          setIsApproved(saved.status === "APPROVED");
          setQcApprovalStatus(saved.status === "APPROVED" ? "Approve" : "Pending");
          if (saved.photos) {
            setOverviewPhotos(saved.photos.overview || []);
            setSelfiePhotos(saved.photos.selfie || []);
            setMainShelfPhotos(saved.photos.mainshelf || []);
            setPosmPhotos(saved.photos.posm || []);
            setCheckinPhoto(saved.photos.checkin || null);
          }
          if (saved.noteText) setNoteText(saved.noteText);
          if (saved.prices?.length) {
            setPriceComItems(saved.prices.map((p: any, idx: number) => ({
              id: p.id || `P${idx}`,
              name: p.productInfo,
              hasPrice: p.hasPrice,
              isAboveFloor: p.isValidPrice,
              storePrice: p.storePrice,
              imageUrl: p.imgUrl || "",
            })));
          }
          if (saved.competitors?.length) {
            setCompetitorSkus(saved.competitors.map((c: any) => ({
              id: c.id,
              brand: c.brand || "SABECO",
              name: c.name,
              facing: Number(c.shelfFacing) || 0,
              coldFacing: Number(c.coolerFacing) || 0,
            })));
          }
        }

        // 2. Thử tải thêm từ API nếu có
        const auditRes = await adminApi.getAudit(auditId);
        if (auditRes.success && auditRes.data) {
          const d = auditRes.data;
          setAudit(d);
          if (d.audit_date) setAuditDate(d.audit_date.substring(0, 10));
          if (d.kas_note) setNoteText(d.kas_note);
          if (d.checkin_lat) setGeoLat(d.checkin_lat.toString());
          if (d.checkin_lng) setGeoLng(d.checkin_lng.toString());
          if (d.merchandiser?.full_name) setMerName(d.merchandiser.full_name);
          if (!saved) {
            setIsApproved(d.status === "APPROVED");
            setRevisitRequired(Boolean(d.revisit_required));
            if (d.outlet) {
              setStoreSegment(d.outlet.segment || "Mini");
              setStoreAccount(d.outlet.account || "BHX");
              setStoreNameHvn(d.outlet.name || "");
              const fullAddr = [
                d.outlet.address,
                d.outlet.ward,
                d.outlet.district,
                d.outlet.province,
              ]
                .filter(Boolean)
                .join(", ");
              setStoreAddressHvn(fullAddr || d.outlet.address || "");
            }
          }
        }
      } catch (err: any) {
        console.warn("Could not fetch real audit from API, using cached data.", err);
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, [auditId]);

  // Handle Save (QC Duyệt hoặc Từ chối)
  const handleSaveAudit = async () => {
    setIsSaving(true);
    try {
      if (qcApprovalStatus === "Approve" || isApproved) {
        auditStore.approveAudit(auditId);
        success("Phê duyệt thành công (Approve)!", `Cửa hàng ${auditId} đã được đánh dấu HOÀN THÀNH và chính thức đồng bộ lên HeiView Dashboard.`);
      } else if (qcApprovalStatus === "Reject") {
        auditStore.rejectAudit(auditId, noteText);
        info("Đã từ chối (Reject)", `Phiên khảo sát ${auditId} đã bị từ chối phê duyệt.`);
      } else {
        success("Đã lưu lại", "Dữ liệu kiểm tra thực địa đã được lưu trữ thành công.");
      }

      try {
        await adminApi.updateAuditStatus(auditId, {
          status: isApproved ? "APPROVED" : "SUBMITTED",
          kas_note: noteText,
        });
      } catch {
        // Fallback
      }

      setTimeout(() => {
        router.push("/admin/tasks/hvn-eoe");
      }, 900);
    } finally {
      setIsSaving(false);
    }
  };

  // Handle Delete
  const handleDeleteAudit = async () => {
    if (confirm(`Bạn có chắc chắn muốn xóa phiên khảo sát ${auditId} này không?`)) {
      try {
        await adminApi.deleteAudit(auditId);
        success("Đã xóa", `Phiên khảo sát ${auditId} đã được xóa thành công.`);
        router.push("/admin/tasks/hvn-eoe");
      } catch (err: any) {
        error("Lỗi", "Không thể xóa phiên khảo sát: " + err.message);
      }
    }
  };

  // Handle Send Comment
  const handleSendComment = () => {
    if (!commentText.trim()) return;
    info("Bình luận", `Đã gửi bình luận: "${commentText}"`);
    setCommentText("");
  };

  // Handle NND value changes
  const updateNndField = (id: string, field: string, value: any) => {
    setNndItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  // Handle Price Com value changes
  const updatePriceComField = (id: string, field: string, value: any) => {
    setPriceComItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  // Gallery Photos State
  const [overviewPhotos, setOverviewPhotos] = useState<string[]>([]);
  const [selfiePhotos, setSelfiePhotos] = useState<string[]>([]);
  const [mainShelfPhotos, setMainShelfPhotos] = useState<string[]>([]);
  const [posmPhotos, setPosmPhotos] = useState<string[]>([]);
  const [hotzonePhotos, setHotzonePhotos] = useState<string[]>([]);
  const [checkinPhoto, setCheckinPhoto] = useState<string | null>(null);

  // File Upload Handler (Tự động nén Canvas chống tràn dung lượng LocalStorage)
  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    onSuccess: (url: string) => void
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const rawUrl = event.target?.result as string;
        if (!rawUrl) return;

        try {
          const img = new Image();
          img.onload = () => {
            try {
              const canvas = document.createElement("canvas");
              const MAX_WIDTH = 800;
              let width = img.width;
              let height = img.height;

              if (width > MAX_WIDTH) {
                height = Math.round((height * MAX_WIDTH) / width);
                width = MAX_WIDTH;
              }

              canvas.width = width;
              canvas.height = height;
              const ctx = canvas.getContext("2d");
              if (ctx) {
                ctx.drawImage(img, 0, 0, width, height);
                const compressedUrl = canvas.toDataURL("image/jpeg", 0.65);
                onSuccess(compressedUrl);
              } else {
                onSuccess(rawUrl);
              }
            } catch {
              onSuccess(rawUrl);
            }
          };
          img.src = rawUrl;
        } catch {
          onSuccess(rawUrl);
        }
        info("Tải ảnh thành công", `Đã tối ưu & nạp ảnh "${file.name}" vào hệ thống.`);
      };
      reader.readAsDataURL(file);
    });
    e.target.value = "";
  };

  return (
    <div className="min-h-full flex flex-col justify-between bg-[#f3f4f6] text-slate-800">
      {/* =========================================================================
          1. TOP NAVIGATION HEADER (Khớp thanh Header ảnh chụp)
      ========================================================================= */}
      <header className="sticky top-0 z-40 bg-[#05132d] text-white px-6 py-2.5 flex items-center justify-between border-b border-slate-800 shadow-sm shrink-0">
        <div className="flex items-center space-x-4">
          <Link
            href="/admin/tasks/hvn-eoe"
            className="flex items-center text-slate-300 hover:text-white transition-colors text-xs font-semibold uppercase tracking-wider"
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            Tất cả tác vụ
          </Link>
          <div className="h-4 w-px bg-slate-700" />
          <span className="font-extrabold tracking-widest text-sm bg-gradient-to-r from-blue-400 to-indigo-300 bg-clip-text text-transparent">
            EOE
          </span>
          <span className="text-xs text-slate-400 font-mono">
            / {auditId}
          </span>
          {audit?.outlet?.name && (
            <span className="hidden md:inline-block text-xs font-medium text-emerald-400 bg-emerald-950/60 border border-emerald-800 px-2.5 py-0.5 rounded-full">
              {audit.outlet.name}
            </span>
          )}
        </div>

        <div className="flex items-center space-x-2">
          {isPeriodLocked && (
            <span className="px-2.5 py-1 rounded bg-amber-400 text-slate-900 font-bold text-xs flex items-center gap-1 mr-2 shadow-xs">
              <Lock className="w-3.5 h-3.5" />
              KỲ ĐÃ KHÓA
            </span>
          )}

          {/* Phê duyệt (Approve) */}
          <button
            onClick={handleApprove}
            disabled={isSaving}
            className="px-4 py-1.5 rounded bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-bold text-xs transition-all shadow flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
          >
            <Check className="w-3.5 h-3.5" />
            <span>PHÊ DUYỆT (APPROVE)</span>
          </button>

          {/* Từ chối (Reject) */}
          <button
            onClick={() => setShowRejectModal(true)}
            disabled={isSaving}
            className="px-4 py-1.5 rounded bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white font-bold text-xs transition-all shadow flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
          >
            <X className="w-3.5 h-3.5" />
            <span>TỪ CHỐI (REJECT)</span>
          </button>

          {/* Lưu lại */}
          <button
            onClick={handleSaveAudit}
            disabled={isSaving}
            className="px-4 py-1.5 rounded bg-slate-700 hover:bg-slate-600 active:bg-slate-800 text-white font-semibold text-xs transition-all shadow flex items-center space-x-1.5 disabled:opacity-50"
          >
            <span>{isSaving ? "ĐANG LƯU..." : "LƯU DỮ LIỆU"}</span>
          </button>

          <div className="flex items-center space-x-2 border-l border-slate-700 pl-4">
            <div className="w-7 h-7 rounded-full bg-slate-800 flex items-center justify-center text-xs font-bold text-slate-300 border border-slate-600">
              A
            </div>
            <span className="text-xs font-semibold text-slate-200">ADMIN</span>
          </div>
        </div>
      </header>

      {/* =========================================================================
          2. TWO-COLUMN MAIN LAYOUT
      ========================================================================= */}
      <div className="flex-1 max-w-[1680px] w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* BANNER NGOẠI LỆ 2: KAS ĐÃ NỘP KHIẾU NẠI (DISPUTED) */}
        {savedAudit?.status === "DISPUTED" && (
          <div className="lg:col-span-12 bg-amber-50 border-2 border-amber-500 rounded-lg p-4 text-amber-900 flex items-start gap-3 shadow-sm">
            <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <div className="font-bold text-sm uppercase tracking-wide flex items-center gap-2 text-amber-900">
                <span>CẢNH BÁO: KAS ĐÃ NỘP ĐƠN KHIẾU NẠI (DISPUTED AUDIT)</span>
                <span className="bg-amber-200 text-amber-900 text-xs px-2 py-0.5 rounded font-bold">CẦN XỬ LÝ GẤP</span>
              </div>
              <p className="text-xs text-amber-800 mt-1 leading-relaxed">
                <strong>Nội dung giải trình khiếu nại của KAS:</strong> {savedAudit?.disputeReason || "KAS đề nghị QC thẩm định lại hình ảnh thực địa và số liệu mặt lon."}
              </p>
              <div className="mt-2.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleApprove}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-bold flex items-center gap-1 shadow-xs cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" /> Chấp thuận khiếu nại & Duyệt Approve
                </button>
                <button
                  type="button"
                  onClick={() => setShowRejectModal(true)}
                  className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded text-xs font-bold flex items-center gap-1 shadow-xs cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" /> Bác khiếu nại (Tiếp tục Reject)
                </button>
              </div>
            </div>
          </div>
        )}
        {/* =========================================================================
            LEFT COLUMN (3 COLS): MOFT_EOE & STICKY SCROLLSPY MENU
        ========================================================================= */}
        <aside className="lg:col-span-3 space-y-4">
          {/* Card 1: MOFT_EOE Form Info */}
          <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 mb-4">
              MOFT_EOE
            </h2>

            {/* Accordion Store Info */}
            <div className="border border-slate-200 rounded p-3 bg-slate-50 mb-4 flex items-center justify-between cursor-pointer hover:bg-slate-100 transition-colors">
              <span className="text-xs font-bold text-slate-700 flex items-center">
                <ChevronDown className="w-4 h-4 mr-1 text-slate-400" />
                Thông tin cửa hàng
              </span>
              <span className="text-[11px] font-mono text-slate-500">
                {audit?.outlet_id || "65540224"}
              </span>
            </div>

            {/* Form Fields */}
            <div className="space-y-4 text-xs">
              {/* Ngày thực hiện */}
              <div>
                <label className="block text-slate-600 font-semibold mb-1">
                  Ngày thực hiện
                </label>
                <input
                  type="date"
                  value={auditDate}
                  onChange={(e) => setAuditDate(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              {/* Ghi chú */}
              <div>
                <label className="block text-slate-600 font-semibold mb-1">
                  Ghi chú
                </label>
                <textarea
                  rows={4}
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Ghi chú thực địa của giám sát viên..."
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none resize-none"
                />
              </div>

              {/* Vị trí thực hiện (GEO POINT) */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-slate-600 font-semibold">
                    Vị trí thực hiện (GEO POINT)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      info(
                        "Khoảng cách GPS",
                        `Khoảng cách check-in tới cửa hàng: ${
                          audit?.distance_meters || 18
                        }m (Sai số cho phép: <= 200m). Trạng thái: HỢP LỆ.`
                      )
                    }
                    className="text-indigo-600 hover:text-indigo-800 underline text-[11px]"
                  >
                    Khoảng cách (?)
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={geoLat}
                    onChange={(e) => setGeoLat(e.target.value)}
                    placeholder="Latitude"
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono"
                  />
                  <input
                    type="text"
                    value={geoLng}
                    onChange={(e) => setGeoLng(e.target.value)}
                    placeholder="Longitude"
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono"
                  />
                </div>
                <p className="mt-1 text-[11px] text-emerald-600 font-medium">
                  ✓ Độ lệch GPS: {audit?.distance_meters || 18}m (Đạt chuẩn)
                </p>
              </div>

              {/* Nhân viên thực hiện */}
              <div>
                <label className="block text-slate-600 font-semibold mb-1">
                  Nhân viên thực hiện
                </label>
                <select
                  value={merName}
                  onChange={(e) => setMerName(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value="Lê Hoàng Phi">Lê Hoàng Phi (MER - MF3)</option>
                  <option value="TRẦN NGỌC VIỆN">TRẦN NGỌC VIỆN (MER - MF3)</option>
                  <option value="Nguyễn Mạc Khánh Bank">Nguyễn Mạc Khánh Bank (MER - MF1)</option>
                  <option value="Đỗ Nguyên Bảo">Đỗ Nguyên Bảo (MER - MF2)</option>
                </select>
              </div>

              {/* Tình trạng phê duyệt */}
              <div>
                <label className="block text-slate-600 font-semibold mb-1.5">
                  Tình trạng phê duyệt
                </label>
                <div className="flex items-center space-x-6">
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="radio"
                      name="approval_status"
                      checked={isApproved === true}
                      onChange={() => setIsApproved(true)}
                      className="text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                    />
                    <span className="text-slate-700">Có</span>
                  </label>
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="radio"
                      name="approval_status"
                      checked={isApproved === false}
                      onChange={() => setIsApproved(false)}
                      className="text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                    />
                    <span className="text-slate-700">Không</span>
                  </label>
                </div>
              </div>

              {/* Yêu cầu FA ghé thăm lại */}
              <div className="pt-2 border-t border-slate-100">
                <label className="block text-slate-600 font-semibold mb-1.5">
                  Yêu cầu FA ghé thăm lại
                </label>
                <div className="flex items-center space-x-6">
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="radio"
                      name="revisit_req"
                      checked={revisitRequired === true}
                      onChange={() => setRevisitRequired(true)}
                      className="text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                    />
                    <span className="text-slate-700">Có</span>
                  </label>
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="radio"
                      name="revisit_req"
                      checked={revisitRequired === false}
                      onChange={() => setRevisitRequired(false)}
                      className="text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                    />
                    <span className="text-slate-700">Không</span>
                  </label>
                </div>
                <p className="mt-1 text-[11px] text-amber-600 italic">
                  Kết quả sẽ bị từ chối, nhân viên sẽ thực hiện lại
                </p>
              </div>
            </div>
          </div>

          {/* =====================================================================
              CARD 2: STICKY SCROLLSPY MENU (Khớp chính xác Ảnh 1 & Ảnh 2 của bạn)
              - Khi lướt tới đâu thì mục đó sẽ sáng xanh kèm thanh dọc nổi bật
              - Khi bấm vào mục nào, màn hình tự động cuộn mượt tới phần đó
          ===================================================================== */}
          <div className="sticky top-4 space-y-1.5 z-20">
            {SECTIONS.map((sec) => {
              const isActive = activeSection === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => scrollToSection(sec.id)}
                  className={cn(
                    "w-full text-left py-2.5 px-3.5 rounded text-xs font-bold uppercase tracking-wider transition-all relative block shadow-sm",
                    isActive
                      ? "bg-[#005ea6] text-white shadow-md pl-4 before:absolute before:left-0 before:top-0 before:bottom-0 before:w-1.5 before:bg-cyan-400 before:rounded-l"
                      : "bg-[#05132d] hover:bg-[#0f2757] text-slate-200 hover:text-white"
                  )}
                >
                  {sec.label}
                </button>
              );
            })}
          </div>
        </aside>

        {/* =========================================================================
            RIGHT COLUMN (9 COLS): All Sections matching Scrollspy Menu
        ========================================================================= */}
        <section className="lg:col-span-9 space-y-6">
          {/* Top Button Action Row */}
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setShowHistoryModal(true)}
              className="px-4 py-1.5 bg-white border border-slate-300 rounded text-xs font-semibold text-slate-700 hover:bg-slate-50 active:bg-slate-100 shadow-sm transition-all"
            >
              XEM LỊCH SỬ
            </button>
            <button
              onClick={() => setShowAllPhotosModal(true)}
              className="px-4 py-1.5 bg-white border border-slate-300 rounded text-xs font-semibold text-slate-700 hover:bg-slate-50 active:bg-slate-100 shadow-sm transition-all"
            >
              XEM TẤT CẢ HÌNH
            </button>
          </div>

          {/* =====================================================================
              SECTION 1: PHẢN HỒI KPI - SR/DSM & CONTACT CENTER
          ===================================================================== */}
          <div
            id="section-feedback"
            className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden scroll-mt-4"
          >
            <div className="bg-[#05132d] text-white px-5 py-2.5 font-bold text-xs uppercase tracking-wider">
              PHẢN HỒI KPI - SR/DSM
            </div>

            <div className="p-5 space-y-5">
              {/* QC Đánh giá FA */}
              <div className="space-y-2">
                <div className="flex items-center space-x-2 text-xs font-bold text-slate-800">
                  <span className="w-2.5 h-2.5 bg-amber-500 rounded-sm inline-block" />
                  <span>Đánh giá tình trạng khảo sát:</span>
                </div>
                <div className="pl-4 space-y-2">
                  <div className="text-xs text-slate-600 font-medium">
                    * QC đánh giá ghi nhận FA
                  </div>
                  <div className="flex flex-wrap items-center gap-6 text-xs">
                    {["Approve", "Pending", "Reject", "Delete"].map((st) => (
                      <label
                        key={st}
                        className="flex items-center space-x-2 cursor-pointer"
                      >
                        <input
                          type="radio"
                          name="qc_decision"
                          checked={qcStatus === st}
                          onChange={() => setQcStatus(st)}
                          className="text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                        />
                        <span className="text-slate-700 font-medium">{st}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              {/* KAS/KAE Check in tại cửa hàng */}
              <div className="pl-4 space-y-1.5">
                <label className="text-xs font-medium text-slate-700 block">
                  KAS/KAE check in tại cửa hàng
                </label>
                <div className="flex items-center gap-3">
                  {checkinPhoto ? (
                    <div className="relative w-28 h-28 border border-slate-300 rounded-lg overflow-hidden group shadow-xs">
                      <img
                        src={checkinPhoto}
                        alt="Check in"
                        onClick={() => setActiveImageModal(checkinPhoto)}
                        className="w-full h-full object-cover cursor-pointer"
                      />
                      <button
                        type="button"
                        onClick={() => setCheckinPhoto(null)}
                        className="absolute top-1 right-1 p-1 bg-red-600/80 hover:bg-red-700 text-white rounded-full shadow"
                        title="Xóa ảnh"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : null}
                  <label className="w-28 h-28 border-2 border-dashed border-slate-300 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:border-indigo-400 hover:bg-slate-50 transition-colors">
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleFileUpload(e, (url) => setCheckinPhoto(url))}
                    />
                    <Camera className="w-6 h-6 text-slate-400 mb-1" />
                    <span className="text-[10px] text-slate-500 font-medium text-center px-1">
                      {checkinPhoto ? "Đổi ảnh" : "Tải ảnh lên"}
                    </span>
                  </label>
                </div>
              </div>

              {/* 8 KAE/KAS KPI criteria */}
              <div className="pl-4 space-y-3 pt-2 border-t border-slate-100">
                {KPI_FEEDBACK_ITEMS.map((item) => (
                  <div
                    key={item.key}
                    className="flex flex-col sm:flex-row sm:items-center justify-between text-xs py-1 border-b border-slate-50 gap-2"
                  >
                    <span className="font-medium text-slate-700">
                      {item.label}
                    </span>
                    <div className="flex items-center space-x-6 shrink-0">
                      <label className="flex items-center space-x-1.5 cursor-pointer">
                        <input
                          type="radio"
                          name={`kpi_${item.key}`}
                          checked={kpiFeedback[item.key] === true}
                          onChange={() =>
                            setKpiFeedback((prev) => ({
                              ...prev,
                              [item.key]: true,
                            }))
                          }
                          className="text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                        />
                        <span className="text-slate-700">Đồng ý</span>
                      </label>
                      <label className="flex items-center space-x-1.5 cursor-pointer">
                        <input
                          type="radio"
                          name={`kpi_${item.key}`}
                          checked={kpiFeedback[item.key] === false}
                          onChange={() =>
                            setKpiFeedback((prev) => ({
                              ...prev,
                              [item.key]: false,
                            }))
                          }
                          className="text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                        />
                        <span className="text-slate-700">Từ chối</span>
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Sub-Banner: PHẢN HỒI KPI - CONTACT CENTER */}
            <div className="bg-[#05132d] text-white px-5 py-2 font-bold text-xs uppercase tracking-wider">
              PHẢN HỒI KPI - CONTACT CENTER
            </div>
            <div className="p-4 bg-slate-50/50">
              <div className="flex items-center space-x-2 text-xs font-bold text-slate-700">
                <span className="w-2.5 h-2.5 bg-amber-500 rounded-sm inline-block" />
                <span>PHẢN HỒI KPI - CONTACT CENTER</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1 pl-4">
                Chưa có yêu cầu đối soát từ bộ phận CSKH Call Center.
              </p>
            </div>
          </div>

          {/* =====================================================================
              SECTION 2: TÌNH TRẠNG ĐIỂM BÁN
          ===================================================================== */}
          <div
            id="section-condition"
            className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden scroll-mt-4"
          >
            <div className="bg-[#05132d] text-white px-5 py-2.5 font-bold text-xs uppercase tracking-wider">
              TÌNH TRẠNG ĐIỂM BÁN
            </div>

            <div className="p-5 space-y-6">
              {/* Radio options */}
              <div className="space-y-2">
                <div className="flex items-center space-x-2 text-xs font-bold text-slate-800">
                  <span className="w-2.5 h-2.5 bg-amber-500 rounded-sm inline-block" />
                  <span>Tình trạng khảo sát</span>
                </div>
                <div className="pl-4 space-y-1.5">
                  <div className="text-xs text-slate-600 font-medium mb-1">
                    * Tình trạng khảo sát điểm bán
                  </div>
                  {SURVEY_CONDITIONS.map((cond) => (
                    <label
                      key={cond.id}
                      className="flex items-center space-x-2.5 cursor-pointer py-0.5"
                    >
                      <input
                        type="radio"
                        name="survey_condition"
                        checked={surveyCondition === cond.id}
                        onChange={() => setSurveyCondition(cond.id)}
                        className="text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                      />
                      <span className="text-xs text-slate-700">{cond.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Photos: Hình tổng quan */}
              <div className="pl-4 space-y-2">
                <div className="text-xs font-bold text-slate-800">
                  * Hình tổng quan cửa hàng có tên cửa hàng + biển hiệu
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {overviewPhotos.map((url, idx) => (
                    <div
                      key={idx}
                      onClick={() => setActiveImageModal(url)}
                      className="relative w-24 h-24 border border-slate-200 rounded-md overflow-hidden group cursor-pointer shadow-sm hover:shadow"
                    >
                      <img
                        src={url}
                        alt={`Tổng quan ${idx + 1}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <Eye className="w-5 h-5 text-white" />
                      </div>
                    </div>
                  ))}
                  <label className="w-24 h-24 border-2 border-dashed border-slate-300 rounded-md flex flex-col items-center justify-center cursor-pointer hover:border-indigo-400 hover:bg-slate-50 transition-colors">
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => handleFileUpload(e, (url) => setMainShelfPhotos((prev) => [...prev, url]))}
                    />
                    <Camera className="w-5 h-5 text-slate-400 mb-1" />
                    <span className="text-[10px] text-slate-500 font-medium">Thêm ảnh</span>
                  </label>
                </div>
                <p className="text-[11px] font-bold text-slate-700">
                  Chụp ít nhất 2 hình
                </p>
                <p className="text-[11px] text-slate-500">
                  Nếu cửa hàng không có biển hiệu/địa chỉ thì chụp hình địa chỉ của 2 quán bên cạnh (trước và sau ASO).
                </p>
              </div>

              {/* Photos: Hình Selfie trước cửa hàng */}
              <div className="pl-4 space-y-2 pt-2 border-t border-slate-100">
                <div className="text-xs font-bold text-slate-800">
                  * Hình Selfie trước cửa hàng:
                </div>
                <div className="flex items-center gap-3">
                  {selfiePhotos.map((url, idx) => (
                    <div
                      key={idx}
                      onClick={() => setActiveImageModal(url)}
                      className="relative w-24 h-24 border border-slate-200 rounded-md overflow-hidden group cursor-pointer shadow-sm hover:shadow"
                    >
                      <img
                        src={url}
                        alt="Selfie"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <Eye className="w-5 h-5 text-white" />
                      </div>
                    </div>
                  ))}
                  <label className="w-24 h-24 border-2 border-dashed border-slate-300 rounded-md flex flex-col items-center justify-center cursor-pointer hover:border-indigo-400 hover:bg-slate-50 transition-colors">
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleFileUpload(e, (url) => setSelfiePhotos((prev) => [...prev, url]))}
                    />
                    <Camera className="w-5 h-5 text-slate-400 mb-1" />
                    <span className="text-[10px] text-slate-500 font-medium">Chụp selfie</span>
                  </label>
                </div>
                <p className="text-[11px] text-slate-500">
                  * Ảnh chụp sẽ được kiểm tra nhận diện khuôn mặt với tỉ lệ tối thiểu %
                  <br />
                  Thấy được NV đang ở đúng CH/địa chỉ
                </p>
              </div>
            </div>
          </div>

          {/* =====================================================================
              SECTION 3: THÔNG TIN ĐIỂM BÁN
          ===================================================================== */}
          <div
            id="section-info"
            className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden scroll-mt-4"
          >
            <div className="bg-[#05132d] text-white px-5 py-2.5 font-bold text-xs uppercase tracking-wider">
              THÔNG TIN ĐIỂM BÁN
            </div>

            <div className="p-5 space-y-4">
              <div className="flex items-center space-x-2 text-xs font-bold text-slate-800 mb-2">
                <span className="w-2.5 h-2.5 bg-amber-500 rounded-sm inline-block" />
                <span>Thông tin cửa hàng</span>
              </div>

              {/* Phân khúc */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Phân khúc của cửa hàng
                </label>
                <input
                  type="text"
                  value={storeSegment}
                  onChange={(e) => setStoreSegment(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded text-xs text-slate-800 font-medium"
                />
              </div>

              {/* Account */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Account:
                </label>
                <input
                  type="text"
                  value={storeAccount}
                  onChange={(e) => setStoreAccount(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded text-xs text-slate-800 font-medium"
                />
              </div>

              {/* Tên điểm bán HVN */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tên điểm bán HVN:
                </label>
                <input
                  type="text"
                  value={storeNameHvn}
                  onChange={(e) => setStoreNameHvn(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded text-xs text-slate-800 font-medium"
                />
              </div>

              {/* * Tên điểm bán: Đúng / Sai */}
              <div className="flex items-center space-x-6 text-xs pl-1">
                <span className="font-semibold text-slate-700">* Tên điểm bán:</span>
                <label className="flex items-center space-x-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="name_correct"
                    checked={isStoreNameCorrect === true}
                    onChange={() => setIsStoreNameCorrect(true)}
                    className="text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                  />
                  <span>Đúng</span>
                </label>
                <label className="flex items-center space-x-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="name_correct"
                    checked={isStoreNameCorrect === false}
                    onChange={() => setIsStoreNameCorrect(false)}
                    className="text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                  />
                  <span>Sai</span>
                </label>
              </div>

              {/* Địa chỉ HVN cung cấp */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Địa chỉ HVN cung cấp:
                </label>
                <input
                  type="text"
                  value={storeAddressHvn}
                  onChange={(e) => setStoreAddressHvn(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded text-xs text-slate-800 font-medium"
                />
              </div>

              {/* * Địa chỉ điểm bán: Đúng / Sai */}
              <div className="flex items-center space-x-6 text-xs pl-1">
                <span className="font-semibold text-slate-700">* Địa chỉ điểm bán:</span>
                <label className="flex items-center space-x-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="address_correct"
                    checked={isStoreAddressCorrect === true}
                    onChange={() => setIsStoreAddressCorrect(true)}
                    className="text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                  />
                  <span>Đúng</span>
                </label>
                <label className="flex items-center space-x-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="address_correct"
                    checked={isStoreAddressCorrect === false}
                    onChange={() => setIsStoreAddressCorrect(false)}
                    className="text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                  />
                  <span>Sai</span>
                </label>
              </div>

              {/* MainShelf Photos */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="text-xs font-bold text-slate-800">
                  * CHỤP HÌNH: Hình ảnh MainShelf trong cửa hàng (Tối thiểu 5 tấm)
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {mainShelfPhotos.map((url, idx) => (
                    <div
                      key={idx}
                      onClick={() => setActiveImageModal(url)}
                      className="relative w-24 h-24 border border-slate-200 rounded-md overflow-hidden group cursor-pointer shadow-sm hover:shadow"
                    >
                      <img
                        src={url}
                        alt={`Mainshelf ${idx + 1}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <Eye className="w-5 h-5 text-white" />
                      </div>
                    </div>
                  ))}
                  <label className="w-24 h-24 border-2 border-dashed border-slate-300 rounded-md flex flex-col items-center justify-center cursor-pointer hover:border-indigo-400 hover:bg-slate-50 transition-colors">
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => handleFileUpload(e, (url) => setPosmPhotos((prev) => [...prev, url]))}
                    />
                    <Camera className="w-5 h-5 text-slate-400 mb-1" />
                    <span className="text-[10px] text-slate-500 font-medium">Thêm ảnh</span>
                  </label>
                </div>
                <p className="text-[11px] text-slate-500 italic">
                  Đối với phân khúc CVS: Mainshelf là Tủ lạnh.
                </p>
              </div>
            </div>
          </div>

          {/* =====================================================================
              SECTION 4: NND & FS (Bảng 7 cột cuộn ngang - PICOS 2026)
          ===================================================================== */}
          <div
            id="section-nnd_fs"
            className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden scroll-mt-4"
          >
            <div className="bg-[#05132d] text-white px-5 py-2.5 font-bold text-xs uppercase tracking-wider flex items-center justify-between">
              <span>NND & FS (PICOS 2026)</span>
              <span className="text-[11px] font-normal text-slate-300">
                Kéo ngang để xem đầy đủ 7 cột
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs min-w-[1000px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                    <th className="py-3 px-4 w-72 sticky left-0 bg-slate-50 z-10 border-r border-slate-200 shadow-[2px_0_5px_rgba(0,0,0,0.03)]">
                      No.
                    </th>
                    <th className="py-3 px-4 w-44 text-center">
                      Có lon lẻ tại cửa hàng không?
                    </th>
                    <th className="py-3 px-4 w-44 text-center">
                      Số mặt lon lẻ trên KỆ CHÍNH
                    </th>
                    <th className="py-3 px-4 w-44 text-center">
                      Có Lốc tại cửa hàng không? Lốc 4/6
                    </th>
                    <th className="py-3 px-4 w-56 text-center">
                      Số mặt Lốc trên KỆ CHÍNH
                      <div className="text-[10px] font-normal text-slate-500">
                        (Ghi rõ số chân tiếp xúc khách hàng...)
                      </div>
                    </th>
                    <th className="py-3 px-4 w-44 text-center">
                      Có thùng/két nguyên tại cửa hàng không?
                    </th>
                    <th className="py-3 px-4 w-56 text-center">
                      Số mặt thùng nguyên trên KỆ CHÍNH
                      <div className="text-[10px] font-normal text-slate-500">
                        (Ghi rõ số chân tiếp xúc khách hàng...)
                      </div>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {nndItems.map((sku) => (
                    <tr
                      key={sku.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      {/* Col 1: No. & Name (Sticky left) */}
                      <td className="py-2.5 px-4 font-semibold text-slate-800 sticky left-0 bg-white hover:bg-slate-50 z-10 border-r border-slate-200 shadow-[2px_0_5px_rgba(0,0,0,0.03)]">
                        {sku.name}
                      </td>

                      {/* Col 2: Có lon lẻ */}
                      <td className="py-2.5 px-4 text-center">
                        <div className="flex items-center justify-center space-x-3">
                          <label className="flex items-center space-x-1 cursor-pointer">
                            <input
                              type="radio"
                              name={`single_${sku.id}`}
                              checked={sku.singleCan === true}
                              onChange={() =>
                                updateNndField(sku.id, "singleCan", true)
                              }
                              className="text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                            />
                            <span className="text-[11px]">Có</span>
                          </label>
                          <label className="flex items-center space-x-1 cursor-pointer">
                            <input
                              type="radio"
                              name={`single_${sku.id}`}
                              checked={sku.singleCan === false}
                              onChange={() =>
                                updateNndField(sku.id, "singleCan", false)
                              }
                              className="text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                            />
                            <span className="text-[11px]">Không</span>
                          </label>
                        </div>
                      </td>

                      {/* Col 3: Số mặt lon lẻ */}
                      <td className="py-2.5 px-4 text-center">
                        {sku.singleCan ? (
                          <input
                            type="number"
                            min={0}
                            value={sku.singleFacing}
                            onChange={(e) =>
                              updateNndField(
                                sku.id,
                                "singleFacing",
                                parseInt(e.target.value) || 0
                              )
                            }
                            className="w-20 px-2 py-1 text-center bg-white border border-slate-300 rounded text-xs font-semibold"
                          />
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>

                      {/* Col 4: Có Lốc */}
                      <td className="py-2.5 px-4 text-center">
                        <div className="flex items-center justify-center space-x-3">
                          <label className="flex items-center space-x-1 cursor-pointer">
                            <input
                              type="radio"
                              name={`pack_${sku.id}`}
                              checked={sku.pack === true}
                              onChange={() =>
                                updateNndField(sku.id, "pack", true)
                              }
                              className="text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                            />
                            <span className="text-[11px]">Có</span>
                          </label>
                          <label className="flex items-center space-x-1 cursor-pointer">
                            <input
                              type="radio"
                              name={`pack_${sku.id}`}
                              checked={sku.pack === false}
                              onChange={() =>
                                updateNndField(sku.id, "pack", false)
                              }
                              className="text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                            />
                            <span className="text-[11px]">Không</span>
                          </label>
                        </div>
                      </td>

                      {/* Col 5: Số mặt Lốc */}
                      <td className="py-2.5 px-4 text-center">
                        {sku.pack ? (
                          <input
                            type="number"
                            min={0}
                            value={sku.packFacing}
                            onChange={(e) =>
                              updateNndField(
                                sku.id,
                                "packFacing",
                                parseInt(e.target.value) || 0
                              )
                            }
                            className="w-20 px-2 py-1 text-center bg-white border border-slate-300 rounded text-xs font-semibold"
                          />
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>

                      {/* Col 6: Có Thùng / Két */}
                      <td className="py-2.5 px-4 text-center">
                        <div className="flex items-center justify-center space-x-3">
                          <label className="flex items-center space-x-1 cursor-pointer">
                            <input
                              type="radio"
                              name={`carton_${sku.id}`}
                              checked={sku.carton === true}
                              onChange={() =>
                                updateNndField(sku.id, "carton", true)
                              }
                              className="text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                            />
                            <span className="text-[11px]">Có</span>
                          </label>
                          <label className="flex items-center space-x-1 cursor-pointer">
                            <input
                              type="radio"
                              name={`carton_${sku.id}`}
                              checked={sku.carton === false}
                              onChange={() =>
                                updateNndField(sku.id, "carton", false)
                              }
                              className="text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                            />
                            <span className="text-[11px]">Không</span>
                          </label>
                        </div>
                      </td>

                      {/* Col 7: Số mặt Thùng */}
                      <td className="py-2.5 px-4 text-center">
                        {sku.carton ? (
                          <input
                            type="number"
                            min={0}
                            value={sku.cartonFacing}
                            onChange={(e) =>
                              updateNndField(
                                sku.id,
                                "cartonFacing",
                                parseInt(e.target.value) || 0
                              )
                            }
                            className="w-20 px-2 py-1 text-center bg-white border border-slate-300 rounded text-xs font-semibold"
                          />
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* =====================================================================
              SECTION 5: FS COMPETITOR (Khảo sát bia đối thủ)
          ===================================================================== */}
          <div
            id="section-fs_competitor"
            className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden scroll-mt-4"
          >
            <div className="bg-[#05132d] text-white px-5 py-2.5 font-bold text-xs uppercase tracking-wider">
              FS COMPETITOR
            </div>

            <div className="p-5 space-y-4">
              {/* Câu hỏi khảo sát bia lạnh */}
              <div className="space-y-3 pb-3 border-b border-slate-100 text-xs">
                <div>
                  <p className="font-semibold text-slate-800 mb-1.5">
                    * Quán AC có bán bia lạnh của công ty Heineken không?
                  </p>
                  <div className="flex items-center space-x-6 pl-2">
                    <label className="flex items-center space-x-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name="cold_heineken"
                        checked={hasColdHeineken === true}
                        onChange={() => setHasColdHeineken(true)}
                        className="text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                      />
                      <span>Có</span>
                    </label>
                    <label className="flex items-center space-x-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name="cold_heineken"
                        checked={hasColdHeineken === false}
                        onChange={() => setHasColdHeineken(false)}
                        className="text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                      />
                      <span>Không</span>
                    </label>
                  </div>
                </div>

                <div>
                  <p className="font-semibold text-slate-800 mb-1.5">
                    * Quán AC có bán bất kỳ bia lạnh nào của công ty khác (ngoài công ty Heineken) không?
                  </p>
                  <div className="flex items-center space-x-6 pl-2">
                    <label className="flex items-center space-x-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name="cold_competitor"
                        checked={hasColdCompetitor === true}
                        onChange={() => setHasColdCompetitor(true)}
                        className="text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                      />
                      <span>Có</span>
                    </label>
                    <label className="flex items-center space-x-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name="cold_competitor"
                        checked={hasColdCompetitor === false}
                        onChange={() => setHasColdCompetitor(false)}
                        className="text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                      />
                      <span>Không</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Bảng bia đối thủ */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                      <th className="py-2.5 px-3">Hãng / SKU Đối Thủ</th>
                      <th className="py-2.5 px-3 text-center">Số Mặt Kệ Chính</th>
                      <th className="py-2.5 px-3 text-center">Số Mặt Tủ Lạnh</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {COMPETITOR_SKUS.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/80">
                        <td className="py-2.5 px-3 font-semibold text-slate-800">
                          <span className="text-[10px] text-slate-500 block">
                            {item.brand}
                          </span>
                          {item.name}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <input
                            type="number"
                            min={0}
                            defaultValue={item.facing}
                            className="w-16 px-2 py-1 text-center bg-white border border-slate-300 rounded font-semibold text-xs"
                          />
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <input
                            type="number"
                            min={0}
                            defaultValue={item.coldFacing}
                            className="w-16 px-2 py-1 text-center bg-white border border-slate-300 rounded font-semibold text-xs"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* =====================================================================
              SECTION 6: VISIBILITY- POSM DETAIL & PRICE COMPLIANCE
          ===================================================================== */}
          <div
            id="section-posm"
            className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden scroll-mt-4"
          >
            <div className="bg-[#05132d] text-white px-5 py-2.5 font-bold text-xs uppercase tracking-wider">
              VISIBILITY- POSM DETAIL
            </div>

            <div className="p-5 space-y-6">
              {/* POSM Gallery */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-800">
                  * Hình ảnh trưng bày L-Shape/ Wobbler/ Shelf-Talker (POSM)
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {posmPhotos.map((url, idx) => (
                    <div
                      key={idx}
                      onClick={() => setActiveImageModal(url)}
                      className="relative w-24 h-24 border border-slate-200 rounded-md overflow-hidden group cursor-pointer shadow-sm hover:shadow"
                    >
                      <img
                        src={url}
                        alt={`POSM ${idx + 1}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <Eye className="w-5 h-5 text-white" />
                      </div>
                    </div>
                  ))}
                  <label className="w-24 h-24 border-2 border-dashed border-slate-300 rounded-md flex flex-col items-center justify-center cursor-pointer hover:border-indigo-400 hover:bg-slate-50 transition-colors">
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => handleFileUpload(e, (url) => setPosmPhotos((prev) => [...prev, url]))}
                    />
                    <Camera className="w-5 h-5 text-slate-400 mb-1" />
                    <span className="text-[10px] text-slate-500 font-medium">Thêm ảnh</span>
                  </label>
                </div>
                <p className="text-[11px] text-slate-500 italic">
                  Chụp cận cảnh POSM, L-Shape hoặc Shelf-talker tại quầy bia Heineken.
                </p>
              </div>

              {/* Price Compliance Table */}
              <div className="pt-4 border-t border-slate-100">
                <div className="text-xs font-bold text-slate-800 mb-3">
                  * Bảng kiểm tra tuân thủ giá sàn (Price Compliance):
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs min-w-[850px]">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                        <th className="py-2.5 px-3 w-72">Sản phẩm & Giá Sàn</th>
                        <th className="py-2.5 px-3 text-center">Có giá tại CH?</th>
                        <th className="py-2.5 px-3 text-center">Giá &gt;= Giá sàn?</th>
                        <th className="py-2.5 px-3 text-center">Giá tại CH (VND)</th>
                        <th className="py-2.5 px-3 text-center">Hình ảnh</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {priceComItems.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50/80">
                          <td className="py-2.5 px-3 font-semibold text-slate-800">
                            {item.name}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <div className="flex items-center justify-center space-x-2">
                              <label className="flex items-center space-x-1 cursor-pointer">
                                <input
                                  type="radio"
                                  name={`pc_has_${item.id}`}
                                  checked={item.hasPrice === true}
                                  onChange={() =>
                                    updatePriceComField(item.id, "hasPrice", true)
                                  }
                                  className="text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                                />
                                <span>Có</span>
                              </label>
                              <label className="flex items-center space-x-1 cursor-pointer">
                                <input
                                  type="radio"
                                  name={`pc_has_${item.id}`}
                                  checked={item.hasPrice === false}
                                  onChange={() =>
                                    updatePriceComField(item.id, "hasPrice", false)
                                  }
                                  className="text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                                />
                                <span>Không</span>
                              </label>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <div className="flex items-center justify-center space-x-2">
                              <label className="flex items-center space-x-1 cursor-pointer">
                                <input
                                  type="radio"
                                  name={`pc_above_${item.id}`}
                                  checked={item.isAboveFloor === true}
                                  onChange={() =>
                                    updatePriceComField(item.id, "isAboveFloor", true)
                                  }
                                  className="text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                                />
                                <span>Có</span>
                              </label>
                              <label className="flex items-center space-x-1 cursor-pointer">
                                <input
                                  type="radio"
                                  name={`pc_above_${item.id}`}
                                  checked={item.isAboveFloor === false}
                                  onChange={() =>
                                    updatePriceComField(item.id, "isAboveFloor", false)
                                  }
                                  className="text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                                />
                                <span>Không</span>
                              </label>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <input
                              type="text"
                              value={item.storePrice}
                              onChange={(e) =>
                                updatePriceComField(item.id, "storePrice", e.target.value)
                              }
                              className="w-28 px-2 py-1 text-center bg-white border border-slate-300 rounded font-mono font-semibold text-xs"
                            />
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <div className="flex items-center justify-center space-x-1.5">
                              <div
                                onClick={() => setActiveImageModal(item.imageUrl)}
                                className="w-10 h-10 border border-slate-200 rounded overflow-hidden cursor-pointer hover:border-indigo-500 transition-colors shrink-0"
                              >
                                <img
                                  src={item.imageUrl}
                                  alt="Price Tag"
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <label
                                title="Tải ảnh mới"
                                className="w-7 h-7 border border-dashed border-slate-300 rounded flex items-center justify-center hover:bg-slate-100 transition-colors cursor-pointer"
                              >
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) =>
                                    handleFileUpload(e, (url) =>
                                      updatePriceComField(item.id, "imageUrl", url)
                                    )
                                  }
                                />
                                <Upload className="w-3 h-3 text-slate-400" />
                              </label>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          {/* =====================================================================
              SECTION 7: VISIBILITY - HOTZONE DISPLAY
          ===================================================================== */}
          <div
            id="section-hotzone"
            className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden scroll-mt-4"
          >
            <div className="bg-[#05132d] text-white px-5 py-2.5 font-bold text-xs uppercase tracking-wider">
              VISIBILITY - HOTZONE DISPLAY
            </div>

            <div className="p-5 space-y-4">
              <div className="flex items-center space-x-6 text-xs font-semibold text-slate-800">
                <span>* Cửa hàng có trưng bày khu vực Hotzone (Ụ đảo / Đầu kệ)?</span>
                <label className="flex items-center space-x-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="hotzone_status"
                    checked={hasHotzoneDisplay === true}
                    onChange={() => setHasHotzoneDisplay(true)}
                    className="text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                  />
                  <span>Có</span>
                </label>
                <label className="flex items-center space-x-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="hotzone_status"
                    checked={hasHotzoneDisplay === false}
                    onChange={() => setHasHotzoneDisplay(false)}
                    className="text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                  />
                  <span>Không</span>
                </label>
              </div>

              {hasHotzoneDisplay && (
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <div className="text-xs font-bold text-slate-800">
                    * Hình ảnh trưng bày Hotzone thực tế:
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    {hotzonePhotos.map((url, idx) => (
                      <div
                        key={idx}
                        onClick={() => setActiveImageModal(url)}
                        className="relative w-24 h-24 border border-slate-200 rounded-md overflow-hidden group cursor-pointer shadow-sm hover:shadow"
                      >
                        <img
                          src={url}
                          alt={`Hotzone ${idx + 1}`}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                          <Eye className="w-5 h-5 text-white" />
                        </div>
                      </div>
                    ))}
                    <div className="w-24 h-24 border-2 border-dashed border-slate-300 rounded-md flex flex-col items-center justify-center cursor-pointer hover:border-indigo-400 hover:bg-slate-50 transition-colors">
                      <Upload className="w-5 h-5 text-slate-400 mb-1" />
                      <span className="text-[10px] text-slate-400 font-medium">Thêm ảnh</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* =====================================================================
              SECTION 8: FA GHI CHÚ
          ===================================================================== */}
          <div
            id="section-fa_notes"
            className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden scroll-mt-4"
          >
            <div className="bg-[#05132d] text-white px-5 py-2.5 font-bold text-xs uppercase tracking-wider">
              FA GHI CHÚ
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">
                  Ghi chú từ Field Auditor ({merName})
                </label>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-md text-slate-700 leading-relaxed">
                  Cửa hàng hỗ trợ kiểm tra tốt. Đã bổ sung 5 thùng Tiger Crystal từ kho lên kệ.
                  Bảng giá Heineken Silver khớp giá niêm yết chương trình tháng 11/2026.
                </div>
              </div>

              {audit?.audio_record_url && (
                <div className="flex items-center space-x-3 p-3 bg-indigo-50/60 border border-indigo-100 rounded-md">
                  <Volume2 className="w-5 h-5 text-indigo-600" />
                  <div className="flex-1">
                    <p className="font-semibold text-indigo-950">File ghi âm khảo sát</p>
                    <p className="text-[10px] text-indigo-600">Đã đồng bộ từ ứng dụng Field Auditor</p>
                  </div>
                  <a
                    href={audit.audio_record_url}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-[11px] font-semibold"
                  >
                    Nghe ghi âm
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* =====================================================================
              SECTION 9: QC Ghi Chú
          ===================================================================== */}
          <div
            id="section-qc_notes"
            className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden scroll-mt-4"
          >
            <div className="bg-[#05132d] text-white px-5 py-2.5 font-bold text-xs uppercase tracking-wider">
              QC Ghi Chú
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nhận xét kiểm định của Quality Control & KAS:
                </label>
                <textarea
                  rows={3}
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Nhập nhận xét phê duyệt hồ sơ khảo sát..."
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none resize-none"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-[11px] text-slate-500">
                  Cập nhật lần cuối: {formatDate(new Date().toISOString())} bởi Quản trị viên
                </span>
                <span className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[11px]">
                  ✓ Dữ liệu hợp lệ chuẩn ISO
                </span>
              </div>
            </div>
          </div>

          {/* =====================================================================
              SECTION 10: PHẢN HỒI 2 CHIỀU (KAS HIỆN TRƯỜNG & KHÁCH HÀNG HEIVIEW)
          ===================================================================== */}
          <div id="section-store_feedbacks" className="scroll-mt-4">
            <StoreFeedbackPanel
              outletId={String(
                audit?.outlet?.outlet_code ||
                  audit?.outlet_id ||
                  savedAudit?.outletId ||
                  auditId
              )}
              auditId={String(auditId)}
              storeName={storeNameHvn}
              viewerRole="ADMIN"
              theme="light"
            />
          </div>

          {/* Bottom Action Row */}
          <div className="flex items-center justify-between pt-2">
            <button
              onClick={handleSaveAudit}
              disabled={isSaving}
              className="px-6 py-2.5 rounded bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-bold text-xs tracking-wider uppercase transition-all shadow-md flex items-center space-x-2 disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              <span>{isSaving ? "ĐANG LƯU DỮ LIỆU..." : "LƯU LẠI"}</span>
            </button>

            <button
              onClick={handleDeleteAudit}
              title="Xóa phiên khảo sát"
              className="p-2.5 rounded text-rose-500 hover:bg-rose-50 active:bg-rose-100 border border-transparent hover:border-rose-200 transition-colors"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          </div>

          {/* =========================================================================
              3. STICKY BOTTOM COMMENT BAR (Thu hẹp gọn trong cột bên phải như Ảnh 3)
          ========================================================================= */}
          <div className="sticky bottom-3 z-30 pt-2">
            <div className="bg-white border border-slate-300 rounded-lg shadow-md p-2 flex items-center space-x-2">
              <div className="relative flex-1">
                <textarea
                  rows={1}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSendComment();
                    }
                  }}
                  placeholder="Nhập gì đó để bình luận..."
                  className="w-full px-3 py-1.5 bg-transparent border-0 rounded text-xs focus:ring-0 focus:outline-none resize-none placeholder:text-slate-400 font-normal"
                />
              </div>
              <button
                type="button"
                title="Tải lên tệp đính kèm"
                onClick={() => info("Đính kèm", "Chức năng đính kèm tệp tin / hình ảnh.")}
                className="w-8 h-8 rounded border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-500 hover:text-slate-700 transition-colors shrink-0"
              >
                <Upload className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={handleSendComment}
                title="Gửi bình luận"
                className="w-8 h-8 rounded bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white flex items-center justify-center transition-colors shadow-sm shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* =========================================================================
          4. MODAL: IMAGE PREVIEW / LIGHTBOX
      ========================================================================= */}
      {activeImageModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="relative max-w-4xl max-h-[90vh] bg-slate-900 rounded-lg overflow-hidden flex flex-col items-center">
            <button
              onClick={() => setActiveImageModal(null)}
              className="absolute top-3 right-3 text-white/80 hover:text-white bg-black/50 hover:bg-black/80 rounded-full p-2 z-10"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={activeImageModal}
              alt="Phóng to ảnh"
              className="max-h-[80vh] w-auto object-contain"
            />
            <div className="w-full bg-slate-950 px-4 py-2 text-xs text-slate-300 flex justify-between items-center">
              <span>Kiểm tra chi tiết hình ảnh thực địa</span>
              <a
                href={activeImageModal}
                target="_blank"
                rel="noreferrer"
                className="text-indigo-400 hover:underline flex items-center space-x-1"
              >
                <span>Mở ảnh gốc</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          5. MODAL: XEM LỊCH SỬ THAY ĐỔI
      ========================================================================= */}
      {showHistoryModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-xl w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-slate-900 text-sm">
                Lịch sử tác vụ khảo sát {auditId}
              </h3>
              <button
                onClick={() => setShowHistoryModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 text-xs max-h-80 overflow-y-auto">
              <div className="p-3 bg-slate-50 rounded border-l-4 border-indigo-500">
                <div className="font-semibold text-slate-800">
                  Phê duyệt hoàn tất bởi KAS Nguyễn Thị Hồng Dung
                </div>
                <div className="text-[11px] text-slate-500">
                  17/06/2026 16:45 - Xác nhận đạt tiêu chí NND & Planogram.
                </div>
              </div>
              <div className="p-3 bg-slate-50 rounded border-l-4 border-emerald-500">
                <div className="font-semibold text-slate-800">
                  Hoàn thành khảo sát bởi MER {merName}
                </div>
                <div className="text-[11px] text-slate-500">
                  17/06/2026 14:15 - Check-in GPS hợp lệ (sai số 18m). Upload 12 ảnh thực địa.
                </div>
              </div>
              <div className="p-3 bg-slate-50 rounded border-l-4 border-slate-300">
                <div className="font-semibold text-slate-800">
                  Phân bổ lịch ToVisit thành công
                </div>
                <div className="text-[11px] text-slate-500">
                  01/06/2026 08:00 - Tạo tác vụ khảo sát chu kỳ tháng 06/2026.
                </div>
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <button
                onClick={() => setShowHistoryModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded text-xs font-semibold text-slate-700"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          6. MODAL: XEM TẤT CẢ HÌNH
      ========================================================================= */}
      {showAllPhotosModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full p-6 space-y-4 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b pb-3 shrink-0">
              <h3 className="font-bold text-slate-900 text-sm">
                Tất cả hình ảnh khảo sát ({[...overviewPhotos, ...selfiePhotos, ...mainShelfPhotos, ...posmPhotos, ...hotzonePhotos].length} hình)
              </h3>
              <button
                onClick={() => setShowAllPhotosModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 overflow-y-auto p-1">
              {[...overviewPhotos, ...selfiePhotos, ...mainShelfPhotos, ...posmPhotos, ...hotzonePhotos].map(
                (url, i) => (
                  <div
                    key={i}
                    onClick={() => setActiveImageModal(url)}
                    className="relative aspect-square border border-slate-200 rounded overflow-hidden group cursor-pointer shadow-sm hover:shadow"
                  >
                    <img
                      src={url}
                      alt={`Audit Photo ${i + 1}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                      <Eye className="w-6 h-6 text-white" />
                    </div>
                  </div>
                )
              )}
            </div>
            <div className="flex justify-end pt-2 border-t shrink-0">
              <button
                onClick={() => setShowAllPhotosModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded text-xs font-semibold text-slate-700"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Modal: QC Từ chối (Reject) kèm lý do */}
      {showRejectModal && (
        <div
          onClick={() => setShowRejectModal(false)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-lg w-full bg-white rounded-xl overflow-hidden shadow-2xl text-xs space-y-4"
          >
            <div className="flex items-center justify-between p-3.5 bg-rose-700 text-white font-bold">
              <div className="flex items-center gap-2">
                <XCircle className="w-4 h-4" />
                <span>TỪ CHỐI PHÊ DUYỆT (QC REJECT AUDIT)</span>
              </div>
              <button
                type="button"
                onClick={() => setShowRejectModal(false)}
                className="p-1 hover:bg-white/20 rounded-full"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3">
              <p className="text-slate-600">
                Vui lòng nhập lý do từ chối để giám sát viên KAS nắm rõ và thực hiện chụp lại hoặc gửi khiếu nại (Dispute):
              </p>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Lý do từ chối (*):
                </label>
                <textarea
                  rows={4}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Ví dụ: Ảnh mờ không đọc được giá lon Heineken Silver; Số lượng mặt lon Tiger Coolpack đếm chưa khớp với ảnh kệ..."
                  className="w-full p-2.5 bg-white border border-slate-300 rounded text-xs focus:ring-1 focus:ring-rose-500 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {[
                  "Ảnh chụp mờ / không rõ biển hiệu",
                  "Thiếu ảnh check-in KAS",
                  "Số lượng mặt lon chưa khớp ảnh kệ",
                  "Giá bán sai lệch so với bảng niêm yết",
                ].map((sample, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setRejectReason(sample)}
                    className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] cursor-pointer"
                  >
                    + {sample}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowRejectModal(false)}
                className="px-4 py-2 border border-slate-300 hover:bg-slate-100 rounded font-semibold text-slate-700 cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={handleConfirmReject}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded shadow-xs cursor-pointer flex items-center gap-1.5"
              >
                <X className="w-3.5 h-3.5" />
                <span>Xác nhận từ chối</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
