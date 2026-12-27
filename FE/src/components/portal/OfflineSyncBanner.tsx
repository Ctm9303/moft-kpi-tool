"use client";

import React, { useEffect, useState, useCallback } from "react";
import { WifiOff, CloudUpload, RefreshCw, CheckCircle2 } from "lucide-react";
import { auditStore } from "@/lib/auditStore";
import { useToast } from "@/components/ui/Toast";

export function OfflineSyncBanner() {
  const { success, info } = useToast();
  const [isOnline, setIsOnline] = useState(true);
  const [queueCount, setQueueCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);

  const refreshQueue = useCallback(() => {
    setQueueCount(auditStore.getOfflineQueue().length);
  }, []);

  const handleSyncNow = useCallback(
    async (silentIfEmpty = false) => {
      if (isSyncing) return;
      const pending = auditStore.getOfflineQueue().length;
      if (pending === 0) {
        if (!silentIfEmpty) setQueueCount(0);
        return;
      }
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        info("Chưa có kết nối mạng", `Còn ${pending} phiếu khảo sát đang lưu tạm trên thiết bị.`);
        return;
      }
      setIsSyncing(true);
      try {
        const res = await auditStore.syncOfflineQueue();
        refreshQueue();
        if (res.synced > 0) {
          success(
            "Đồng bộ Offline thành công!",
            `Đã đẩy ${res.synced} phiếu khảo sát lên máy chủ MySQL${res.failed > 0 ? ` (còn ${res.failed} phiếu chưa gửi được)` : ""}.`
          );
        } else if (res.failed > 0 && !silentIfEmpty) {
          info("Chưa thể kết nối máy chủ", `Còn ${res.failed} phiếu trong hàng đợi, sẽ tự động thử lại.`);
        }
      } finally {
        setIsSyncing(false);
      }
    },
    [isSyncing, refreshQueue, success, info]
  );

  useEffect(() => {
    setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    refreshQueue();

    const onOnline = () => {
      setIsOnline(true);
      handleSyncNow(true);
    };
    const onOffline = () => {
      setIsOnline(false);
      refreshQueue();
    };
    const onQueueChange = () => refreshQueue();

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener("moft_offline_queue_changed", onQueueChange);

    // Tự động thử đồng bộ nếu vừa mở app có mạng mà vẫn còn hàng đợi từ phiên trước
    if (typeof navigator !== "undefined" && navigator.onLine && auditStore.getOfflineQueue().length > 0) {
      handleSyncNow(true);
    }

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("moft_offline_queue_changed", onQueueChange);
    };
  }, [refreshQueue, handleSyncNow]);

  if (isOnline && queueCount === 0) return null;

  return (
    <div
      className={`px-3 py-2 text-[11px] font-semibold flex items-center justify-between gap-2 border-b ${
        !isOnline
          ? "bg-rose-600 text-white border-rose-700"
          : "bg-amber-50 text-amber-900 border-amber-300"
      }`}
    >
      <div className="flex items-center gap-2 min-w-0">
        {!isOnline ? (
          <WifiOff className="w-4 h-4 shrink-0" />
        ) : (
          <CloudUpload className="w-4 h-4 text-amber-600 shrink-0" />
        )}
        <span className="truncate">
          {!isOnline
            ? `Đang ngoại tuyến (Offline) — Kết quả sẽ lưu tạm trên máy${queueCount > 0 ? ` (${queueCount} phiếu chờ gửi)` : ""}`
            : `Có ${queueCount} phiếu khảo sát Offline đang chờ đồng bộ lên máy chủ`}
        </span>
      </div>

      {isOnline && queueCount > 0 && (
        <button
          type="button"
          onClick={() => handleSyncNow(false)}
          disabled={isSyncing}
          className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-60 transition"
        >
          {isSyncing ? (
            <>
              <RefreshCw className="w-3 h-3 animate-spin" />
              Đang đồng bộ...
            </>
          ) : (
            <>
              <CheckCircle2 className="w-3 h-3" />
              Đồng bộ ngay
            </>
          )}
        </button>
      )}
    </div>
  );
}
