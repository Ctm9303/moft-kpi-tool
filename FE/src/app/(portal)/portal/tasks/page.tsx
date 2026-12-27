"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  Search,
  Map as MapIcon,
  Home,
  Store,
  Package,
  User,
  Calendar,
  Menu,
  CheckCircle2,
  Clock,
  ArrowRight,
  Trash2,
  FileEdit,
  BarChart3,
  History,
  MapPin,
  Navigation,
  ExternalLink,
  X,
  Loader2,
} from "lucide-react";
import { adminApi, staffOrgApi, geoApi } from "@/lib/api";
import { auditStore } from "@/lib/auditStore";
import { useToast } from "@/components/ui/Toast";
import {
  optimizeRouteNearestNeighbor,
  OptimizedRouteResult,
  hasValidCoords,
  haversineKm,
} from "@/lib/routeOptimizer";
import type { RouteMapStop } from "@/components/map/SurveyRouteMap";

const SurveyRouteMap = dynamic(() => import("@/components/map/SurveyRouteMap"), {
  ssr: false,
  loading: () => (
    <div className="h-[320px] rounded-2xl border border-emerald-200 bg-white flex items-center justify-center text-xs text-slate-500">
      <Loader2 className="w-4 h-4 animate-spin mr-2 text-emerald-600" />
      Đang tải bản đồ OpenStreetMap...
    </div>
  ),
});

interface TaskOutlet {
  id: string;
  name: string;
  address: string;
  toVisit: number;
  channel: string;
  segment: string;
  tier: string;
  leadBrand: string;
  nnd: string;
  outletType: string;
  area: string;
  bu: string;
  recommendedTime: string;
  auditProgram: string;
  status: "PENDING" | "COMPLETED";
  latitude?: number | null;
  longitude?: number | null;
}

