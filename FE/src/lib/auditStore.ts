/**
 * Audit Workflow Store (Smollan Heineken MOFT)
 * Đồng bộ vòng đời kiểm toán giữa KAS Portal -> Admin QC -> HeiView Dashboard
 * 
 * Vòng đời 4 bước chuẩn:
 * 1. Cửa hàng chưa audit: Chỉ có thông tin cửa hàng, toàn bộ trường nhập liệu trống.
 * 2. KAS điền & bấm "LƯU LẠI & GỬI KẾT QUẢ": Đánh dấu "ĐÃ THỰC HIỆN" (Màu xanh dương) ở ngoài thẻ tác vụ.
 * 3. Dữ liệu truyền qua Admin: Admin/QC kiểm tra thông tin KAS đã làm và bấm "Phê duyệt (Approve)".
 * 4. Sau khi duyệt hoàn thành: Cửa hàng mới chính thức xuất hiện trên HeiView Dashboard.
 */

import { portalAuditApi } from "@/lib/api";

export interface SavedAudit {
  outletId: string;
  outletName: string;
  outletAddress: string;
  outletSegment: string;
  auditorName: string;
  status: "PENDING_QC" | "APPROVED" | "REJECTED" | "DISPUTED";
  disputeReason?: string;
  rejectReason?: string;
  revisitDate?: string;
  revisitReason?: string;
  replacedByOutletId?: string;
  auditDate: string;
  geoPoint: { lat: string; lng: string };
  photos: {
    overview: string[];
    selfie: string[];
    mainshelf: string[];
    posm: string[];
    checkin: string | null;
  };
  skuRows: any[];
  competitors: any[];
  prices: any[];
  kpiFeedback: Record<string, boolean>;
  noteText: string;
  updatedAt: string;
  fsScore?: number;
  nndPassedCount?: number;
  nndTotalCount?: number;
  pricePassedCount?: number;
  priceTotalCount?: number;
  perfectStore?: boolean;
}

export interface DraftAudit {
  outletId: string;
  outletName: string;
  outletAddress: string;
  outletSegment: string;
  auditDate: string;
  skuRows: any[];
  competitors: any[];
  prices: any[];
  noteText: string;
  kasFeedbackText?: string;
  photosCount: number;
  updatedAt: string;
}

export interface HistoryAuditItem {
  outletId: string;
  outletName: string;
  outletAddress: string;
  status: "DRAFT" | "PENDING_QC" | "APPROVED" | "REJECTED" | "DISPUTED";
  updatedAt: string;
}

const STORAGE_KEY = "moft_saved_audits_v2";
const DRAFT_KEY = "moft_audit_drafts_v1";
const PERIOD_LOCK_KEY = "moft_period_lock_status";
const OFFLINE_QUEUE_KEY = "moft_offline_sync_queue_v1";

// Helper lưu dữ liệu an toàn - Tự động nén và xử lý QuotaExceededError khi ảnh quá nặng
function safeSaveAudits(all: Record<string, SavedAudit>) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch (err: any) {
    console.warn("Storage quota exceeded! Executing auto-compression & storage trimming...", err);
    try {
      // Step 1: Nén / rút gọn các chuỗi Base64 ảnh quá lớn (>25KB)
      const cleaned: Record<string, SavedAudit> = JSON.parse(JSON.stringify(all));
      Object.values(cleaned).forEach((audit) => {
        if (audit.photos) {
          const shrink = (list: string[]) =>
            (list || []).slice(0, 3).map((item) => {
              if (item && item.startsWith("data:image") && item.length > 25000) {
                return item.substring(0, 20000);
              }
              return item;
            });
          audit.photos.overview = shrink(audit.photos.overview);
          audit.photos.mainshelf = shrink(audit.photos.mainshelf);
          audit.photos.selfie = shrink(audit.photos.selfie);
          audit.photos.posm = shrink(audit.photos.posm);
          if (audit.photos.checkin && audit.photos.checkin.length > 25000) {
            audit.photos.checkin = audit.photos.checkin.substring(0, 20000);
          }
        }
      });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
    } catch (e2) {
      try {
        // Step 2: Nếu vẫn vượt quá hạn mức 5MB của trình duyệt, giữ lại 5 bản ghi mới nhất và lược bỏ base64 ảnh cũ
        const minimal: Record<string, SavedAudit> = {};
        const entries = Object.entries(all);
        const recent = entries.slice(-5);
        recent.forEach(([id, item]) => {
          minimal[id] = {
            ...item,
            photos: { overview: [], selfie: [], mainshelf: [], posm: [], checkin: null },
          };
        });
        localStorage.setItem(STORAGE_KEY, JSON.stringify(minimal));
      } catch (e3) {
        console.error("Không thể ghi vào localStorage:", e3);
      }
    }
  }
}

