"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronDown,
  MapPin,
  Calendar,
  User,
  Menu,
  Plus,
  Minus,
  Upload,
  CheckCircle2,
  XCircle,
  Eye,
  Camera,
  History,
  Send,
  X,
  Check,
  AlertTriangle,
  Trash2,
  Sparkles,
  Loader2,
  RefreshCw,
  Clock,
  Lock,
  FileText,
} from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import { auditStore, HistoryAuditItem } from "@/lib/auditStore";
import { feedbackApi, staffOrgApi } from "@/lib/api";

// ============================================================================
// DATA DEFINITIONS & CONSTANTS
// ============================================================================

// Thông tin cửa hàng mặc định theo mã CH
const OUTLET_METADATA: Record<string, { name: string; address: string; segment: string; account: string }> = {
  "63203455": {
    name: "WINMART+ R1 Royal City",
    address: "72A Nguyen trai, Phường Thanh Xuân, Thành Phố Hà Nội",
    segment: "Mini",
    account: "WIN+",
  },
  "69229019": {
    name: "KARAOKE BALLAD",
    address: "117 Trương Chí Cương, Xã Nam Phước, Thành Phố Đà Nẵng",
    segment: "Karaoke",
    account: "MOT",
  },
  "69228744": {
    name: "QUÁN 3 PHÚC",
    address: "KCN Sedo, Xã Duy Xuyên, Thành Phố Đà Nẵng",
    segment: "Quan Nhau Economy",
    account: "ONT",
  },
  "61400051": {
    name: "WIN+5 NewLife Hạ Long",
    address: "6 NewLife, Tỉnh Quảng Ninh",
    segment: "Mini",
    account: "WIN+",
  },
  "65709184": {
    name: "BHX 6 Đường Số 40",
    address: "Kho ĐC Trần Đại Nghĩa, 6, P. Tân Tạo, Q. Bình Tân, TP. Hồ Chí Minh",
    segment: "Mini",
    account: "BHX",
  },
};

// 7 Mục điều hướng nhanh (Scrollspy)
const SECTIONS = [
  { id: "section-feedback", label: "PHẢN HỒI KPI - SR/DSM" },
  { id: "section-condition", label: "TÌNH TRẠNG ĐIỂM BÁN" },
  { id: "section-info", label: "THÔNG TIN ĐIỂM BÁN" },
  { id: "section-nnd_fs", label: "NND" },
  { id: "section-competitor", label: "FS COMPETITOR" },
  { id: "section-posm", label: "Price Com" },
  { id: "section-qc_notes", label: "QC GHI CHÚ" },
];

// Danh mục trạng thái khảo sát điểm bán (Ảnh 2)
const SURVEY_CONDITIONS = [
  { id: "0", label: "0. Khảo sát thành công" },
  { id: "1", label: "1. Khách hàng từ chối hợp tác" },
  { id: "2", label: "2. Cửa hàng đang sửa chữa" },
  { id: "3", label: "3. Chủ cửa hàng đi vắng (revisit)" },
  { id: "4", label: "4. Cửa hàng đóng cửa tạm thời (revisit)" },
  { id: "5", label: "5. Cửa hàng thay đổi loại hình kinh doanh" },
  { id: "6", label: "6. Cửa hàng đóng cửa vĩnh viễn" },
];

// 8 Tiêu chí đánh giá KAS/KAE (Ảnh 1)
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

// 17 SKU NND & FS (Mặc định TRỐNG HOÀN TOÀN để KAS nhập hoặc AI quét)
interface SkuRowItem {
  id: string;
  name: string;
  hasCan: boolean;
  canFacing: string;
  hasPack: boolean;
  packFacing: string;
  hasCarton: boolean;
  cartonFacing: string;
}

const INITIAL_SKU_ROWS: SkuRowItem[] = [
  { id: "01", name: "Heniken 0.0 Lon", hasCan: false, canFacing: "", hasPack: false, packFacing: "", hasCarton: false, cartonFacing: "" },
  { id: "02", name: "Heniken Ori Lon", hasCan: false, canFacing: "", hasPack: false, packFacing: "", hasCarton: false, cartonFacing: "" },
  { id: "03", name: "Heniken Siver Chai", hasCan: false, canFacing: "", hasPack: false, packFacing: "", hasCarton: false, cartonFacing: "" },
  { id: "04", name: "Heniken Siver Lon", hasCan: false, canFacing: "", hasPack: false, packFacing: "", hasCarton: false, cartonFacing: "" },
  { id: "05", name: "Tiger Ori Lon", hasCan: false, canFacing: "", hasPack: false, packFacing: "", hasCarton: false, cartonFacing: "" },
  { id: "06", name: "Tiger Siver Lon", hasCan: false, canFacing: "", hasPack: false, packFacing: "", hasCarton: false, cartonFacing: "" },
  { id: "07", name: "loc", hasCan: false, canFacing: "", hasPack: false, packFacing: "", hasCarton: false, cartonFacing: "" },
  { id: "08", name: "doi thu", hasCan: false, canFacing: "", hasPack: false, packFacing: "", hasCarton: false, cartonFacing: "" },
];

// Đối thủ cạnh tranh & Trưng bày đặc biệt (Đồng bộ nhãn AI: u dao, thung)
interface CompetitorItem {
  id: string;
  brand: string;
  name: string;
  shelfFacing: string;
  coolerFacing: string;
}

const INITIAL_COMPETITORS: CompetitorItem[] = [
  { id: "c1", brand: "Ủ ĐẢO", name: "u dao", shelfFacing: "", coolerFacing: "" },
  { id: "c2", brand: "THÙNG / KÉT NGUYÊN", name: "thung", shelfFacing: "", coolerFacing: "" },
];

// Price Compliance (Mặc định TRỐNG HOÀN TOÀN để KAS nhập hoặc chụp ảnh)
interface PriceItem {
  id: string;
  productInfo: string;
  floorPrice: number;
  hasPrice: boolean;
  isValidPrice: boolean;
  storePrice: string;
  imgUrl: string | null;
}

const INITIAL_PRICE_ITEMS: PriceItem[] = [
  { id: "p1", productInfo: "Heniken 0.0 Lon (Giá sàn: 18,000 VND)", floorPrice: 18000, hasPrice: false, isValidPrice: false, storePrice: "", imgUrl: null },
  { id: "p2", productInfo: "Heniken Ori Lon (Giá sàn: 19,500 VND)", floorPrice: 19500, hasPrice: false, isValidPrice: false, storePrice: "", imgUrl: null },
  { id: "p3", productInfo: "Heniken Siver Chai (Giá sàn: 21,000 VND)", floorPrice: 21000, hasPrice: false, isValidPrice: false, storePrice: "", imgUrl: null },
  { id: "p4", productInfo: "Heniken Siver Lon (Giá sàn: 19,500 VND)", floorPrice: 19500, hasPrice: false, isValidPrice: false, storePrice: "", imgUrl: null },
  { id: "p5", productInfo: "Tiger Ori Lon (Giá sàn: 15,000 VND)", floorPrice: 15000, hasPrice: false, isValidPrice: false, storePrice: "", imgUrl: null },
  { id: "p6", productInfo: "Tiger Siver Lon (Giá sàn: 16,500 VND)", floorPrice: 16500, hasPrice: false, isValidPrice: false, storePrice: "", imgUrl: null },
  { id: "p7", productInfo: "loc (Lốc 6 lon - Giá sàn: 95,000 VND)", floorPrice: 95000, hasPrice: false, isValidPrice: false, storePrice: "", imgUrl: null },
  { id: "p8", productInfo: "thung (Thùng 24 lon - Giá sàn: 390,000 VND)", floorPrice: 390000, hasPrice: false, isValidPrice: false, storePrice: "", imgUrl: null },
];