export default function PortalTasksPage() {
  const router = useRouter();
  const { success, info } = useToast();
  const [tasks, setTasks] = useState<TaskOutlet[]>([]);
  const [isLoadingTasks, setIsLoadingTasks] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "DRAFT" | "PENDING" | "DONE">("ALL");
  const [activeTab, setActiveTab] = useState<"HOME" | "STORES" | "PRODUCTS" | "ACCOUNT">("STORES");
  const [auditVersion, setAuditVersion] = useState(0);
  const [mounted, setMounted] = useState(false);

  // Feature #1 & OpenStreetMap: Tối ưu lộ trình (gần nhất -> xa nhất) + Bản đồ OSRM Multi-Waypoint trong app
  const [routeOrigin, setRouteOrigin] = useState<{ lat: number; lng: number; label: string } | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [showOriginPicker, setShowOriginPicker] = useState(false);
  const [showRouteMap, setShowRouteMap] = useState(true);
  const [focusedOutletId, setFocusedOutletId] = useState<string | null>(null);
  const [focusNonce, setFocusNonce] = useState(0);
  const [osrmRoute, setOsrmRoute] = useState<{
    geometry: [number, number][];
    totalKm: number;
    totalMinutes: number;
    fallback: boolean;
    source: string;
    legKmByStopId: Record<string, number>;
  } | null>(null);
  const [isFetchingOsrm, setIsFetchingOsrm] = useState(false);
  const mapSectionRef = useRef<HTMLDivElement | null>(null);
  const autoGeocodedOnceRef = useRef(false);

  // Lắng nghe sự kiện khi KAS vừa hoàn tất và lưu bài audit
  useEffect(() => {
    setMounted(true);
    auditStore.syncFromServer().then(() => setAuditVersion((v) => v + 1)).catch(() => {});
    const handleUpdate = () => setAuditVersion((v) => v + 1);
    window.addEventListener("moft_audit_updated", handleUpdate);
    window.addEventListener("focus", handleUpdate);
    return () => {
      window.removeEventListener("moft_audit_updated", handleUpdate);
      window.removeEventListener("focus", handleUpdate);
    };
  }, []);

  // KAS Portal CHỈ tải danh sách cửa hàng thực tế ĐÃ ĐƯỢC PHÂN BỔ (ToVisit / Nhân viên) từ MySQL
  useEffect(() => {
    let cancelled = false;
    async function loadTasks() {
      setIsLoadingTasks(true);
      setLoadError(null);
      const baseTasks: TaskOutlet[] = [];

      const fetchMyStoresWithRetry = async () => {
        try {
          const r1 = await staffOrgApi.getPortalMyStores();
          if (r1?.success && Array.isArray(r1.data)) return r1;
        } catch {
          // Render Free Tier có thể đang khởi động lại (cold-start) -> thử lại lần 2 sau 2.5s
        }
        await new Promise((r) => setTimeout(r, 2500));
        return await staffOrgApi.getPortalMyStores();
      };

      try {
        const res = await fetchMyStoresWithRetry();
        if (cancelled) return;
        if (res.success && Array.isArray(res.data)) {
          res.data.forEach((s: any) => {
            const code = String(s.outlet_code || s.outlet_id);
            if (!baseTasks.some((t) => t.id === code)) {
              baseTasks.push({
                id: code,
                name: s.outlet_name || `Cửa hàng ${code}`,
                address: s.address || "",
                toVisit: Number(s.tovisit_type) || 1,
                channel: s.channel || s.segment || "Mini",
                segment: s.segment || "Mini",
                tier: s.tier || "Gold",
                leadBrand: "HEINEKEN SILVER",
                nnd: "Theo phân bổ sản phẩm & Target kỳ hiện tại",
                outletType: s.account || "Key Account",
                area: s.area || "GHCM",
                bu: s.region || "",
                recommendedTime: "08h-18h",
                auditProgram: "HVN EOE",
                status: "PENDING",
                latitude: s.latitude != null ? Number(s.latitude) : null,
                longitude: s.longitude != null ? Number(s.longitude) : null,
              });
            }
          });

          // Nếu API /my-stores chưa trả kèm tọa độ (Render chưa deploy bản mới), tự bổ sung tọa độ từ /admin/outlets
          const needCoords = baseTasks.some((t) => !hasValidCoords(t));
          if (needCoords && baseTasks.length > 0) {
            try {
              const outRes = await adminApi.getOutlets({ per_page: 200 });
              if (outRes?.success && Array.isArray(outRes.data)) {
                const coordMap: Record<string, { lat: number; lng: number }> = {};
                outRes.data.forEach((o: any) => {
                  const lat = Number(o.latitude);
                  const lng = Number(o.longitude);
                  if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) > 0.1 && Math.abs(lng) > 0.1) {
                    coordMap[String(o.id)] = { lat, lng };
                  }
                });
                baseTasks.forEach((t) => {
                  if (!hasValidCoords(t) && coordMap[t.id]) {
                    t.latitude = coordMap[t.id].lat;
                    t.longitude = coordMap[t.id].lng;
                  }
                });
              }
            } catch {
              // ignore
            }
          }

          // Dọn bản nháp cũ của các cửa hàng đã bị xóa khỏi danh sách phân bổ
          auditStore.pruneDrafts(new Set(baseTasks.map((t) => t.id)));
        } else {
          setLoadError(res?.message || "Máy chủ Backend đang khởi động lại, vui lòng bấm Tải lại.");
        }
      } catch {
        if (!cancelled) {
          setLoadError("Máy chủ Backend (Render) đang khởi động lại sau khi nghỉ (~20 giây). Bấm Tải lại ngay bên dưới.");
        }
      } finally {
        if (!cancelled) setIsLoadingTasks(false);
      }

      // Bổ sung các cửa hàng thay thế (Replace Outlet) nếu KAS vừa thực hiện ngoại lệ trên cửa hàng còn tồn tại
      const allAudits = auditStore.getAll();
      Object.values(allAudits).forEach((aud) => {
        if (aud.replacedByOutletId && !baseTasks.some((t) => t.id === aud.replacedByOutletId)) {
          baseTasks.push({
            id: aud.replacedByOutletId,
            name: `CH Thay Thế [${aud.replacedByOutletId}]`,
            address: "Cửa hàng dự phòng kích hoạt thay thế",
            toVisit: 1,
            channel: "Mini",
            segment: "Mini",
            tier: "Gold",
            leadBrand: "HEINEKEN SILVER",
            nnd: "Theo phân bổ sản phẩm & Target kỳ hiện tại",
            outletType: "Backup Outlet",
            area: "GHCM",
            bu: "",
            recommendedTime: "08h-18h",
            auditProgram: "HVN EOE (Dự phòng)",
            status: "PENDING",
          });
        }
      });
      setTasks(baseTasks);

      // Tự động gọi OpenStreetMap Nominatim bổ sung tọa độ cho các CH có địa chỉ nhưng chưa có lat/lng (1 lần/phiên)
      if (!autoGeocodedOnceRef.current) {
        const missingCoordIds = baseTasks
          .filter((t) => !hasValidCoords(t) && t.address && t.address.trim().length > 3)
          .map((t) => t.id);
        if (missingCoordIds.length > 0) {
          autoGeocodedOnceRef.current = true;
          geoApi
            .geocodeOutlets(missingCoordIds, 10)
            .then((geoRes) => {
              if (geoRes?.success && Array.isArray(geoRes.data?.updated) && geoRes.data.updated.length > 0) {
                const coordById: Record<string, { lat: number; lng: number }> = {};
                geoRes.data.updated.forEach((u: any) => {
                  coordById[String(u.id)] = { lat: Number(u.latitude), lng: Number(u.longitude) };
                });
                setTasks((prev) =>
                  prev.map((t) =>
                    coordById[t.id]
                      ? { ...t, latitude: coordById[t.id].lat, longitude: coordById[t.id].lng }
                      : t
                  )
                );
              }
            })
            .catch(() => {});
        }
      }
    }
    loadTasks();
    return () => {
      cancelled = true;
    };
  }, [auditVersion, reloadNonce]);

  // Hàm định vị GPS thực tế để sắp xếp lộ trình ngắn nhất (Nearest Neighbor + Haversine)
  const handleOptimizeRouteByGps = () => {
    if (typeof window === "undefined") return;
    if (!navigator.geolocation) {
      setShowOriginPicker(true);
      info("Thiết bị không hỗ trợ GPS", "Vui lòng chọn điểm xuất phát nhanh bên dưới.");
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        setShowOriginPicker(false);
        setRouteOrigin({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: `GPS hiện tại (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`,
        });
        success("Đã tối ưu lộ trình GPS!", "Danh sách cửa hàng đã được sắp xếp theo thứ tự đường đi ngắn nhất.");
      },
      () => {
        setIsLocating(false);
        setShowOriginPicker(true);
        info("Không lấy được GPS trình duyệt", "Bạn có thể chọn nhanh điểm xuất phát (TP.HCM / Hà Nội) để xem lộ trình tối ưu.");
      },
      { enableHighAccuracy: true, timeout: 7000 }
    );
  };

  // Tự động kích hoạt khi đi từ thẻ "Lộ trình GPS" (?optimize=1)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("optimize") === "1") {
      handleOptimizeRouteByGps();
    }
  }, []);

  // Filter tasks by code, name, and status pill
  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const hasDraft = mounted ? Boolean(auditStore.getDraft(t.id)) : false;
      const isDone = (mounted && auditStore.isAuditedByKas(t.id)) || t.status === "COMPLETED";
      if (statusFilter === "DRAFT" && !hasDraft) return false;
      if (statusFilter === "DONE" && !isDone) return false;
      if (statusFilter === "PENDING" && (isDone || hasDraft)) return false;

      if (!searchTerm.trim()) return true;
      const term = searchTerm.toLowerCase().trim();
      return (
        t.id.toLowerCase().includes(term) ||
        t.name.toLowerCase().includes(term) ||
        t.address.toLowerCase().includes(term) ||
        t.leadBrand.toLowerCase().includes(term)
      );
    });
  }, [tasks, searchTerm, statusFilter, auditVersion, mounted]);

  // Kết quả tối ưu lộ trình Nearest Neighbor (Haversine) trên danh sách hiện tại
  const optimizedRoute: OptimizedRouteResult<TaskOutlet> | null = useMemo(() => {
    if (!routeOrigin || filteredTasks.length === 0) return null;
    return optimizeRouteNearestNeighbor(routeOrigin.lat, routeOrigin.lng, filteredTasks, routeOrigin.label);
  }, [routeOrigin, filteredTasks]);

  const displayedTasks = useMemo(() => {
    if (!optimizedRoute) return filteredTasks;
    return optimizedRoute.ordered.map((o) => o.stop);
  }, [optimizedRoute, filteredTasks]);

  const stopMetaById = useMemo(() => {
    const map: Record<string, { order: number; legKm: number | null; fromStartKm: number | null }> = {};
    if (optimizedRoute) {
      optimizedRoute.ordered.forEach((o) => {
        map[o.stop.id] = {
          order: o.order,
          legKm: osrmRoute?.legKmByStopId?.[o.stop.id] ?? o.legKm,
          fromStartKm: o.distanceFromStartKm,
        };
      });
    } else {
      displayedTasks.forEach((t, idx) => {
        map[t.id] = {
          order: idx + 1,
          legKm: osrmRoute?.legKmByStopId?.[t.id] ?? null,
          fromStartKm: null,
        };
      });
    }
    return map;
  }, [optimizedRoute, displayedTasks, osrmRoute]);

  // Gọi Backend OSRM Multi-Waypoint (/api/v1/geo/route) để vẽ đường thực tế theo mặt đường phố + tự dự phòng Haversine
  const geoKey = useMemo(() => {
    const validStops = displayedTasks.filter(hasValidCoords);
    const originPart = routeOrigin ? `${routeOrigin.lat.toFixed(4)},${routeOrigin.lng.toFixed(4)}` : "none";
    return `${originPart}|${validStops.map((s) => `${s.id}:${s.latitude},${s.longitude}`).join(";")}`;
  }, [displayedTasks, routeOrigin]);

  useEffect(() => {
    const validStops = displayedTasks.filter(hasValidCoords);
    const waypoints: Array<{ id?: string; name?: string; lat: number; lng: number }> = [];
    if (routeOrigin) {
      waypoints.push({ id: "__origin__", name: routeOrigin.label, lat: routeOrigin.lat, lng: routeOrigin.lng });
    }
    validStops.forEach((s) => {
      waypoints.push({ id: s.id, name: s.name, lat: Number(s.latitude), lng: Number(s.longitude) });
    });

    if (waypoints.length < 2) {
      setOsrmRoute(null);
      return;
    }

    let cancelled = false;
    setIsFetchingOsrm(true);

    const buildHaversineFallback = () => {
      let total = 0;
      const legKmByStopId: Record<string, number> = {};
      const poly: [number, number][] = [];
      waypoints.forEach((wp, i) => {
        poly.push([wp.lat, wp.lng]);
        if (i > 0) {
          const dist = haversineKm(waypoints[i - 1].lat, waypoints[i - 1].lng, wp.lat, wp.lng);
          total += dist;
          if (wp.id && wp.id !== "__origin__") legKmByStopId[wp.id] = dist;
        }
      });
      const rounded = Math.round(total * 10) / 10;
      return {
        geometry: poly,
        totalKm: rounded,
        totalMinutes: Math.max(1, Math.round((rounded / 25) * 60)),
        fallback: true,
        source: "haversine_fallback",
        legKmByStopId,
      };
    };

    const fetchRoute = async () => {
      // 1. Ưu tiên gọi Backend /api/v1/geo/route
      try {
        const res = await geoApi.calculateRoute(waypoints, false);
        if (res?.success && res.data && Array.isArray(res.data.geometry) && res.data.geometry.length >= 2) {
          const d = res.data;
          const legKmByStopId: Record<string, number> = {};
          (d.legs || []).forEach((leg: any) => {
            const targetWp = waypoints[leg.to_index];
            if (targetWp?.id && targetWp.id !== "__origin__") {
              legKmByStopId[targetWp.id] = Number(leg.distance_km) || 0;
            }
          });
          return {
            geometry: d.geometry as [number, number][],
            totalKm: Number(d.total_km) || 0,
            totalMinutes: Number(d.total_minutes) || 1,
            fallback: Boolean(d.fallback),
            source: String(d.source || "osrm_route"),
            legKmByStopId,
          };
        }
      } catch {
        // Thử gọi trực tiếp OSRM public nếu Backend chưa deploy /geo/route
      }

      // 2. Fallback trực tiếp OSRM Multi-Waypoint (lng,lat)
      try {
        const coordsStr = waypoints.map((w) => `${w.lng.toFixed(6)},${w.lat.toFixed(6)}`).join(";");
        const r = await fetch(
          `https://router.project-osrm.org/route/v1/driving/${coordsStr}?overview=full&geometries=geojson&steps=true`
        );
        if (r.ok) {
          const j = await r.json();
          const routeObj = j?.routes?.[0];
          if (routeObj?.geometry?.coordinates?.length >= 2) {
            const poly: [number, number][] = routeObj.geometry.coordinates.map((pt: [number, number]) => [pt[1], pt[0]]);
            const legKmByStopId: Record<string, number> = {};
            (routeObj.legs || []).forEach((leg: any, idx: number) => {
              const targetWp = waypoints[idx + 1];
              if (targetWp?.id && targetWp.id !== "__origin__") {
                legKmByStopId[targetWp.id] = Math.round(((Number(leg.distance) || 0) / 1000) * 100) / 100;
              }
            });
            return {
              geometry: poly,
              totalKm: Math.round(((Number(routeObj.distance) || 0) / 1000) * 100) / 100,
              totalMinutes: Math.max(1, Math.round((Number(routeObj.duration) || 0) / 60)),
              fallback: false,
              source: "osrm_route",
              legKmByStopId,
            };
          }
        }
      } catch {
        // Fallback sang Haversine
      }

      // 3. Dự phòng cuối cùng: nối đường thẳng + Haversine
      return buildHaversineFallback();
    };

    fetchRoute()
      .then((result) => {
        if (!cancelled) setOsrmRoute(result);
      })
      .finally(() => {
        if (!cancelled) setIsFetchingOsrm(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geoKey]);

  // Chuyển danh sách cửa hàng sang dữ liệu ghim đánh số 1, 2, 3... cho OpenStreetMap
  const mapStops: RouteMapStop[] = useMemo(() => {
    return displayedTasks
      .filter(hasValidCoords)
      .map((t, idx) => {
        const savedAudit = mounted ? auditStore.getByOutletId(t.id) : null;
        const draft = mounted ? auditStore.getDraft(t.id) : null;
        const isApproved = savedAudit?.status === "APPROVED";
        const isRejected = savedAudit?.status === "REJECTED";
        const isDone = mounted && auditStore.isAuditedByKas(t.id);
        let statusLabel = "Chưa thực hiện";
        let statusColor: RouteMapStop["statusColor"] = "slate";
        if (draft) {
          statusLabel = "Đang làm dở";
          statusColor = "amber";
        } else if (isRejected) {
          statusLabel = "QC Từ chối";
          statusColor = "rose";
        } else if (isApproved) {
          statusLabel = "Đã duyệt QC";
          statusColor = "emerald";
        } else if (isDone) {
          statusLabel = "Đã gửi QC";
          statusColor = "blue";
        }
        const meta = stopMetaById[t.id];
        return {
          id: t.id,
          order: meta?.order ?? idx + 1,
          name: t.name,
          address: t.address,
          lat: Number(t.latitude),
          lng: Number(t.longitude),
          statusLabel,
          statusColor,
          legKm: meta?.legKm ?? null,
        };
      });
  }, [displayedTasks, mounted, stopMetaById, auditVersion]);

  const handleFocusStoreOnMap = (task: TaskOutlet) => {
    if (!hasValidCoords(task)) {
      info("Cửa hàng chưa có tọa độ GPS", "Đang dùng địa chỉ để mở chỉ đường hoặc Admin hãy bấm Đồng bộ GPS.");
      return;
    }
    setShowRouteMap(true);
    setFocusedOutletId(task.id);
    setFocusNonce((n) => n + 1);
    setTimeout(() => {
      mapSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  };

  return (
    <div className="flex-1 flex flex-col justify-between pb-16 bg-slate-50">
      {/* 1. Top Header Bar - Heineken Emerald Pro */}
      <header className="bg-gradient-to-br from-[#064e3b] via-[#047857] to-[#059669] text-white px-4 py-3 shadow-md sticky top-0 z-20">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Link href="/portal" className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white transition">
              <ChevronLeft className="w-4 h-4" />
            </Link>
            <div className="flex flex-col">
              <span className="font-extrabold text-xs uppercase tracking-wide">
                DANH SÁCH CỬA HÀNG (TÁC VỤ)
              </span>
              <span className="text-[10px] text-emerald-100">
                KAS • {tasks.length} cửa hàng được phân bổ
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {mounted && auditStore.isPeriodLocked() && (
              <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-900 font-bold text-[10px]">
                🔒 KHÓA KỲ
              </span>
            )}
          </div>
        </div>
      </header>

      {/* 2. Search & Status Pills */}
      <div className="sticky top-[56px] z-10 bg-white border-b border-slate-200 px-3 py-2.5 space-y-2 shadow-xs">
        <div className="relative">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm mã cửa hàng, tên siêu thị, địa chỉ..."
            className="w-full pl-3 pr-9 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white"
          />
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 text-[11px] font-bold">
          {[
            { id: "ALL", label: `Tất cả (${tasks.length})` },
            { id: "DRAFT", label: `Đang làm dở (${mounted ? Object.keys(auditStore.getAllDrafts()).length : 0})` },
            { id: "PENDING", label: "Chưa đi" },
            { id: "DONE", label: "Đã thực hiện" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id as any)}
              className={`px-3 py-1 rounded-full whitespace-nowrap transition cursor-pointer ${
                statusFilter === tab.id
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Thanh điều khiển Bản đồ OpenStreetMap & Xếp thứ tự Gần -> Xa nhất */}
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <button
            type="button"
            onClick={() => {
              setShowRouteMap((v) => !v);
              if (!showRouteMap) setFocusedOutletId(null);
            }}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5 transition cursor-pointer shrink-0 ${
              showRouteMap
                ? "bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs"
                : "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
            }`}
          >
            <MapIcon className="w-3.5 h-3.5" />
            <span>{showRouteMap ? "Ẩn OpenMap" : "Bản đồ OpenMap"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowRouteMap(true);
              setFocusedOutletId(null);
              handleOptimizeRouteByGps();
            }}
            disabled={isLocating || tasks.length === 0}
            className={`flex-1 py-1.5 px-3 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50 ${
              routeOrigin
                ? "bg-sky-600 text-white hover:bg-sky-700 shadow-xs"
                : "bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100"
            }`}
          >
            {isLocating || isFetchingOsrm ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Navigation className="w-3.5 h-3.5" />
            )}
            <span>
              {isLocating
                ? "Đang dò GPS..."
                : routeOrigin
                ? "Xếp lại gần → xa (GPS)"
                : "Xếp gần → xa nhất"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowOriginPicker((v) => !v)}
            className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-bold text-slate-600 cursor-pointer shrink-0"
            title="Chọn điểm xuất phát mẫu khi thiết bị không có GPS"
          >
            Xuất phát
          </button>
          {routeOrigin && (
            <button
              type="button"
              onClick={() => {
                setRouteOrigin(null);
                setFocusedOutletId(null);
              }}
              className="p-1.5 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-100 cursor-pointer"
              title="Tắt sắp xếp lộ trình"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {showOriginPicker && (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-2 flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="font-bold text-slate-600 mr-1">Xuất phát từ:</span>
            {[
              { label: "Q.1, TP.HCM", lat: 10.7769, lng: 106.7009 },
              { label: "TP. Thủ Đức", lat: 10.8007, lng: 106.7405 },
              { label: "Hoàn Kiếm, Hà Nội", lat: 21.0285, lng: 105.8542 },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setRouteOrigin({ lat: p.lat, lng: p.lng, label: p.label });
                  setShowOriginPicker(false);
                  setShowRouteMap(true);
                  setFocusedOutletId(null);
                  success("Đã xếp thứ tự gần → xa nhất!", `Tối ưu lộ trình xuất phát từ ${p.label} trên OpenStreetMap.`);
                }}
                className="px-2.5 py-1 rounded-lg bg-white border border-sky-200 text-sky-700 font-bold hover:bg-sky-50 cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 3. OpenStreetMap Route Map + List of Store Task Cards */}
      <main className="p-3 space-y-3 flex-1 overflow-y-auto">
        {showRouteMap && !isLoadingTasks && mapStops.length > 0 && (
          <div ref={mapSectionRef} className="scroll-mt-28">
            <SurveyRouteMap
              stops={mapStops}
              origin={routeOrigin}
              polyline={osrmRoute?.geometry || []}
              totalKm={osrmRoute?.totalKm ?? optimizedRoute?.totalKm ?? 0}
              totalMinutes={osrmRoute?.totalMinutes ?? optimizedRoute?.estMinutes ?? 1}
              isFallback={osrmRoute?.fallback ?? false}
              sourceLabel={
                isFetchingOsrm
                  ? "Đang tính OSRM..."
                  : osrmRoute?.fallback
                  ? "Dự phòng Haversine"
                  : "OSRM Đường phố"
              }
              focusedOutletId={focusedOutletId}
              focusNonce={focusNonce}
              googleMapsUrl={optimizedRoute?.googleMapsUrl}
              onSelectStop={(id) => setFocusedOutletId(id)}
            />
          </div>
        )}
        {isLoadingTasks ? (
          <div className="bg-white rounded-2xl p-8 text-center text-slate-500 border border-slate-200 shadow-xs">
            <div className="w-7 h-7 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p className="text-xs font-semibold">Đang đồng bộ danh sách cửa hàng từ hệ thống...</p>
          </div>
        ) : loadError && tasks.length === 0 ? (
          <div className="bg-amber-50 rounded-2xl p-6 text-center text-amber-900 border border-amber-300 shadow-xs space-y-2.5">
            <p className="text-xs font-extrabold">{loadError}</p>
            <button
              type="button"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer transition"
            >
              Tải lại danh sách cửa hàng
            </button>
          </div>
        ) : tasks.length === 0 ? (
          <div className="bg-white rounded-2xl p-6 text-center text-slate-500 border border-dashed border-slate-300 shadow-xs space-y-1.5">
            <p className="text-xs font-extrabold text-slate-700">
              Chưa có cửa hàng nào được phân bổ trong kỳ này
            </p>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Dữ liệu sẽ tự động hiển thị tại đây sau khi Admin <strong>Import Danh sách Cửa hàng</strong> và thực hiện <strong>Phân bổ ToVisit / Nhân viên</strong>.
            </p>
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="bg-white rounded-2xl p-6 text-center text-slate-500 border border-slate-200 shadow-xs">
            <p className="text-xs font-semibold">Không tìm thấy cửa hàng nào phù hợp.</p>
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setStatusFilter("ALL");
              }}
              className="mt-2 text-xs text-emerald-700 font-bold hover:underline cursor-pointer"
            >
              Xóa bộ lọc tìm kiếm
            </button>
          </div>
        ) : (
          displayedTasks.map((task) => {
            const savedAudit = mounted ? auditStore.getByOutletId(task.id) : null;
            const draft = mounted ? auditStore.getDraft(task.id) : null;
            const isDone = (mounted && auditStore.isAuditedByKas(task.id)) || task.status === "COMPLETED";
            const isRejected = savedAudit?.status === "REJECTED";
            const isDisputed = savedAudit?.status === "DISPUTED";
            const isApproved = savedAudit?.status === "APPROVED";
            const hasRevisit = Boolean(savedAudit?.revisitDate);
            const routeInfo = stopMetaById[task.id];

            return (
              <div
                key={task.id}
                className={`bg-white rounded-2xl border shadow-xs overflow-hidden transition-all hover:shadow-md ${
                  draft ? "border-l-4 border-l-amber-500 border-amber-200" : "border-l-4 border-l-emerald-500 border-slate-200"
                }`}
              >
                {/* Card Header: Store ID - Name + Route Stop Badge */}
                <div className="px-3.5 py-2.5 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {routeInfo && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-sky-600 text-white shrink-0">
                        #{routeInfo.order}{routeInfo.legKm !== null ? ` • ${routeInfo.legKm} km` : ""}
                      </span>
                    )}
                    <h3 className="font-extrabold text-xs text-slate-900 tracking-tight truncate">
                      {task.id} - {task.name}
                    </h3>
                  </div>
                  {draft ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 flex items-center gap-1 shrink-0">
                      <FileEdit className="w-3 h-3" /> Đang làm dở
                    </span>
                  ) : isRejected ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 flex items-center gap-1">
                      ⚠ QC Từ chối
                    </span>
                  ) : isDisputed ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 flex items-center gap-1">
                      ⚖ Đang khiếu nại
                    </span>
                  ) : isApproved ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 flex items-center gap-1">
                      ✓ Đã duyệt QC
                    </span>
                  ) : hasRevisit ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-700 flex items-center gap-1">
                      📅 Revisit: {savedAudit?.revisitDate}
                    </span>
                  ) : isDone ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-700 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-blue-600" />
                      <span>Đã thực hiện</span>
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                      Chưa thực hiện
                    </span>
                  )}
                </div>

                {/* Card Body: Key-Value Table matching Image 2 */}
                <div className="p-3 text-[11px] leading-relaxed text-slate-700 space-y-1">
                  <div className="grid grid-cols-12 gap-1">
                    <span className="col-span-4 font-semibold text-slate-500">Địa chỉ:</span>
                    <span className="col-span-8 text-slate-800 font-medium">{task.address}</span>
                  </div>
                  <div className="grid grid-cols-12 gap-1">
                    <span className="col-span-4 font-semibold text-slate-500">ToVisit:</span>
                    <span className="col-span-8 text-slate-800">{task.toVisit}</span>
                  </div>
                  <div className="grid grid-cols-12 gap-1">
                    <span className="col-span-4 font-semibold text-slate-500">Channel:</span>
                    <span className="col-span-8 text-slate-800">{task.channel}</span>
                  </div>
                  <div className="grid grid-cols-12 gap-1">
                    <span className="col-span-4 font-semibold text-slate-500">Segment:</span>
                    <span className="col-span-8 text-slate-800">{task.segment}</span>
                  </div>
                  <div className="grid grid-cols-12 gap-1">
                    <span className="col-span-4 font-semibold text-slate-500">Tier:</span>
                    <span className="col-span-8 font-semibold text-amber-600">{task.tier}</span>
                  </div>
                  <div className="grid grid-cols-12 gap-1">
                    <span className="col-span-4 font-semibold text-slate-500">LeadBrand:</span>
                    <span className="col-span-8 font-bold text-slate-900">{task.leadBrand}</span>
                  </div>
                  <div className="grid grid-cols-12 gap-1">
                    <span className="col-span-4 font-semibold text-slate-500">NND:</span>
                    <span className="col-span-8 text-slate-800 leading-snug">{task.nnd}</span>
                  </div>
                  <div className="grid grid-cols-12 gap-1">
                    <span className="col-span-4 font-semibold text-slate-500">Loại outlet:</span>
                    <span className="col-span-8 text-slate-800">{task.outletType}</span>
                  </div>
                  <div className="grid grid-cols-12 gap-1">
                    <span className="col-span-4 font-semibold text-slate-500">Area:</span>
                    <span className="col-span-8 text-slate-800">{task.area}</span>
                  </div>
                  <div className="grid grid-cols-12 gap-1">
                    <span className="col-span-4 font-semibold text-slate-500">BU:</span>
                    <span className="col-span-8 text-slate-800">{task.bu}</span>
                  </div>
                  <div className="grid grid-cols-12 gap-1">
                    <span className="col-span-4 font-semibold text-slate-500">Thời gian audit:</span>
                    <span className="col-span-8 text-slate-800 font-semibold text-indigo-700">
                      {task.recommendedTime}
                    </span>
                  </div>

                  <div className="pt-1">
                    <span className="font-bold text-[10px] uppercase tracking-wider text-slate-500 block">
                      {task.auditProgram}
                    </span>
                  </div>
                </div>

                {/* Action Buttons: Mở OpenMap trong app (flyTo ghim) + Vào khảo sát + Xóa bản nháp */}
                <div className="px-3 pb-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleFocusStoreOnMap(task)}
                    className={`px-3 py-2 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 shrink-0 transition cursor-pointer ${
                      focusedOutletId === task.id
                        ? "border-emerald-600 bg-emerald-600 text-white shadow-xs"
                        : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                    }`}
                    title="Mở bản đồ OpenStreetMap và bay thẳng tới vị trí cửa hàng này"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    OpenMap
                  </button>
                  <Link
                    href={`/portal/tasks/${task.id}`}
                    className={`flex-1 py-2 rounded-xl text-center text-xs font-bold block transition-all shadow-xs cursor-pointer ${
                      draft
                        ? "bg-amber-500 text-white hover:bg-amber-600"
                        : isRejected
                        ? "bg-rose-600 text-white hover:bg-rose-700"
                        : isDisputed
                        ? "bg-amber-600 text-white hover:bg-amber-700"
                        : isApproved
                        ? "bg-emerald-600 text-white hover:bg-emerald-700"
                        : hasRevisit
                        ? "bg-purple-600 text-white hover:bg-purple-700"
                        : isDone
                        ? "bg-blue-600 text-white hover:bg-blue-700"
                        : "bg-emerald-600 text-white hover:bg-emerald-700"
                    }`}
                  >
                    {draft
                      ? "Tiếp tục bản nháp →"
                      : isRejected
                      ? "Bị từ chối • Sửa lại"
                      : isDisputed
                      ? "Đang khiếu nại"
                      : isApproved
                      ? "Đã duyệt • Xem lại"
                      : hasRevisit
                      ? `Revisit (${savedAudit?.revisitDate})`
                      : isDone
                      ? "Đã gửi • Sửa lại"
                      : "Vào khảo sát →"}
                  </Link>
                  {(draft || (savedAudit && !isApproved)) && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!confirm(`Bạn có chắc chắn muốn xóa ${draft ? "bản nháp" : "phiếu chưa duyệt"} của ${task.name}?`)) return;
                        if (draft) {
                          auditStore.deleteDraft(task.id);
                          success("Đã xóa bản nháp", `Đã gỡ bản nháp của ${task.name}.`);
                        } else {
                          auditStore.deleteAudit(task.id);
                          success("Đã xóa phiếu khảo sát", `Đã gỡ phiếu chưa duyệt của ${task.name}.`);
                        }
                        setAuditVersion((v) => v + 1);
                      }}
                      title="Xóa bản nháp / phiếu chưa duyệt"
                      className="p-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 transition cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </main>

      {/* 4. Bottom Navigation Bar - Heineken Emerald Pro */}
      <nav className="fixed bottom-0 inset-x-0 w-full sm:max-w-lg md:max-w-2xl mx-auto bg-white/95 backdrop-blur-md border-t border-slate-200 text-slate-500 z-30 grid grid-cols-4 py-2 text-center text-[10px] font-bold shadow-lg">
        <Link href="/portal" className="flex flex-col items-center gap-0.5 hover:text-emerald-700">
          <Home className="w-4 h-4" />
          <span>Trang chủ</span>
        </Link>
        <Link href="/portal/tasks" className="flex flex-col items-center gap-0.5 text-emerald-700">
          <Store className="w-4 h-4" />
          <span>Cửa hàng</span>
        </Link>
        <Link href="/portal/attendance" className="flex flex-col items-center gap-0.5 hover:text-emerald-700">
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