export const auditStore = {
  // Lấy tất cả bản ghi audit đã lưu
  getAll(): Record<string, SavedAudit> {
    if (typeof window === "undefined") return {};
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  },

  // Lấy audit của 1 cửa hàng
  getByOutletId(outletId: string): SavedAudit | null {
    const all = this.getAll();
    return all[outletId] || null;
  },

  // Đồng bộ dữ liệu thực tế từ MySQL (kas_portal_audits) về thiết bị hiện tại.
  // Nguồn sự thật là MySQL: nếu Admin đã xóa cửa hàng hoặc xóa dữ liệu trên DB, cache cũ trên trình duyệt sẽ được dọn sạch theo.
  async syncFromServer(): Promise<Record<string, SavedAudit>> {
    if (typeof window === "undefined") return {};
    try {
      const res = await portalAuditApi.list();
      if (res.success && Array.isArray(res.data)) {
        const synced: Record<string, SavedAudit> = {};
        res.data.forEach((srv: any) => {
          if (!srv?.outletId) return;
          synced[String(srv.outletId)] = {
            outletId: String(srv.outletId),
            outletName: srv.outletName || `Cửa hàng ${srv.outletId}`,
            outletAddress: srv.outletAddress || "",
            outletSegment: srv.outletSegment || "Mini",
            auditorName: srv.auditorName || "KAS Field",
            status: srv.status || "PENDING_QC",
            auditDate: srv.auditDate || new Date().toISOString().slice(0, 10),
            geoPoint: srv.geoPoint || { lat: "", lng: "" },
            photos: srv.photos || { overview: [], selfie: [], mainshelf: [], posm: [], checkin: null },
            skuRows: Array.isArray(srv.skuRows) ? srv.skuRows : [],
            competitors: Array.isArray(srv.competitors) ? srv.competitors : [],
            prices: Array.isArray(srv.prices) ? srv.prices : [],
            kpiFeedback: srv.kpiFeedback || {},
            noteText: srv.noteText || "",
            rejectReason: srv.rejectReason || undefined,
            revisitDate: srv.revisitDate || undefined,
            revisitReason: srv.revisitReason || undefined,
            updatedAt: srv.updatedAt || new Date().toISOString(),
            fsScore: typeof srv.fsScore === "number" ? srv.fsScore : undefined,
            nndPassedCount: typeof srv.nndPassedCount === "number" ? srv.nndPassedCount : undefined,
            nndTotalCount: typeof srv.nndTotalCount === "number" ? srv.nndTotalCount : undefined,
            pricePassedCount: typeof srv.pricePassedCount === "number" ? srv.pricePassedCount : undefined,
            priceTotalCount: typeof srv.priceTotalCount === "number" ? srv.priceTotalCount : undefined,
            perfectStore: typeof srv.perfectStore === "boolean" ? srv.perfectStore : undefined,
          };
        });
        const prevRaw = localStorage.getItem(STORAGE_KEY) || "";
        const nextRaw = JSON.stringify(synced);
        safeSaveAudits(synced);
        if (prevRaw !== nextRaw) {
          window.dispatchEvent(new CustomEvent("moft_audit_updated", { detail: { synced: true } }));
        }
        return synced;
      }
    } catch {
      // fallback giữ cache localStorage khi offline
    }
    return this.getAll();
  },

  // Dọn các bản nháp của những cửa hàng không còn tồn tại trong danh sách được phân bổ
  pruneDrafts(validOutletIds: Set<string>) {
    if (typeof window === "undefined") return;
    const drafts = this.getAllDrafts();
    let changed = false;
    Object.keys(drafts).forEach((id) => {
      if (!validOutletIds.has(id)) {
        delete drafts[id];
        changed = true;
      }
    });
    if (changed) {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(drafts));
      } catch {
        // ignore
      }
    }
  },

  // KAS nộp bài kiểm toán -> Chuyển sang PENDING_QC & đồng bộ ngay vào MySQL (hoặc đẩy vào Hàng đợi Offline)
  saveKasAudit(audit: Omit<SavedAudit, "updatedAt" | "status"> & { status?: SavedAudit["status"] }) {
    if (typeof window === "undefined") return;
    const all = this.getAll();
    const finalAudit: SavedAudit = {
      ...audit,
      status: audit.status || "PENDING_QC",
      updatedAt: new Date().toISOString(),
    };
    all[audit.outletId] = finalAudit;
    safeSaveAudits(all);

    // Tự động xóa bản nháp sau khi đã nộp chính thức
    this.deleteDraft(audit.outletId);

    // Đẩy lên MySQL; nếu đang mất mạng hoặc lỗi mạng -> lưu vào Hàng đợi Offline để tự đồng bộ lại
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      this.enqueueOfflineAudit(finalAudit);
    } else {
      portalAuditApi
        .upsert(finalAudit)
        .then((res) => {
          if (res?.success) {
            this.removeFromOfflineQueue(finalAudit.outletId);
          } else {
            this.enqueueOfflineAudit(finalAudit);
          }
        })
        .catch(() => {
          this.enqueueOfflineAudit(finalAudit);
        });
    }

    // Bắn event để các tab hoặc component khác cập nhật realtime
    window.dispatchEvent(new CustomEvent("moft_audit_updated", { detail: { outletId: audit.outletId, status: finalAudit.status } }));
    return finalAudit;
  },

  // ===== HÀNG ĐỢI ĐỒNG BỘ OFFLINE (OFFLINE-FIRST SYNC QUEUE) =====
  getOfflineQueue(): SavedAudit[] {
    if (typeof window === "undefined") return [];
    try {
      const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },

  enqueueOfflineAudit(audit: SavedAudit) {
    if (typeof window === "undefined") return;
    const queue = this.getOfflineQueue().filter((item) => item.outletId !== audit.outletId);
    queue.push(audit);
    try {
      localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
    } catch {
      // Nếu đầy bộ nhớ, chỉ giữ thông tin gọn để đảm bảo không mất kết quả
      const lightAudit: SavedAudit = {
        ...audit,
        photos: { overview: [], selfie: [], mainshelf: [], posm: [], checkin: null },
      };
      try {
        localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify([...queue.slice(0, -1), lightAudit]));
      } catch {
        // ignore
      }
    }
    window.dispatchEvent(new CustomEvent("moft_offline_queue_changed", { detail: { count: queue.length } }));
  },

  removeFromOfflineQueue(outletId: string) {
    if (typeof window === "undefined") return;
    const prev = this.getOfflineQueue();
    const next = prev.filter((item) => item.outletId !== outletId);
    if (next.length !== prev.length) {
      try {
        localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      window.dispatchEvent(new CustomEvent("moft_offline_queue_changed", { detail: { count: next.length } }));
    }
  },

  async syncOfflineQueue(): Promise<{ synced: number; failed: number }> {
    if (typeof window === "undefined") return { synced: 0, failed: 0 };
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      return { synced: 0, failed: this.getOfflineQueue().length };
    }
    const queue = this.getOfflineQueue();
    if (queue.length === 0) return { synced: 0, failed: 0 };

    let synced = 0;
    const remaining: SavedAudit[] = [];

    for (const item of queue) {
      try {
        const res = await portalAuditApi.upsert(item);
        if (res?.success) {
          synced++;
        } else {
          remaining.push(item);
        }
      } catch {
        remaining.push(item);
      }
    }

    try {
      localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(remaining));
    } catch {
      // ignore
    }
    window.dispatchEvent(new CustomEvent("moft_offline_queue_changed", { detail: { count: remaining.length } }));
    if (synced > 0) {
      window.dispatchEvent(new CustomEvent("moft_audit_updated", { detail: { synced: true } }));
    }
    return { synced, failed: remaining.length };
  },

  // === QUẢN LÝ BẢN NHÁP (AUTO-SAVE DRAFT) & CRUD ===
  getAllDrafts(): Record<string, DraftAudit> {
    if (typeof window === "undefined") return {};
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  },

  getDraft(outletId: string): DraftAudit | null {
    const all = this.getAllDrafts();
    return all[outletId] || null;
  },

  saveDraft(draft: Omit<DraftAudit, "updatedAt">) {
    if (typeof window === "undefined") return null;
    const all = this.getAllDrafts();
    const item: DraftAudit = {
      ...draft,
      updatedAt: new Date().toISOString(),
    };
    all[draft.outletId] = item;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(all));
      window.dispatchEvent(new CustomEvent("moft_audit_updated", { detail: { outletId: draft.outletId, status: "DRAFT" } }));
    } catch (e) {
      console.warn("Không thể lưu nháp localStorage:", e);
    }
    return item;
  },

  deleteDraft(outletId: string) {
    if (typeof window === "undefined") return;
    const all = this.getAllDrafts();
    if (all[outletId]) {
      delete all[outletId];
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(all));
        window.dispatchEvent(new CustomEvent("moft_audit_updated", { detail: { outletId, status: "DRAFT_DELETED" } }));
      } catch {}
    }
  },

  deleteAudit(outletId: string) {
    if (typeof window === "undefined") return;
    const all = this.getAll();
    if (all[outletId]) {
      delete all[outletId];
      safeSaveAudits(all);
      window.dispatchEvent(new CustomEvent("moft_audit_updated", { detail: { outletId, status: "DELETED" } }));
    }
    this.deleteDraft(outletId);
    portalAuditApi.remove(outletId).catch(() => {});
  },

  // Danh sách Lịch sử kết hợp: Đang làm dở (DRAFT) + Đã làm (PENDING_QC / APPROVED / REJECTED) kèm thời gian
  getHistoryList(): HistoryAuditItem[] {
    const drafts = this.getAllDrafts();
    const audits = this.getAll();
    const list: HistoryAuditItem[] = [];

    Object.values(drafts).forEach((d) => {
      list.push({
        outletId: d.outletId,
        outletName: d.outletName,
        outletAddress: d.outletAddress,
        status: "DRAFT",
        updatedAt: d.updatedAt,
      });
    });

    Object.values(audits).forEach((a) => {
      if (!drafts[a.outletId]) {
        list.push({
          outletId: a.outletId,
          outletName: a.outletName,
          outletAddress: a.outletAddress,
          status: a.status,
          updatedAt: a.updatedAt,
        });
      }
    });

    return list.sort((x, y) => new Date(y.updatedAt).getTime() - new Date(x.updatedAt).getTime());
  },

  // Admin / QC phê duyệt bản ghi -> Chuyển sang APPROVED (đủ điều kiện lên HeiView) & lưu MySQL
  approveAudit(outletId: string) {
    if (typeof window === "undefined") return;
    const all = this.getAll();
    if (all[outletId]) {
      all[outletId].status = "APPROVED";
      all[outletId].updatedAt = new Date().toISOString();
      safeSaveAudits(all);
    }
    portalAuditApi.decide(outletId, { status: "APPROVED" }).catch(() => {});
    window.dispatchEvent(new CustomEvent("moft_audit_updated", { detail: { outletId, status: "APPROVED" } }));
    return all[outletId] || null;
  },

  // Admin / QC từ chối bản ghi -> Chuyển sang REJECTED kèm lý do & lưu MySQL
  rejectAudit(outletId: string, reason?: string) {
    if (typeof window === "undefined") return;
    const all = this.getAll();
    if (all[outletId]) {
      all[outletId].status = "REJECTED";
      all[outletId].rejectReason = reason;
      all[outletId].updatedAt = new Date().toISOString();
      if (reason) {
        all[outletId].noteText = (all[outletId].noteText ? all[outletId].noteText + " | " : "") + `QC Từ chối: ${reason}`;
      }
      safeSaveAudits(all);
    }
    portalAuditApi.decide(outletId, { status: "REJECTED", reject_reason: reason }).catch(() => {});
    window.dispatchEvent(new CustomEvent("moft_audit_updated", { detail: { outletId, status: "REJECTED" } }));
    return all[outletId] || null;
  },

  // KAS gửi Khiếu nại (Dispute) khi bị QC từ chối & lưu MySQL
  submitDispute(outletId: string, reason: string) {
    if (typeof window === "undefined") return;
    const all = this.getAll();
    if (all[outletId]) {
      all[outletId].status = "DISPUTED";
      all[outletId].disputeReason = reason;
      all[outletId].updatedAt = new Date().toISOString();
      safeSaveAudits(all);
    }
    portalAuditApi.decide(outletId, { status: "DISPUTED", reject_reason: reason }).catch(() => {});
    window.dispatchEvent(new CustomEvent("moft_audit_updated", { detail: { outletId, status: "DISPUTED" } }));
    return all[outletId] || null;
  },

  // Hẹn lịch viếng thăm lại (Revisit) -> Đồng bộ MySQL hoặc đẩy Hàng đợi Offline
  revisitAudit(
    outletId: string,
    revisitDate: string,
    reason: string,
    meta?: { outletName?: string; outletAddress?: string; outletSegment?: string; auditorName?: string }
  ) {
    if (typeof window === "undefined") return;
    const all = this.getAll();
    if (!all[outletId]) {
      all[outletId] = {
        outletId,
        outletName: meta?.outletName || "Cửa hàng hẹn Revisit",
        outletAddress: meta?.outletAddress || "",
        outletSegment: meta?.outletSegment || "",
        auditorName: meta?.auditorName || "Đoàn Anh Quân",
        status: "PENDING_QC",
        auditDate: new Date().toISOString(),
        geoPoint: { lat: "0", lng: "0" },
        photos: { overview: [], selfie: [], mainshelf: [], posm: [], checkin: null },
        skuRows: [],
        competitors: [],
        prices: [],
        kpiFeedback: {},
        noteText: `Hẹn Revisit ngày ${revisitDate}: ${reason}`,
        updatedAt: new Date().toISOString(),
        revisitDate,
        revisitReason: reason,
      };
    } else {
      all[outletId].revisitDate = revisitDate;
      all[outletId].revisitReason = reason;
      if (meta?.outletName && all[outletId].outletName === "Cửa hàng hẹn Revisit") {
        all[outletId].outletName = meta.outletName;
      }
      all[outletId].noteText = `Hẹn Revisit ngày ${revisitDate}: ${reason}`;
      all[outletId].updatedAt = new Date().toISOString();
    }
    safeSaveAudits(all);

    const record = all[outletId];
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      this.enqueueOfflineAudit(record);
    } else {
      portalAuditApi
        .upsert(record)
        .then((res) => {
          if (!res?.success) this.enqueueOfflineAudit(record);
        })
        .catch(() => this.enqueueOfflineAudit(record));
    }

    window.dispatchEvent(new CustomEvent("moft_audit_updated", { detail: { outletId, status: record.status } }));
  },

  // Đổi cửa hàng thay thế (Replace Outlet) -> Đồng bộ MySQL hoặc đẩy Hàng đợi Offline
  replaceOutlet(
    oldOutletId: string,
    newOutletId: string,
    reason: string,
    meta?: { outletName?: string; outletAddress?: string; outletSegment?: string; auditorName?: string }
  ) {
    if (typeof window === "undefined") return;
    const all = this.getAll();
    if (!all[oldOutletId]) {
      all[oldOutletId] = {
        outletId: oldOutletId,
        outletName: meta?.outletName || "Cửa hàng đã thay thế",
        outletAddress: meta?.outletAddress || "",
        outletSegment: meta?.outletSegment || "",
        auditorName: meta?.auditorName || "Đoàn Anh Quân",
        status: "REJECTED",
        auditDate: new Date().toISOString(),
        geoPoint: { lat: "0", lng: "0" },
        photos: { overview: [], selfie: [], mainshelf: [], posm: [], checkin: null },
        skuRows: [],
        competitors: [],
        prices: [],
        kpiFeedback: {},
        noteText: `Đã đổi sang CH thay thế: ${newOutletId}. Lý do: ${reason}`,
        updatedAt: new Date().toISOString(),
        replacedByOutletId: newOutletId,
      };
    } else {
      all[oldOutletId].replacedByOutletId = newOutletId;
      all[oldOutletId].noteText = (all[oldOutletId].noteText ? all[oldOutletId].noteText + " | " : "") + `Đã đổi sang CH thay thế: ${newOutletId}. Lý do: ${reason}`;
      all[oldOutletId].updatedAt = new Date().toISOString();
    }
    safeSaveAudits(all);

    const record = all[oldOutletId];
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      this.enqueueOfflineAudit(record);
    } else {
      portalAuditApi
        .upsert(record)
        .then((res) => {
          if (!res?.success) this.enqueueOfflineAudit(record);
        })
        .catch(() => this.enqueueOfflineAudit(record));
    }

    window.dispatchEvent(new CustomEvent("moft_audit_updated", { detail: { outletId: oldOutletId, status: "REPLACED" } }));
  },

  // Kiểm tra trạng thái Khóa kỳ nghiệm thu (Period Lock)
  isPeriodLocked(): boolean {
    if (typeof window === "undefined") return false;
    return localStorage.getItem(PERIOD_LOCK_KEY) === "LOCKED";
  },

  // Admin Khóa / Mở khóa kỳ nghiệm thu
  setPeriodLock(locked: boolean) {
    if (typeof window === "undefined") return;
    localStorage.setItem(PERIOD_LOCK_KEY, locked ? "LOCKED" : "UNLOCKED");
    window.dispatchEvent(new CustomEvent("moft_period_lock_changed", { detail: { locked } }));
  },

  // Kiểm tra KAS đã làm khảo sát chưa
  isAuditedByKas(outletId: string): boolean {
    const audit = this.getByOutletId(outletId);
    return Boolean(audit && (audit.status === "PENDING_QC" || audit.status === "APPROVED" || audit.status === "DISPUTED"));
  },

  // Kiểm tra Admin đã duyệt thành công chưa (điều kiện để lên HeiView)
  isApprovedByQc(outletId: string): boolean {
    const audit = this.getByOutletId(outletId);
    return Boolean(audit && audit.status === "APPROVED");
  },
};