export default function MobileTaskDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { success, error, info } = useToast();
  const taskId = (params?.id as string) || "69229019";

  // Form State - Store & Metadata
  const [auditDate, setAuditDate] = useState("2026-11-23");
  const [noteText, setNoteText] = useState("");
  const [lat, setLat] = useState("10.77518");
  const [lng, setLng] = useState("106.75024");
  const [merName, setMerName] = useState("Nguyễn Mạc Khánh Bank (MER - MF1)");
  const [isApproved, setIsApproved] = useState(false);
  const [revisitRequired, setRevisitRequired] = useState(false);

  // Section 1: Feedback KPI State
  const [qcStatus, setQcStatus] = useState("Approve");
  const [checkinPhoto, setCheckinPhoto] = useState<string | null>(null);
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

  // Section 2: Store Condition State
  const [surveyCondition, setSurveyCondition] = useState("0");
  const [overviewPhotos, setOverviewPhotos] = useState<string[]>([]);
  const [selfiePhotos, setSelfiePhotos] = useState<string[]>([]);

  // Section 3: Store Info State
  const [storeSegment, setStoreSegment] = useState("Mini");
  const [storeAccount, setStoreAccount] = useState("Others");
  const [storeNameHvn, setStoreNameHvn] = useState("KINGFOOD 2 Tạ Hiện");
  const [isStoreNameCorrect, setIsStoreNameCorrect] = useState(true);
  const [storeAddressHvn, setStoreAddressHvn] = useState(
    "2 Tạ Hiện, Phường Cát Lái, Phường Cát Lái, Thành Phố Hồ Chí Minh"
  );
  const [isStoreAddressCorrect, setIsStoreAddressCorrect] = useState(true);
  const [mainshelfPhotos, setMainshelfPhotos] = useState<string[]>([]);

  // Section 4: NND & FS
  const [skuRows, setSkuRows] = useState<SkuRowItem[]>(INITIAL_SKU_ROWS);

  // Section 5: Competitor
  const [sellColdHvn, setSellColdHvn] = useState<boolean>(false);
  const [sellColdCompetitor, setSellColdCompetitor] = useState<boolean>(false);
  const [competitors, setCompetitors] = useState<CompetitorItem[]>(INITIAL_COMPETITORS);

  // Section 6: POSM & Price Compliance
  const [posmPhotos, setPosmPhotos] = useState<string[]>([]);
  const [priceItems, setPriceItems] = useState<PriceItem[]>(INITIAL_PRICE_ITEMS);

  // Modals & comments
  const [activeImageModal, setActiveImageModal] = useState<string | null>(null);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showAllPhotosModal, setShowAllPhotosModal] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [kasFeedbackList, setKasFeedbackList] = useState<any[]>([]);
  const [isSendingFeedback, setIsSendingFeedback] = useState(false);
  const [showHistoryDropdown, setShowHistoryDropdown] = useState(false);
  const [historyList, setHistoryList] = useState<HistoryAuditItem[]>([]);
  const [hasUserEdited, setHasUserEdited] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 4 Trạng thái ngoại lệ vận hành:
  const [currentAudit, setCurrentAudit] = useState<any>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [showDisputeModal, setShowDisputeModal] = useState(false);
  const [disputeReason, setDisputeReason] = useState("");
  const [revisitDateInput, setRevisitDateInput] = useState("2026-11-25");
  const [revisitReasonInput, setRevisitReasonInput] = useState("");
  const [replaceTargetOutletId, setReplaceTargetOutletId] = useState("");
  const [replaceReasonInput, setReplaceReasonInput] = useState("");
  const [backupStores, setBackupStores] = useState<
    Array<{ outlet_id: string; outlet_name: string; address: string; province: string; tier: string; source: string }>
  >([]);
  const [isActivatingBackup, setIsActivatingBackup] = useState(false);

  // Exception 1: Revisit (Đồng bộ MySQL / Offline Queue)
  const handleConfirmRevisit = () => {
    if (!revisitReasonInput.trim()) {
      error("Thiếu lý do", "Vui lòng nhập lý do hẹn thăm lại điểm bán.");
      return;
    }
    auditStore.revisitAudit(taskId, revisitDateInput, revisitReasonInput, {
      outletName: storeNameHvn,
      outletAddress: storeAddressHvn,
      outletSegment: storeSegment,
    });
    const isOffline = typeof navigator !== "undefined" && !navigator.onLine;
    success(
      "Đã ghi nhận Revisit!",
      isOffline
        ? `Đã lưu tạm lịch hẹn thăm lại ngày ${revisitDateInput} (sẽ tự đồng bộ khi có mạng).`
        : `Đã lên lịch hẹn thăm lại cửa hàng vào ngày ${revisitDateInput} và đồng bộ lên hệ thống.`
    );
    setTimeout(() => {
      router.push("/portal/tasks");
    }, 700);
  };

  // Exception 1: Replace Outlet (Kích hoạt CH dự phòng ToVisit 2 thật từ MySQL)
  const handleConfirmReplace = async () => {
    if (!replaceTargetOutletId) {
      error("Chưa chọn cửa hàng dự phòng", "Vui lòng chọn 1 cửa hàng dự phòng từ danh sách ToVisit 2.");
      return;
    }
    if (!replaceReasonInput.trim()) {
      error("Thiếu lý do", "Vui lòng nhập lý do đổi sang cửa hàng thay thế.");
      return;
    }
    setIsActivatingBackup(true);
    try {
      if (typeof navigator === "undefined" || navigator.onLine) {
        const res = await staffOrgApi.activateBackupStore({
          failed_outlet_id: taskId,
          replacement_outlet_id: replaceTargetOutletId,
          reason: replaceReasonInput.trim(),
        });
        if (!res?.success) {
          error("Không thể kích hoạt CH dự phòng", res?.message || "Vui lòng thử lại sau.");
          setIsActivatingBackup(false);
          return;
        }
      }
      auditStore.replaceOutlet(taskId, replaceTargetOutletId, replaceReasonInput.trim(), {
        outletName: storeNameHvn,
        outletAddress: storeAddressHvn,
        outletSegment: storeSegment,
      });
      success(
        "Đã kích hoạt CH thay thế!",
        `Đã gắn cửa hàng dự phòng #${replaceTargetOutletId} vào tuyến của bạn và ghi nhật ký Admin.`
      );
      setTimeout(() => {
        router.push(`/portal/tasks/${replaceTargetOutletId}`);
      }, 700);
    } catch {
      error("Lỗi kết nối", "Không thể kích hoạt cửa hàng dự phòng lúc này.");
      setIsActivatingBackup(false);
    }
  };

  // Exception 2: Dispute
  const handleSubmitDispute = () => {
    if (!disputeReason.trim()) {
      error("Thiếu thông tin giải trình", "Vui lòng nhập lý do khiếu nại kết quả QC.");
      return;
    }
    auditStore.submitDispute(taskId, disputeReason);
    setShowDisputeModal(false);
    success("Đã gửi khiếu nại!", "Hồ sơ khiếu nại đã được gửi tới Admin QC để thẩm định lại.");
    setCurrentAudit(auditStore.getByOutletId(taskId));
  };

  // Nạp thông tin điểm bán và kiểm tra trạng thái audit đã lưu
  useEffect(() => {
    setIsLocked(auditStore.isPeriodLocked());
    const handlePeriodChange = (e: any) => setIsLocked(Boolean(e?.detail?.locked));
    window.addEventListener("moft_period_lock_changed", handlePeriodChange);

    // 1. Nạp metadata của điểm bán theo taskId
    const meta = OUTLET_METADATA[taskId];
    if (meta) {
      setStoreNameHvn(meta.name);
      setStoreAddressHvn(meta.address);
      setStoreSegment(meta.segment);
      setStoreAccount(meta.account);
    }

    // 2. Kiểm tra xem cửa hàng này đã từng được KAS audit hoặc có bản nháp chưa lưu không
    const draft = auditStore.getDraft(taskId);
    const saved = auditStore.getByOutletId(taskId);
    setCurrentAudit(saved);
    setHistoryList(auditStore.getHistoryList());

    if (draft) {
      if (draft.skuRows?.length) setSkuRows(draft.skuRows);
      if (draft.competitors?.length) setCompetitors(draft.competitors);
      if (draft.prices?.length) setPriceItems(draft.prices);
      if (draft.noteText) setNoteText(draft.noteText);
      if (draft.kasFeedbackText) setCommentText(draft.kasFeedbackText);
      const timeStr = new Date(draft.updatedAt).toLocaleString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
      });
      info(
        "Còn 1 bản khảo sát chưa lưu!",
        `Cửa hàng ${taskId} có bản nháp dang dở lúc ${timeStr}. Nhấn LỊCH SỬ để xem danh sách hoặc tiếp tục hoàn thiện.`
      );
    } else if (saved) {
      if (saved.skuRows?.length) setSkuRows(saved.skuRows);
      if (saved.competitors?.length) setCompetitors(saved.competitors);
      if (saved.prices?.length) setPriceItems(saved.prices);
      if (saved.photos) {
        setOverviewPhotos(saved.photos.overview || []);
        setSelfiePhotos(saved.photos.selfie || []);
        setMainshelfPhotos(saved.photos.mainshelf || []);
        setPosmPhotos(saved.photos.posm || []);
        setCheckinPhoto(saved.photos.checkin || null);
      }
      if (saved.noteText) setNoteText(saved.noteText);
      if (saved.kpiFeedback) setKpiFeedback(saved.kpiFeedback);
      if (saved.revisitDate) setRevisitDateInput(saved.revisitDate);
      if (saved.revisitReason) setRevisitReasonInput(saved.revisitReason);
    }

    // 3. Tải danh sách phản hồi từ MySQL (audit_feedbacks)
    feedbackApi.list({ outlet_id: taskId }).then((res) => {
      if (res.success && res.data?.items) {
        setKasFeedbackList(res.data.items);
      }
    }).catch(() => {});

    // 4. Tải danh sách cửa hàng dự phòng thật (ToVisit 2 / Backup pool) từ MySQL
    staffOrgApi.getPortalBackupStores(taskId).then((res) => {
      if (res?.success && Array.isArray(res.data)) {
        setBackupStores(res.data);
        if (res.data.length > 0) {
          setReplaceTargetOutletId(String(res.data[0].outlet_id));
        }
      }
    }).catch(() => {});

    // 5. Nếu chưa có metadata từ OUTLET_METADATA, tải tên/địa chỉ thật từ danh sách tuyến của KAS
    if (!OUTLET_METADATA[taskId]) {
      staffOrgApi.getPortalMyStores().then((res) => {
        if (res?.success && Array.isArray(res.data)) {
          const matched = res.data.find((s: any) => String(s.outlet_code || s.outlet_id) === taskId);
          if (matched) {
            setStoreNameHvn(matched.outlet_name || `Cửa hàng ${taskId}`);
            setStoreAddressHvn(matched.address || "");
            setStoreSegment(matched.segment || "Mini");
            setStoreAccount(matched.account || "Key Account");
          }
        }
      }).catch(() => {});
    }

    return () => {
      window.removeEventListener("moft_period_lock_changed", handlePeriodChange);
    };
  }, [taskId]);

  // Trạng thái AI YOLOv8 Microservice
  const [isAiDetecting, setIsAiDetecting] = useState(false);
  const [aiResultModal, setAiResultModal] = useState<any | null>(null);

  const handleAiScan = async () => {
    if (mainshelfPhotos.length === 0) {
      error("Chưa có ảnh", "Vui lòng chụp hoặc tải lên ít nhất 1 ảnh ở mục FS trước khi chạy AI.");
      return;
    }

    setIsAiDetecting(true);
    try {
      const formData = new FormData();
      for (let i = 0; i < mainshelfPhotos.length; i++) {
        const blob = await fetch(mainshelfPhotos[i]).then((r) => r.blob());
        formData.append("files", blob, `fs_photo_${i + 1}.jpg`);
      }

      const res = await fetch("/ai-api/api/ai/detect", {
        method: "POST",
        body: formData,
      });

      const rawText = await res.text();
      let data: any = null;
      try {
        data = rawText ? JSON.parse(rawText) : null;
      } catch {
        throw new Error(
          res.status >= 500
            ? "AI Service (cổng 8001) chưa chạy hoặc gặp lỗi nội bộ. Hãy khởi động ai_service/app_api.py."
            : `AI Service trả về dữ liệu không hợp lệ (HTTP ${res.status}).`
        );
      }
      if (!res.ok || !data?.success) {
        throw new Error(data?.detail || data?.message || "AI service trả về lỗi");
      }

      const detectedKeys = new Set(
        Object.keys(data.detected_skus || {}).map((k) => k.toLowerCase())
      );

      setSkuRows((prev) =>
        prev.map((sku) => {
          const key = sku.name.toLowerCase();
          if (!detectedKeys.has(key)) return sku;
          if (key === "loc") return { ...sku, hasPack: true };
          if (key === "thung") return { ...sku, hasCarton: true };
          return { ...sku, hasCan: true };
        })
      );

      setCompetitors((prev) =>
        prev.map((comp) =>
          detectedKeys.has(comp.name.toLowerCase())
            ? { ...comp, shelfFacing: "Có" }
            : comp
        )
      );

      setAiResultModal(data);
      success(
        "AI nhận diện thành công!",
        `Đã phân tích thực tế ${data.total_images} ảnh (${data.model_used}).`
      );
    } catch (err: any) {
      error("Lỗi AI nhận diện", err.message || "Không thể kết nối AI service (cổng 8001).");
    } finally {
      setIsAiDetecting(false);
    }
  };

  // =========================================================================
  // XỬ LÝ CHỤP ẢNH & LOAD ẢNH THỰC TẾ (FileReader DataURL)
  // =========================================================================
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

        // Tự động nén ảnh client-side bằng Canvas (giảm từ 5MB-10MB xuống ~50KB)
        // Đảm bảo không bao giờ bị QuotaExceededError trên LocalStorage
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
    // Reset giá trị input để có thể chụp hoặc chọn lại cùng file
    e.target.value = "";
  };

  // Handlers for SKU inputs
  const updateSkuItem = (id: string, field: keyof SkuRowItem, value: any) => {
    setSkuRows((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const updateCompetitorItem = (id: string, field: "shelfFacing" | "coolerFacing", value: string) => {
    setCompetitors((prev) =>
      prev.map((c) => (c.id === id ? { ...c, [field]: value } : c))
    );
  };

  const updatePriceItem = (id: string, field: keyof PriceItem, value: any) => {
    setPriceItems((prev) =>
      prev.map((p) => (p.id === id ? { ...p, [field]: value } : p))
    );
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  // Tự động lưu bản nháp khi KAS đang điền dở form (để quay lại không mất dữ liệu & hiện Toast nhắc)
  useEffect(() => {
    if (!hasUserEdited || isLocked || currentAudit?.status === "APPROVED") return;
    const timer = setTimeout(() => {
      auditStore.saveDraft({
        outletId: taskId,
        outletName: storeNameHvn,
        outletAddress: storeAddressHvn,
        outletSegment: storeSegment,
        auditDate,
        skuRows,
        competitors,
        prices: priceItems,
        noteText,
        kasFeedbackText: commentText,
        photosCount: mainshelfPhotos.length + overviewPhotos.length + posmPhotos.length,
      });
      setHistoryList(auditStore.getHistoryList());
    }, 700);
    return () => clearTimeout(timer);
  }, [hasUserEdited, skuRows, competitors, priceItems, noteText, commentText, mainshelfPhotos.length, overviewPhotos.length, posmPhotos.length, isLocked, currentAudit?.status, taskId, storeNameHvn, storeAddressHvn, storeSegment, auditDate]);

  // Đánh dấu người dùng đã tương tác chỉnh sửa form
  useEffect(() => {
    const markEdited = () => setHasUserEdited(true);
    window.addEventListener("change", markEdited, true);
    window.addEventListener("input", markEdited, true);
    return () => {
      window.removeEventListener("change", markEdited, true);
      window.removeEventListener("input", markEdited, true);
    };
  }, []);

  // Gửi phản hồi phần 1 (KAS) lên MySQL -> hiển thị ở HeiView & Admin Portal
  const handleSendKasFeedback = async () => {
    if (!commentText.trim()) return;
    setIsSendingFeedback(true);
    try {
      const userObj = typeof window !== "undefined" ? JSON.parse(localStorage.getItem("smollan_user") || "{}") : {};
      const res = await feedbackApi.create({
        outlet_id: taskId,
        audit_id: taskId,
        sender_role: "KAS",
        sender_name: userObj.full_name || userObj.name || "Đoàn Anh Quân (KAS)",
        sender_username: userObj.username || "80704164",
        content: commentText.trim(),
      });
      if (res.success && res.data) {
        setKasFeedbackList((prev) => [res.data, ...prev]);
        setCommentText("");
        success("Đã lưu phản hồi KAS!", "Phản hồi đã đồng bộ lên trang HeiView khách hàng và Admin Portal.");
      } else {
        error("Gửi phản hồi thất bại", res.message || "Không thể lưu phản hồi vào MySQL.");
      }
    } finally {
      setIsSendingFeedback(false);
    }
  };

  const handleSubmitAudit = async () => {
    setIsSubmitting(true);
    if (commentText.trim()) {
      await handleSendKasFeedback();
    }
    setTimeout(() => {
      setIsSubmitting(false);

      // Lưu kết quả khảo sát của KAS vào Store (tự xóa bản nháp)
      auditStore.saveKasAudit({
        outletId: taskId,
        outletName: storeNameHvn,
        outletAddress: storeAddressHvn,
        outletSegment: storeSegment,
        auditorName: "Đoàn Anh Quân",
        status: "PENDING_QC",
        auditDate,
        geoPoint: { lat, lng },
        photos: {
          overview: overviewPhotos,
          selfie: selfiePhotos,
          mainshelf: mainshelfPhotos,
          posm: posmPhotos,
          checkin: checkinPhoto,
        },
        skuRows,
        competitors,
        prices: priceItems,
        kpiFeedback,
        noteText,
      });

      const wasRejected = currentAudit?.status === "REJECTED";
      const isOffline = typeof navigator !== "undefined" && !navigator.onLine;
      success(
        isOffline
          ? "Đã lưu vào Hàng đợi Offline!"
          : wasRejected
          ? "Đã sửa & Nộp lại duyệt QC!"
          : "Lưu lại & Gửi kết quả thành công!",
        isOffline
          ? `Thiết bị đang mất mạng. Phiếu CH ${taskId} (${storeNameHvn}) đã được lưu an toàn và sẽ tự đồng bộ lên MySQL khi có mạng.`
          : `Cửa hàng ${taskId} (${storeNameHvn}) đã chuyển sang trạng thái CHỜ DUYỆT QC và đồng bộ lên Admin Portal.`
      );

      setTimeout(() => {
        router.push("/portal/tasks");
      }, 900);
    }, 500);
  };

  return (
    <div className="flex-1 flex flex-col justify-between pb-12 bg-[#f4f8fd] text-slate-800">
      {/* =====================================================================
          1. HEADER BAR
      ===================================================================== */}
      <header className="bg-gradient-to-br from-[#064e3b] via-[#047857] to-[#059669] text-white px-4 py-3 shadow-md sticky top-0 z-30">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full border border-white/30 bg-white/10 flex items-center justify-center font-bold text-xs">
              <User className="w-4 h-4 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-xs uppercase tracking-wide">
                ĐOÀN ANH QUÂN
              </span>
              <span className="text-[10px] text-purple-200">
                EOE - 80704164
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 text-xs font-semibold text-white/90">
              <Calendar className="w-3.5 h-3.5 text-purple-300" />
              <span>23/11 | WDs 0</span>
            </div>
            <Link href="/portal" className="p-1.5 text-white/80 hover:text-white">
              <Menu className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Subheader: Quay lại button */}
      <div className="sticky top-[52px] z-20 bg-emerald-950 border-b border-emerald-900">
        <Link
          href="/portal/tasks"
          className="w-full bg-emerald-950 text-white px-4 py-2 flex items-center gap-1 text-xs font-semibold hover:bg-emerald-900 transition-all"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Quay lại danh sách nhiệm vụ</span>
        </Link>
      </div>

      {/* =====================================================================
          2. ACTION BUTTONS & QUICK NAVIGATION PILLS
      ===================================================================== */}
      <div className="p-3 pb-0 space-y-2">
        {/* Xem lịch sử (xổ xuống danh sách đang làm & đã làm) + Xem tất cả hình */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setHistoryList(auditStore.getHistoryList());
              setShowHistoryDropdown((v) => !v);
            }}
            className="flex-1 py-2 px-3 bg-white border border-emerald-300 rounded-xl text-xs font-bold text-emerald-800 hover:bg-emerald-50 shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <History className="w-3.5 h-3.5 text-emerald-600" />
            <span>LỊCH SỬ ({historyList.length})</span>
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showHistoryDropdown ? "rotate-180" : ""}`} />
          </button>
          <button
            type="button"
            onClick={() => setShowAllPhotosModal(true)}
            className="flex-1 py-2 px-3 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5 text-slate-500" />
            <span>XEM TẤT CẢ HÌNH</span>
          </button>
        </div>

        {/* Dropdown Lịch sử cửa hàng đang làm dở & đã làm + thời gian */}
        {showHistoryDropdown && (
          <div className="bg-white rounded-xl border border-emerald-200 shadow-md overflow-hidden divide-y divide-slate-100 text-xs">
            <div className="px-3 py-2 bg-emerald-50 font-bold text-emerald-900 text-[11px] flex items-center justify-between">
              <span>Danh sách cửa hàng đang làm dở &amp; đã khảo sát</span>
              <button type="button" onClick={() => setShowHistoryDropdown(false)} className="text-emerald-700 hover:text-emerald-950 cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            {historyList.length === 0 ? (
              <div className="p-3 text-center text-slate-400 text-[11px]">Chưa có lịch sử làm việc.</div>
            ) : (
              historyList.map((item) => (
                <div key={`${item.outletId}-${item.status}`} className="px-3 py-2.5 flex items-center justify-between gap-2 hover:bg-slate-50">
                  <div className="min-w-0">
                    <div className="font-bold text-slate-800 truncate flex items-center gap-1.5">
                      <span>{item.outletName}</span>
                      <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold ${
                        item.status === "DRAFT"
                          ? "bg-amber-100 text-amber-800"
                          : item.status === "APPROVED"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-blue-100 text-blue-700"
                      }`}>
                        {item.status === "DRAFT" ? "Đang làm dở" : item.status === "APPROVED" ? "Đã duyệt" : "Đã gửi QC"}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500 flex items-center gap-2 mt-0.5">
                      <span className="font-mono text-emerald-700">#{item.outletId}</span>
                      <span className="inline-flex items-center gap-0.5">
                        <Clock className="w-3 h-3" />
                        {new Date(item.updatedAt).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Link
                      href={`/portal/tasks/${item.outletId}`}
                      onClick={() => setShowHistoryDropdown(false)}
                      className="px-2 py-1 rounded bg-emerald-600 text-white text-[10px] font-bold"
                    >
                      Mở
                    </Link>
                    {item.status === "DRAFT" && (
                      <button
                        type="button"
                        onClick={() => {
                          auditStore.deleteDraft(item.outletId);
                          setHistoryList(auditStore.getHistoryList());
                          success("Đã xóa bản nháp", `Đã gỡ bản nháp ${item.outletName}`);
                        }}
                        className="p-1 rounded border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Xóa bản nháp"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Quick jump pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {SECTIONS.map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => scrollToSection(sec.id)}
              className="px-3 py-1 bg-[#05132d] hover:bg-[#005ea6] text-white rounded text-[11px] font-semibold whitespace-nowrap transition-colors shrink-0 shadow-xs"
            >
              {sec.label}
            </button>
          ))}
        </div>
      </div>

      {/* =====================================================================
          3. MAIN CONTENT: ALL AUDIT SECTIONS
      ===================================================================== */}
      <main className="p-3 space-y-4 flex-1 text-xs text-slate-800">
        {/* BANNER NGOẠI LỆ 3: KHÓA KỲ NGHIỆM THU (PERIOD LOCK) */}
        {isLocked && (
          <div className="bg-amber-50 border-2 border-amber-500 rounded-lg p-3 text-amber-900 flex items-start gap-2.5 shadow-xs">
            <Lock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-xs uppercase tracking-wide flex items-center gap-1.5">
                <span>KỲ NGHIỆM THU ĐÃ KHÓA SỔ</span>
                <span className="bg-amber-200 text-amber-900 text-[10px] px-1.5 py-0.2 rounded font-mono">READ-ONLY</span>
              </div>
              <p className="text-[11px] text-amber-800 mt-0.5 leading-relaxed">
                Quản trị viên đã khóa kỳ nghiệm thu chu kỳ này. Toàn bộ thông tin khảo sát hiện ở chế độ chỉ xem, không thể chỉnh sửa số liệu hoặc nộp kết quả mới.
              </p>
            </div>
          </div>
        )}

        {/* BANNER NGOẠI LỆ 2: BỊ QC TỪ CHỐI -> CHO PHÉP KHIẾU NẠI (DISPUTE) */}
        {currentAudit?.status === "REJECTED" && (
          <div className="bg-rose-50 border-2 border-rose-500 rounded-lg p-3.5 text-rose-900 space-y-2 shadow-xs">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-xs uppercase tracking-wide text-rose-800 flex items-center gap-2">
                    <span>BÀI KHẢO SÁT BỊ QC TỪ CHỐI PHÊ DUYỆT</span>
                    <span className="bg-rose-200 text-rose-900 text-[10px] px-1.5 py-0.2 rounded font-bold">REJECTED</span>
                  </div>
                  <p className="text-[11px] text-rose-700 mt-1">
                    <strong>Lý do từ QC:</strong>{" "}
                    {currentAudit.rejectReason || currentAudit.noteText || "Không đạt tiêu chí đối soát hoặc hình ảnh chưa chuẩn"}
                  </p>
                  <p className="text-[10px] text-rose-600 mt-1">
                    👉 Bạn có thể chỉnh sửa lại ảnh/số liệu ngay bên dưới rồi bấm <strong>&quot;SỬA &amp; GỬI LẠI DUYỆT QC&quot;</strong>, hoặc gửi Khiếu nại (Dispute).
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowDisputeModal(true)}
                className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded text-xs font-bold shrink-0 shadow-xs flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Khiếu nại kết quả (Dispute)</span>
              </button>
            </div>
          </div>
        )}

        {/* BANNER NGOẠI LỆ 2: ĐANG KHIẾU NẠI (DISPUTED) */}
        {currentAudit?.status === "DISPUTED" && (
          <div className="bg-amber-50 border-2 border-amber-500 rounded-lg p-3 text-amber-900 flex items-start gap-2.5 shadow-xs">
            <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-xs uppercase tracking-wide text-amber-800 flex items-center gap-2">
                <span>BÀI KHẢO SÁT ĐANG TRONG QUÁ TRÌNH KHIẾU NẠI</span>
                <span className="bg-amber-200 text-amber-900 text-[10px] px-1.5 py-0.2 rounded font-bold">DISPUTED</span>
              </div>
              <p className="text-[11px] text-amber-700 mt-0.5">
                <strong>Nội dung giải trình:</strong> {currentAudit.disputeReason || "KAS đã gửi văn bản khiếu nại yêu cầu thẩm định lại."}
              </p>
              <span className="text-[10px] text-amber-600 italic mt-1 block">Đang chờ Admin QC xem xét và đưa ra quyết định duyệt lại.</span>
            </div>
          </div>
        )}

        {/* CARD 0: MOFT_EOE & THÔNG TIN THỰC HIỆN CƠ BẢN */}
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-4 space-y-3.5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
              MOFT_EOE
            </h2>
            <span className="text-[11px] font-mono font-bold text-indigo-600 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded">
              CH: {taskId}
            </span>
          </div>

          {/* Accordion Store Info Header */}
          <div className="border border-slate-200 rounded p-2.5 bg-slate-50 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 flex items-center gap-1">
              <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
              Thông tin cửa hàng
            </span>
            <span className="text-xs font-mono font-bold text-slate-600">{taskId}</span>
          </div>

          {/* Form fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Ngày thực hiện */}
            <div>
              <label className="block text-slate-700 font-semibold mb-1 text-xs">
                Ngày thực hiện
              </label>
              <input
                type="date"
                value={auditDate}
                onChange={(e) => setAuditDate(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-xs focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            {/* Nhân viên thực hiện */}
            <div>
              <label className="block text-slate-700 font-semibold mb-1 text-xs">
                Nhân viên thực hiện
              </label>
              <select
                value={merName}
                onChange={(e) => setMerName(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-xs focus:ring-1 focus:ring-indigo-500 font-medium"
              >
                <option value="Nguyễn Mạc Khánh Bank (MER - MF1)">Nguyễn Mạc Khánh Bank (MER - MF1)</option>
                <option value="Lê Hoàng Phi (MER - MF3)">Lê Hoàng Phi (MER - MF3)</option>
                <option value="TRẦN NGỌC VIỆN (MER - MF3)">TRẦN NGỌC VIỆN (MER - MF3)</option>
                <option value="Đỗ Nguyên Bảo (MER - MF2)">Đỗ Nguyên Bảo (MER - MF2)</option>
              </select>
            </div>

            {/* Vị trí GEO POINT */}
            <div className="md:col-span-2 space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-slate-700 font-semibold text-xs">
                  Vị trí thực hiện (GEO POINT)
                </label>
                <button
                  type="button"
                  onClick={() =>
                    info(
                      "Khoảng cách GPS",
                      "Độ lệch GPS thực địa: 12.5m (Sai số cho phép: <= 200m). Trạng thái: HỢP LỆ."
                    )
                  }
                  className="text-indigo-600 hover:underline text-[11px] font-medium"
                >
                  Khoảng cách [?]
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  placeholder="Latitude"
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono"
                />
                <input
                  type="text"
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                  placeholder="Longitude"
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono"
                />
              </div>
              <p className="text-[11px] text-emerald-600 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                ✓ Độ lệch GPS: 12.5m (Đạt chuẩn)
              </p>
            </div>

            {/* Ghi chú */}
            <div className="md:col-span-2">
              <label className="block text-slate-700 font-semibold mb-1 text-xs">
                Ghi chú
              </label>
              <textarea
                rows={2}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Ghi chú thực địa của giám sát viên..."
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-xs resize-none"
              />
            </div>

            {/* Tình trạng phê duyệt & Yêu cầu FA ghé thăm lại */}
            <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded border border-slate-200">
              <span className="font-semibold text-slate-700 text-xs">Tình trạng phê duyệt:</span>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-1 cursor-pointer">
                  <input
                    type="radio"
                    name="is_approved"
                    checked={isApproved}
                    onChange={() => setIsApproved(true)}
                    className="w-3.5 h-3.5 text-indigo-600"
                  />
                  <span>Có</span>
                </label>
                <label className="flex items-center gap-1 cursor-pointer">
                  <input
                    type="radio"
                    name="is_approved"
                    checked={!isApproved}
                    onChange={() => setIsApproved(false)}
                    className="w-3.5 h-3.5 text-indigo-600"
                  />
                  <span>Không</span>
                </label>
              </div>
            </div>

            <div className="flex flex-col p-2.5 bg-slate-50 rounded border border-slate-200">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-700 text-xs">Yêu cầu FA ghé thăm lại:</span>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-1 cursor-pointer">
                    <input
                      type="radio"
                      name="revisit_req"
                      checked={revisitRequired}
                      onChange={() => setRevisitRequired(true)}
                      className="w-3.5 h-3.5 text-indigo-600"
                    />
                    <span>Có</span>
                  </label>
                  <label className="flex items-center gap-1 cursor-pointer">
                    <input
                      type="radio"
                      name="revisit_req"
                      checked={!revisitRequired}
                      onChange={() => setRevisitRequired(false)}
                      className="w-3.5 h-3.5 text-indigo-600"
                    />
                    <span>Không</span>
                  </label>
                </div>
              </div>
              <p className="text-[10px] text-amber-600 italic mt-1">
                Kết quả sẽ bị từ chối, nhân viên sẽ thực hiện lại
              </p>
            </div>
          </div>
        </div>

        {/* SECTION 1: PHẢN HỒI KPI - SR/DSM & CONTACT CENTER (Ảnh 1) */}
        <div
          id="section-feedback"
          className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden scroll-mt-20"
        >
          <div className="bg-[#05132d] text-white px-4 py-2.5 font-bold text-xs uppercase tracking-wider">
            PHẢN HỒI KPI - SR/DSM
          </div>

          <div className="p-4 space-y-4">
            {/* QC Đánh giá FA */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                <span className="w-2.5 h-2.5 bg-amber-500 rounded-xs inline-block" />
                <span>Đánh giá tình trạng khảo sát:</span>
              </div>
              <div className="pl-3 space-y-2">
                <div className="text-xs text-slate-600 font-medium">
                  * QC đánh giá ghi nhận FA
                </div>
                <div className="flex flex-wrap items-center gap-4 text-xs">
                  {["Approve", "Pending", "Reject", "Delete"].map((st) => (
                    <label key={st} className="flex items-center gap-1.5 cursor-pointer">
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

            {/* KAS/KAE Check in tại cửa hàng (Upload ảnh thật) */}
            <div className="pl-3 space-y-1.5">
              <label className="text-xs font-medium text-slate-700 block">
                KAS/KAE check in tại cửa hàng
              </label>
              <div className="flex items-center gap-3">
                {checkinPhoto ? (
                  <div className="relative w-24 h-24 border border-slate-300 rounded-lg overflow-hidden group shadow-xs">
                    <img
                      src={checkinPhoto}
                      alt="Checkin"
                      onClick={() => setActiveImageModal(checkinPhoto)}
                      className="w-full h-full object-cover cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() => setCheckinPhoto(null)}
                      className="absolute top-1 right-1 p-1 bg-red-600/90 hover:bg-red-700 text-white rounded-full shadow"
                      title="Xóa ảnh"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ) : null}
                <label className="w-24 h-24 border-2 border-dashed border-slate-300 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:border-indigo-400 hover:bg-slate-50 transition-colors">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleFileUpload(e, (url) => setCheckinPhoto(url))}
                  />
                  <Camera className="w-5 h-5 text-slate-400 mb-1" />
                  <span className="text-[10px] text-slate-500 font-medium text-center px-1">
                    {checkinPhoto ? "Đổi ảnh" : "Tải ảnh lên"}
                  </span>
                </label>
              </div>
            </div>

            {/* 8 KAE/KAS KPI criteria */}
            <div className="pl-3 space-y-2 pt-2 border-t border-slate-100">
              {KPI_FEEDBACK_ITEMS.map((item) => (
                <div
                  key={item.key}
                  className="flex flex-col sm:flex-row sm:items-center justify-between py-1.5 border-b border-slate-100 gap-1.5"
                >
                  <span className="font-medium text-slate-700 text-xs">
                    {item.label}
                  </span>
                  <div className="flex items-center gap-6 shrink-0">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name={`kpi_${item.key}`}
                        checked={kpiFeedback[item.key] === true}
                        onChange={() =>
                          setKpiFeedback((prev) => ({ ...prev, [item.key]: true }))
                        }
                        className="text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                      />
                      <span className="text-slate-700 font-medium">Đồng ý</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name={`kpi_${item.key}`}
                        checked={kpiFeedback[item.key] === false}
                        onChange={() =>
                          setKpiFeedback((prev) => ({ ...prev, [item.key]: false }))
                        }
                        className="text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                      />
                      <span className="text-slate-700 font-medium">Từ chối</span>
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Sub-Banner: PHẢN HỒI KPI - CONTACT CENTER */}
          <div className="bg-[#05132d] text-white px-4 py-2 font-bold text-xs uppercase tracking-wider">
            PHẢN HỒI KPI - CONTACT CENTER
          </div>
          <div className="p-3 bg-slate-50">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
              <span className="w-2.5 h-2.5 bg-amber-500 rounded-xs inline-block" />
              <span>PHẢN HỒI KPI - CONTACT CENTER</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1 pl-4">
              Chưa có yêu cầu đối soát từ bộ phận CSKH Call Center.
            </p>
          </div>
        </div>

        {/* SECTION 2: TÌNH TRẠNG ĐIỂM BÁN (Ảnh 2) */}
        <div
          id="section-condition"
          className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden scroll-mt-20"
        >
          <div className="bg-[#05132d] text-white px-4 py-2.5 font-bold text-xs uppercase tracking-wider">
            TÌNH TRẠNG ĐIỂM BÁN
          </div>

          <div className="p-4 space-y-4">
            {/* Radio options */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                <span className="w-2.5 h-2.5 bg-amber-500 rounded-xs inline-block" />
                <span>Tình trạng khảo sát</span>
              </div>
              <div className="pl-3 space-y-1.5">
                <div className="text-xs text-slate-600 font-semibold mb-1">
                  * Tình trạng khảo sát điểm bán
                </div>
                {SURVEY_CONDITIONS.map((cond) => (
                  <label
                    key={cond.id}
                    className="flex items-center gap-2 cursor-pointer py-0.5"
                  >
                    <input
                      type="radio"
                      name="survey_condition"
                      checked={surveyCondition === cond.id}
                      onChange={() => setSurveyCondition(cond.id)}
                      className="text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                    />
                    <span className="text-xs text-slate-700 font-medium">
                      {cond.label}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* NGOẠI LỆ 1: KHI CỬA HÀNG KHÔNG THỂ KHẢO SÁT -> HẸN REVISIT HOẶC ĐỔI CỬA HÀNG THAY THẾ */}
            {surveyCondition !== "0" && (
              <div className="p-3.5 bg-amber-50/90 border-2 border-dashed border-amber-400 rounded-lg space-y-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span className="font-bold text-xs text-amber-900 uppercase">
                    XỬ LÝ NGOẠI LỆ: ĐIỂM BÁN KHÔNG THỂ KHẢO SÁT
                  </span>
                </div>
                <p className="text-[11px] text-amber-800">
                  Do điểm bán không thể audit bình thường (chủ vắng mặt, đóng cửa, từ chối...), vui lòng chọn một trong hai phương án xử lý dưới đây:
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  {/* Option A: Revisit */}
                  <div className="bg-white p-3 rounded-md border border-amber-300 space-y-2 shadow-xs">
                    <div className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Phương án 1: Hẹn ngày thăm lại (Revisit)</span>
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                        Ngày hẹn Revisit:
                      </label>
                      <input
                        type="date"
                        value={revisitDateInput}
                        onChange={(e) => setRevisitDateInput(e.target.value)}
                        disabled={isLocked}
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs bg-white focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                        Lý do hẹn Revisit:
                      </label>
                      <input
                        type="text"
                        value={revisitReasonInput}
                        onChange={(e) => setRevisitReasonInput(e.target.value)}
                        disabled={isLocked}
                        placeholder="Ví dụ: Chủ quán đi vắng, hẹn 15h quay lại..."
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs bg-white focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleConfirmRevisit}
                      disabled={isLocked}
                      className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded font-bold text-xs shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Xác nhận hẹn ngày Revisit</span>
                    </button>
                  </div>

                  {/* Option B: Replace Outlet */}
                  <div className="bg-white p-3 rounded-md border border-amber-300 space-y-2 shadow-xs">
                    <div className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
                      <RefreshCw className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Phương án 2: Đổi sang CH thay thế (Replace)</span>
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                        Chọn CH dự phòng (ToVisit 2 / Hệ thống MySQL):
                      </label>
                      {backupStores.length === 0 ? (
                        <div className="px-2.5 py-2 border border-dashed border-slate-300 rounded text-[11px] text-slate-500 bg-slate-50">
                          Chưa có cửa hàng dự phòng nào khác trong cơ sở dữ liệu.
                        </div>
                      ) : (
                        <select
                          value={replaceTargetOutletId}
                          onChange={(e) => setReplaceTargetOutletId(e.target.value)}
                          disabled={isLocked || isActivatingBackup}
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs bg-white focus:ring-1 focus:ring-emerald-500"
                        >
                          {backupStores.map((bs) => (
                            <option key={bs.outlet_id} value={bs.outlet_id}>
                              {bs.outlet_id} - {bs.outlet_name}
                              {bs.province ? ` (${bs.province})` : ""}
                              {bs.source === "TOVISIT_2" ? " [ToVisit 2]" : ""}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                        Lý do đổi cửa hàng:
                      </label>
                      <input
                        type="text"
                        value={replaceReasonInput}
                        onChange={(e) => setReplaceReasonInput(e.target.value)}
                        disabled={isLocked || isActivatingBackup}
                        placeholder="Ví dụ: Cửa hàng đóng cửa vĩnh viễn/sửa chữa dài ngày..."
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs bg-white focus:ring-1 focus:ring-emerald-500"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleConfirmReplace}
                      disabled={isLocked || isActivatingBackup || backupStores.length === 0}
                      className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-bold text-xs shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isActivatingBackup ? "animate-spin" : ""}`} />
                      <span>{isActivatingBackup ? "Đang kích hoạt..." : "Kích hoạt đổi sang CH này"}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* SECTION 3: THÔNG TIN ĐIỂM BÁN (Ảnh 3) */}
        <div
          id="section-info"
          className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden scroll-mt-20"
        >
          <div className="bg-[#05132d] text-white px-4 py-2.5 font-bold text-xs uppercase tracking-wider">
            THÔNG TIN ĐIỂM BÁN
          </div>

          <div className="p-4 space-y-3.5">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
              <span className="w-2.5 h-2.5 bg-amber-500 rounded-xs inline-block" />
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
            <div className="flex items-center gap-6 text-xs pl-1">
              <span className="font-semibold text-slate-700">* Tên điểm bán:</span>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="name_correct"
                  checked={isStoreNameCorrect}
                  onChange={() => setIsStoreNameCorrect(true)}
                  className="text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                />
                <span>Đúng</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="name_correct"
                  checked={!isStoreNameCorrect}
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
            <div className="flex items-center gap-6 text-xs pl-1">
              <span className="font-semibold text-slate-700">* Địa chỉ điểm bán:</span>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="address_correct"
                  checked={isStoreAddressCorrect}
                  onChange={() => setIsStoreAddressCorrect(true)}
                  className="text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                />
                <span>Đúng</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="address_correct"
                  checked={!isStoreAddressCorrect}
                  onChange={() => setIsStoreAddressCorrect(false)}
                  className="text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                />
                <span>Sai</span>
              </label>
            </div>

            {/* MainShelf Photos (Chụp / Chọn file thực tế) */}
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <div className="text-xs font-bold text-slate-800">
                * CHỤP HÌNH: Hình ảnh MainShelf trong cửa hàng (Tối thiểu 5 tấm)
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {mainshelfPhotos.map((url, idx) => (
                  <div
                    key={idx}
                    className="relative w-20 h-20 border border-slate-200 rounded-md overflow-hidden group shadow-xs"
                  >
                    <img
                      src={url}
                      alt={`Mainshelf ${idx + 1}`}
                      onClick={() => setActiveImageModal(url)}
                      className="w-full h-full object-cover cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() => setMainshelfPhotos((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-0.5 right-0.5 p-0.5 bg-red-600/80 hover:bg-red-700 text-white rounded-full opacity-80 hover:opacity-100 transition-opacity"
                      title="Xóa ảnh"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
                <label className="w-20 h-20 border-2 border-dashed border-slate-300 rounded-md flex flex-col items-center justify-center cursor-pointer hover:border-indigo-400 hover:bg-slate-50 transition-colors">
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => handleFileUpload(e, (url) => setMainshelfPhotos((prev) => [...prev, url]))}
                  />
                  <Camera className="w-4 h-4 text-slate-400 mb-1" />
                  <span className="text-[10px] text-slate-500 font-medium">Thêm ảnh</span>
                </label>
              </div>
              <p className="text-[11px] text-slate-500 italic">
                Đối với phân khúc CVS: Mainshelf là Tủ lạnh.
              </p>

              {/* Banner Nút Bấm AI Tự Động Nhận Diện */}
              <div className="mt-2 p-3 bg-gradient-to-r from-emerald-50 via-teal-50 to-blue-50 border border-emerald-200 rounded-lg flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-xs shrink-0">
                    <Sparkles className="w-5 h-5 animate-pulse text-amber-300" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <span>AI YOLOv8 Đếm Mặt Bia & Tự Động Tính FS</span>
                      <span className="px-1.5 py-0.2 text-[9px] font-bold bg-emerald-100 text-emerald-800 rounded">
                        API 8001
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-600">
                      Tự động nhận diện sản phẩm Có/Không (Kệ-Tủ & Ủ đảo), đếm số nhãn Heineken, Tiger & Đối thủ, tính Fair Share (FS %).
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleAiScan}
                  disabled={isAiDetecting || mainshelfPhotos.length === 0}
                  className="w-full sm:w-auto px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed active:scale-95 text-white font-bold text-xs rounded-md shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
                >
                  {isAiDetecting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang phân tích {mainshelfPhotos.length} ảnh...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-amber-300" />
                      <span>⚡ AI Tự động đếm mặt & tính FS ({mainshelfPhotos.length} ảnh)</span>
                    </>
                  )}
                </button>
              </div>

              {/* Kết quả chi tiết từng ảnh AI đã nhận diện */}
              {aiResultModal?.images && Array.isArray(aiResultModal.images) && aiResultModal.images.length > 0 && (
                <div className="mt-3 p-3 bg-white border border-emerald-200 rounded-lg space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                    <span className="text-xs font-bold text-emerald-800">
                      Kết quả AI nhận diện thực tế ({aiResultModal.total_images} ảnh) — Model: {aiResultModal.model_used}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-600">
                      Tổng HVN: {aiResultModal.total_heineken} | Đối thủ: {aiResultModal.total_competitor} | FS: {aiResultModal.fair_share_percentage}%
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {aiResultModal.images.map((img: any) => (
                      <div key={img.index} className="border border-slate-200 rounded-lg p-2.5 space-y-2 bg-slate-50/60">
                        <div className="text-[11px] font-bold text-slate-700 truncate">
                          Ảnh {img.index}: {img.filename}
                        </div>
                        <img
                          src={img.result_image_url}
                          alt={`AI Ảnh ${img.index}`}
                          onClick={() => setActiveImageModal(img.result_image_url)}
                          className="w-full h-36 object-cover rounded border border-slate-200 cursor-pointer"
                        />
                        <div className="text-[11px] text-slate-700 space-y-1">
                          <div className="font-semibold text-emerald-700">
                            Tổng đếm được: {img.total_objects} đối tượng
                          </div>
                          {img.detected_skus && Object.keys(img.detected_skus).length > 0 ? (
                            <ul className="space-y-0.5 text-[11px] text-slate-600">
                              {Object.entries(img.detected_skus).map(([name, cnt]: [string, any]) => (
                                <li key={name} className="flex justify-between">
                                  <span className="truncate pr-2">{name}</span>
                                  <span className="font-bold text-slate-900">{cnt}</span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-[11px] text-slate-400 italic">Không phát hiện đối tượng nào trên ảnh này</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* SECTION 4: NND & FS (PICOS 2026 - BẢNG 7 CỘT) */}
        <div
          id="section-nnd_fs"
          className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden scroll-mt-20"
        >
          <div className="bg-[#05132d] text-white px-4 py-2.5 flex items-center justify-between">
            <span className="font-bold text-xs uppercase tracking-wide">
              NND
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[11px] min-w-[520px]">
              <thead className="bg-[#f8fafc] text-slate-700 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 border-r border-slate-200 w-36">No.</th>
                  <th className="py-2.5 px-2 text-center border-r border-slate-200 w-36">
                    Có lon lẻ tại cửa hàng không?
                  </th>
                  <th className="py-2.5 px-2 text-center w-36">
                    Có Lốc tại cửa hàng không? Lốc 4/6
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {skuRows.map((sku) => (
                  <tr key={sku.id} className="hover:bg-slate-50 transition-colors">
                    {/* SKU Name */}
                    <td className="py-2 px-3 font-semibold text-slate-800 border-r border-slate-100">
                      {sku.name}
                    </td>

                    {/* Radio Lon lẻ */}
                    <td className="py-2 px-2 text-center border-r border-slate-100">
                      <div className="flex items-center justify-center gap-3">
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input
                            type="radio"
                            name={`can_${sku.id}`}
                            checked={sku.hasCan}
                            onChange={() => updateSkuItem(sku.id, "hasCan", true)}
                            className="text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
                          />
                          <span>Có</span>
                        </label>
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input
                            type="radio"
                            name={`can_${sku.id}`}
                            checked={!sku.hasCan}
                            onChange={() => updateSkuItem(sku.id, "hasCan", false)}
                            className="text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
                          />
                          <span>Không</span>
                        </label>
                      </div>
                    </td>

                    {/* Radio Lốc */}
                    <td className="py-2 px-2 text-center border-r border-slate-100">
                      <div className="flex items-center justify-center gap-3">
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input
                            type="radio"
                            name={`pack_${sku.id}`}
                            checked={sku.hasPack}
                            onChange={() => updateSkuItem(sku.id, "hasPack", true)}
                            className="text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
                          />
                          <span>Có</span>
                        </label>
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input
                            type="radio"
                            name={`pack_${sku.id}`}
                            checked={!sku.hasPack}
                            onChange={() => updateSkuItem(sku.id, "hasPack", false)}
                            className="text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
                          />
                          <span>Không</span>
                        </label>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* SECTION 5: FS COMPETITOR (Ảnh 2) */}
        <div
          id="section-competitor"
          className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden scroll-mt-20"
        >
          <div className="bg-[#05132d] text-white px-4 py-2.5 font-bold text-xs uppercase tracking-wide">
            FS COMPETITOR
          </div>

          <div className="p-4 space-y-4">
            {/* Câu hỏi 1 */}
            <div className="space-y-1.5">
              <label className="font-semibold text-xs text-slate-800 block">
                * Quán AC có bán bia lạnh của công ty Heineken không?
              </label>
              <div className="flex items-center gap-6 text-xs pl-1">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="cold_heineken"
                    checked={sellColdHvn}
                    onChange={() => setSellColdHvn(true)}
                    className="text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
                  />
                  <span>Có</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="cold_heineken"
                    checked={!sellColdHvn}
                    onChange={() => setSellColdHvn(false)}
                    className="text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
                  />
                  <span>Không</span>
                </label>
              </div>
            </div>

            {/* Câu hỏi 2 */}
            <div className="space-y-1.5 pt-2 border-t border-slate-100">
              <label className="font-semibold text-xs text-slate-800 block">
                * Quán AC có bán bất kỳ bia lạnh nào của công ty khác (ngoài công ty Heineken) không?
              </label>
              <div className="flex items-center gap-6 text-xs pl-1">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="cold_competitor"
                    checked={sellColdCompetitor}
                    onChange={() => setSellColdCompetitor(true)}
                    className="text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
                  />
                  <span>Có</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="cold_competitor"
                    checked={!sellColdCompetitor}
                    onChange={() => setSellColdCompetitor(false)}
                    className="text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
                  />
                  <span>Không</span>
                </label>
              </div>
            </div>

            {/* Bảng đối thủ */}
            <div className="pt-2">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-slate-100 text-slate-700 font-bold border-y border-slate-200">
                  <tr>
                    <th className="py-2 px-3">Hạng mục / Nhãn AI</th>
                    <th className="py-2 px-3 text-center w-36">Có mặt kệ không?</th>
                    <th className="py-2 px-3 text-center w-36">Có mặt tủ lạnh không?</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {competitors.map((comp) => (
                    <tr key={comp.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-2.5 px-3">
                        <span className="block text-[10px] text-slate-400 font-bold tracking-wider">
                          {comp.brand}
                        </span>
                        <span className="font-semibold text-slate-800 text-xs">
                          {comp.name}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-center">
                        <div className="flex items-center justify-center gap-3">
                          <label className="flex items-center gap-1 cursor-pointer">
                            <input
                              type="radio"
                              name={`comp_shelf_${comp.id}`}
                              checked={comp.shelfFacing === "Có"}
                              onChange={() => updateCompetitorItem(comp.id, "shelfFacing", "Có")}
                              className="text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
                            />
                            <span>Có</span>
                          </label>
                          <label className="flex items-center gap-1 cursor-pointer">
                            <input
                              type="radio"
                              name={`comp_shelf_${comp.id}`}
                              checked={comp.shelfFacing !== "Có"}
                              onChange={() => updateCompetitorItem(comp.id, "shelfFacing", "Không")}
                              className="text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
                            />
                            <span>Không</span>
                          </label>
                        </div>
                      </td>
                      <td className="py-2 px-3 text-center">
                        <div className="flex items-center justify-center gap-3">
                          <label className="flex items-center gap-1 cursor-pointer">
                            <input
                              type="radio"
                              name={`comp_cooler_${comp.id}`}
                              checked={comp.coolerFacing === "Có"}
                              onChange={() => updateCompetitorItem(comp.id, "coolerFacing", "Có")}
                              className="text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
                            />
                            <span>Có</span>
                          </label>
                          <label className="flex items-center gap-1 cursor-pointer">
                            <input
                              type="radio"
                              name={`comp_cooler_${comp.id}`}
                              checked={comp.coolerFacing !== "Có"}
                              onChange={() => updateCompetitorItem(comp.id, "coolerFacing", "Không")}
                              className="text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
                            />
                            <span>Không</span>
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

        {/* SECTION 6: VISIBILITY - POSM DETAIL & PRICE COMPLIANCE (Ảnh 3) */}
        <div
          id="section-posm"
          className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden scroll-mt-20"
        >
          <div className="bg-[#05132d] text-white px-4 py-2.5 font-bold text-xs uppercase tracking-wide">
            Price Com
          </div>

          <div className="p-4 space-y-5">
            {/* 1. Hình ảnh trưng bày L-Shape / Wobbler / Shelf-Talker (Chụp / Chọn ảnh thực tế) */}
            <div className="space-y-2">
              <label className="font-bold text-xs text-slate-800 block">
                * Hình ảnh trưng bày L-Shape/ Wobbler/ Shelf-Talker (POSM)
              </label>
              <div className="flex flex-wrap items-center gap-2.5">
                {posmPhotos.map((url, idx) => (
                  <div
                    key={idx}
                    className="relative w-20 h-20 border border-slate-200 rounded-md overflow-hidden group shadow-xs"
                  >
                    <img
                      src={url}
                      alt={`POSM ${idx + 1}`}
                      onClick={() => setActiveImageModal(url)}
                      className="w-full h-full object-cover cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() => setPosmPhotos((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-0.5 right-0.5 p-0.5 bg-red-600/80 hover:bg-red-700 text-white rounded-full opacity-80 hover:opacity-100 transition-opacity"
                      title="Xóa ảnh"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
                <label className="w-20 h-20 border-2 border-dashed border-slate-300 rounded-md flex flex-col items-center justify-center cursor-pointer hover:border-blue-500 hover:bg-slate-50 transition-colors">
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => handleFileUpload(e, (url) => setPosmPhotos((prev) => [...prev, url]))}
                  />
                  <Camera className="w-4 h-4 text-slate-400 mb-1" />
                  <span className="text-[10px] text-slate-500 font-medium">Thêm ảnh</span>
                </label>
              </div>
              <p className="text-[11px] text-slate-500">
                Chụp cận cảnh POSM, L-Shape hoặc Shelf-talker tại quầy bia Heineken.
              </p>
            </div>

            {/* 2. Bảng kiểm tra tuân thủ giá sàn (Price Compliance) */}
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <label className="font-bold text-xs text-slate-800 block">
                * Bảng kiểm tra tuân thủ giá sàn (Price Compliance):
              </label>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs min-w-[640px]">
                  <thead className="bg-slate-100 text-slate-700 font-bold border-y border-slate-200 text-[11px]">
                    <tr>
                      <th className="py-2 px-3">Sản phẩm & Giá Sàn</th>
                      <th className="py-2 px-2 text-center w-28">Có giá tại CH?</th>
                      <th className="py-2 px-2 text-center w-28">Giá &gt;= Giá sàn?</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {priceItems.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                        {/* Info */}
                        <td className="py-2.5 px-3 font-medium text-slate-800 text-[11px] max-w-xs">
                          {item.productInfo}
                        </td>

                        {/* Có giá tại CH? */}
                        <td className="py-2 px-2 text-center">
                          <div className="flex items-center justify-center gap-3">
                            <label className="flex items-center gap-1 cursor-pointer">
                              <input
                                type="radio"
                                name={`has_price_${item.id}`}
                                checked={item.hasPrice}
                                onChange={() => updatePriceItem(item.id, "hasPrice", true)}
                                className="text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
                              />
                              <span>Có</span>
                            </label>
                            <label className="flex items-center gap-1 cursor-pointer">
                              <input
                                type="radio"
                                name={`has_price_${item.id}`}
                                checked={!item.hasPrice}
                                onChange={() => updatePriceItem(item.id, "hasPrice", false)}
                                className="text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
                              />
                              <span>Không</span>
                            </label>
                          </div>
                        </td>

                        {/* Giá >= Giá sàn? */}
                        <td className="py-2 px-2 text-center">
                          <div className="flex items-center justify-center gap-3">
                            <label className="flex items-center gap-1 cursor-pointer">
                              <input
                                type="radio"
                                name={`valid_price_${item.id}`}
                                checked={item.isValidPrice}
                                onChange={() => updatePriceItem(item.id, "isValidPrice", true)}
                                className="text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
                              />
                              <span>Có</span>
                            </label>
                            <label className="flex items-center gap-1 cursor-pointer">
                              <input
                                type="radio"
                                name={`valid_price_${item.id}`}
                                checked={!item.isValidPrice}
                                onChange={() => updatePriceItem(item.id, "isValidPrice", false)}
                                className="text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
                              />
                              <span>Không</span>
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

        {/* SECTION 7: PHẢN HỒI CỦA KAS (Đồng bộ lên HeiView Khách hàng & Admin Portal) */}
        <div
          id="section-qc_notes"
          className="bg-white rounded-xl border border-emerald-200 shadow-sm overflow-hidden scroll-mt-20"
        >
          <div className="bg-emerald-800 text-white px-4 py-2.5 font-bold text-xs uppercase tracking-wide flex items-center justify-between">
            <span>PHẢN HỒI CỦA KAS VỀ CỬA HÀNG (HIỂN THỊ TRÊN HEIVIEW &amp; ADMIN)</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-white/15">
              {kasFeedbackList.length} ghi nhận
            </span>
          </div>
          <div className="p-4 space-y-3">
            <p className="text-[11px] text-slate-500">
              Ghi lại các vấn đề thực tế tại cửa hàng không có trong biểu mẫu (VD: cửa hàng sửa chữa, thiếu tủ lạnh, đối thủ khuyến mãi đột xuất...). Nội dung sẽ hiện ở mục <strong>Phản hồi của KAS</strong> trên trang HeiView của khách hàng và trang chi tiết Admin.
            </p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleSendKasFeedback();
                  }
                }}
                placeholder="Nhập phản hồi thực tế của KAS tại cửa hàng..."
                className="flex-1 px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500"
              />
              <button
                type="button"
                disabled={isSendingFeedback || !commentText.trim()}
                onClick={handleSendKasFeedback}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSendingFeedback ? "Đang gửi..." : "Gửi"}</span>
              </button>
            </div>

            {kasFeedbackList.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-slate-100">
                {kasFeedbackList.map((fb) => (
                  <div
                    key={fb.id}
                    className={`p-2.5 rounded-lg border text-[11px] ${
                      fb.sender_role === "KAS"
                        ? "bg-emerald-50/70 border-emerald-200"
                        : fb.sender_role === "CLIENT"
                        ? "bg-blue-50/70 border-blue-200"
                        : "bg-indigo-50/70 border-indigo-200"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-bold text-slate-800">
                        {fb.sender_name}{" "}
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-white border border-slate-200 uppercase">
                          {fb.sender_role === "KAS" ? "KAS" : fb.sender_role === "CLIENT" ? "Khách hàng" : "Admin"}
                        </span>
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {fb.created_at ? new Date(fb.created_at).toLocaleString("vi-VN") : ""}
                      </span>
                    </div>
                    <p className="text-slate-700 leading-relaxed">{fb.content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* =====================================================================
            4. NÚT LƯU LẠI & HỦY BỎ (ĐẶT NGAY DƯỚI QC GHI CHÚ & BÌNH LUẬN)
        ===================================================================== */}
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <Link
            href="/portal/tasks"
            className="w-full sm:w-auto px-5 py-2.5 border border-slate-300 rounded-md font-semibold text-xs text-slate-700 hover:bg-slate-50 transition-colors text-center"
          >
            Hủy bỏ
          </Link>
          <button
            type="button"
            onClick={handleSubmitAudit}
            disabled={isSubmitting || isLocked}
            className="w-full sm:w-auto flex-1 max-w-md py-3 px-6 bg-[#00875a] hover:bg-[#00704a] active:scale-[0.99] text-white font-bold text-xs uppercase tracking-wider rounded-md shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {isSubmitting
                ? "ĐANG ĐỒNG BỘ DỮ LIỆU..."
                : isLocked
                ? "KỲ ĐÃ KHÓA SỔ (CHỈ XEM)"
                : currentAudit?.status === "REJECTED"
                ? "SỬA & GỬI LẠI DUYỆT QC (RESUBMIT)"
                : "LƯU LẠI & GỬI KẾT QUẢ KHẢO SÁT"}
            </span>
          </button>
        </div>
      </main>

      {/* =====================================================================
          5. MODALS (Xem ảnh / Lịch sử)
      ===================================================================== */}
      {/* Active Image Modal */}
      {activeImageModal && (
        <div
          onClick={() => setActiveImageModal(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-xl w-full bg-white rounded-lg overflow-hidden shadow-2xl"
          >
            <div className="flex items-center justify-between p-3 bg-slate-900 text-white text-xs font-bold">
              <span>XEM CHI TIẾT ẢNH THỰC ĐỊA</span>
              <button
                type="button"
                onClick={() => setActiveImageModal(null)}
                className="p-1 hover:bg-slate-800 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-2 max-h-[80vh] flex items-center justify-center bg-black/10">
              <img
                src={activeImageModal}
                alt="Enlarged inspection"
                className="max-h-[75vh] w-auto object-contain rounded"
              />
            </div>
          </div>
        </div>
      )}

      {/* History Modal */}
      {showHistoryModal && (
        <div
          onClick={() => setShowHistoryModal(false)}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-md w-full bg-white rounded-lg overflow-hidden shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between p-3.5 bg-[#05132d] text-white font-bold">
              <span>LỊCH SỬ KHẢO SÁT CỬA HÀNG {taskId}</span>
              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                className="p-1 hover:bg-slate-800 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 max-h-[60vh] overflow-y-auto">
              <div className="border-l-2 border-emerald-500 pl-3 py-1 space-y-0.5">
                <span className="font-bold text-slate-800">23/11/2026 12:15:00</span>
                <p className="text-slate-600">Đoàn Anh Quân bắt đầu mở phiên khảo sát thực địa tại điểm bán.</p>
              </div>
              <div className="border-l-2 border-indigo-500 pl-3 py-1 space-y-0.5">
                <span className="font-bold text-slate-800">10/11/2026 16:00:02</span>
                <p className="text-slate-600">Lại Thái Thiện gửi báo cáo định kỳ. QC đã duyệt Approve.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* All Photos Modal */}
      {showAllPhotosModal && (
        <div
          onClick={() => setShowAllPhotosModal(false)}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-2xl w-full bg-white rounded-lg overflow-hidden shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between p-3.5 bg-[#05132d] text-white font-bold">
              <span>TẤT CẢ HÌNH ẢNH KHẢO SÁT ({overviewPhotos.length + selfiePhotos.length + mainshelfPhotos.length + posmPhotos.length} TẤM)</span>
              <button
                type="button"
                onClick={() => setShowAllPhotosModal(false)}
                className="p-1 hover:bg-slate-800 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 grid grid-cols-3 sm:grid-cols-4 gap-2.5 max-h-[65vh] overflow-y-auto">
              {[...overviewPhotos, ...selfiePhotos, ...mainshelfPhotos, ...posmPhotos].map((url, i) => (
                <div
                  key={i}
                  onClick={() => {
                    setShowAllPhotosModal(false);
                    setActiveImageModal(url);
                  }}
                  className="aspect-square rounded border border-slate-200 overflow-hidden cursor-pointer shadow-xs hover:opacity-80"
                >
                  <img src={url} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal Kết Quả AI Bounding Box & Fair Share */}
      {aiResultModal && (
        <div
          onClick={() => setAiResultModal(null)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-3xl w-full bg-white rounded-xl overflow-hidden shadow-2xl text-xs flex flex-col max-h-[90vh]"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-3.5 bg-gradient-to-r from-[#05132d] to-[#0d2a63] text-white">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                <span className="font-bold text-sm">KẾT QUẢ NHẬN DIỆN AI YOLO26 (ĐÃ KHOANH VÙNG)</span>
              </div>
              <button
                type="button"
                onClick={() => setAiResultModal(null)}
                className="p-1 hover:bg-white/20 rounded-full transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content Body */}
            <div className="p-4 overflow-y-auto space-y-3.5">
              {/* Danh sách tất cả ảnh đã khoanh vùng */}
              {aiResultModal.images && Array.isArray(aiResultModal.images) && aiResultModal.images.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {aiResultModal.images.map((img: any) => (
                    <div key={img.index} className="rounded-lg border border-slate-200 overflow-hidden bg-slate-50">
                      <div className="bg-slate-900">
                        <img
                          src={img.result_image_url}
                          alt={`AI Ảnh ${img.index}`}
                          className="w-full h-56 object-contain mx-auto"
                        />
                      </div>
                      <div className="p-2.5 text-xs space-y-1">
                        <div className="font-bold text-slate-800">
                          Ảnh {img.index}: {img.filename} ({img.total_objects} đối tượng)
                        </div>
                        {img.detected_skus && Object.keys(img.detected_skus).length > 0 ? (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {Object.entries(img.detected_skus).map(([name, cnt]: [string, any]) => (
                              <span key={name} className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[11px] text-slate-700">
                                {name}: <b>{cnt}</b>
                              </span>
                            ))}
                          </div>
                        ) : (
                          <div className="text-[11px] text-slate-400 italic">Không phát hiện đối tượng nào</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-lg border border-slate-200 overflow-hidden bg-slate-900 shadow-inner">
                  <img
                    src={aiResultModal.result_image_url}
                    alt="AI Detection Bounding Boxes"
                    className="w-full max-h-[380px] object-contain mx-auto"
                  />
                </div>
              )}

              {/* KPI Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200">
                  <div className="text-[10px] text-emerald-700 font-semibold uppercase">🟢 Heineken + Tiger</div>
                  <div className="text-xl font-bold text-emerald-900 mt-0.5">
                    {aiResultModal.total_heineken} <span className="text-[11px] font-normal">mặt</span>
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-red-50 border border-red-200">
                  <div className="text-[10px] text-red-700 font-semibold uppercase">🔴 Bia Đối Thủ</div>
                  <div className="text-xl font-bold text-red-900 mt-0.5">
                    {aiResultModal.total_competitor} <span className="text-[11px] font-normal">mặt</span>
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-200">
                  <div className="text-[10px] text-blue-700 font-semibold uppercase">📦 Tổng Mặt Trưng Bày</div>
                  <div className="text-xl font-bold text-blue-900 mt-0.5">
                    {aiResultModal.total_facings} <span className="text-[11px] font-normal">mặt</span>
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200">
                  <div className="text-[10px] text-amber-700 font-semibold uppercase">🏆 Fair Share (FS %)</div>
                  <div className="text-xl font-bold text-amber-900 mt-0.5">
                    {aiResultModal.fair_share_percentage}%
                    <span className="ml-1 text-[10px] font-bold text-emerald-600 bg-emerald-100 px-1 py-0.5 rounded">
                      ĐẠT
                    </span>
                  </div>
                </div>
              </div>

              {/* Chi tiết từng SKU nhận diện được */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
                <div className="font-bold text-slate-800 text-[11px]">Chi tiết SKU AI nhận diện và đã điền vào form:</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-slate-700">
                  {Object.entries(aiResultModal.detected_skus || {}).map(([sku, count]: any, idx) => (
                    <div key={idx} className="flex items-center justify-between py-0.5 px-2 bg-white rounded border border-slate-100">
                      <span className="truncate pr-2">{sku}</span>
                      <span className="font-bold text-indigo-700">{typeof count === "number" ? `${count} nhãn` : String(count)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="p-3 bg-slate-100 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setAiResultModal(null)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-md shadow-xs cursor-pointer flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Hoàn tất & Tiếp tục khảo sát</span>
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Dispute Modal (Khiếu nại kết quả QC) */}
      {showDisputeModal && (
        <div
          onClick={() => setShowDisputeModal(false)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-lg w-full bg-white rounded-xl overflow-hidden shadow-2xl text-xs space-y-4"
          >
            <div className="flex items-center justify-between p-3.5 bg-gradient-to-r from-rose-700 to-rose-900 text-white font-bold">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4" />
                <span>KHIẾU NẠI KẾT QUẢ TỪ CHỐI (DISPUTE AUDIT)</span>
              </div>
              <button
                type="button"
                onClick={() => setShowDisputeModal(false)}
                className="p-1 hover:bg-white/20 rounded-full"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3">
              <div className="p-2.5 rounded bg-rose-50 border border-rose-200 text-rose-900">
                <span className="font-bold block text-[11px] mb-0.5">QC Ghi chú lý do từ chối:</span>
                <p className="text-[11px] italic">{currentAudit?.noteText || "Không đạt tiêu chuẩn khảo sát"}</p>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Nội dung giải trình / Lý do khiếu nại của KAS (*):
                </label>
                <textarea
                  rows={4}
                  value={disputeReason}
                  onChange={(e) => setDisputeReason(e.target.value)}
                  placeholder="Ví dụ: Đã kiểm tra lại quầy kệ thực tế, hình ảnh check-in đã bổ sung rõ nét hơn, mong QC xem xét duyệt lại..."
                  className="w-full p-2.5 bg-white border border-slate-300 rounded text-xs focus:ring-1 focus:ring-rose-500 focus:outline-none"
                />
              </div>

              <p className="text-[10px] text-slate-500">
                * Sau khi gửi khiếu nại, trạng thái sẽ chuyển sang <strong className="text-amber-700">DISPUTED</strong> để Quản trị viên/QC tiếp nhận và thẩm định lại.
              </p>
            </div>

            <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowDisputeModal(false)}
                className="px-4 py-2 border border-slate-300 hover:bg-slate-100 rounded font-semibold text-slate-700 cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleSubmitDispute}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded shadow-xs cursor-pointer flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Gửi khiếu nại lên QC</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
