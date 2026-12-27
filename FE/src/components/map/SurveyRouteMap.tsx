"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Navigation, Clock, Store, AlertTriangle, ExternalLink } from "lucide-react";

export interface RouteMapStop {
  id: string;
  order: number;
  name: string;
  address: string;
  lat: number;
  lng: number;
  statusLabel: string;
  statusColor: "emerald" | "amber" | "rose" | "blue" | "slate";
  legKm?: number | null;
}

interface SurveyRouteMapProps {
  stops: RouteMapStop[];
  origin?: { lat: number; lng: number; label: string } | null;
  polyline: [number, number][];
  totalKm: number;
  totalMinutes: number;
  isFallback?: boolean;
  sourceLabel?: string;
  focusedOutletId?: string | null;
  focusNonce?: number;
  googleMapsUrl?: string | null;
  onSelectStop?: (outletId: string) => void;
}

const PIN_BG: Record<RouteMapStop["statusColor"], string> = {
  emerald: "#059669",
  amber: "#d97706",
  rose: "#dc2626",
  blue: "#2563eb",
  slate: "#0f254a",
};

function createNumberedIcon(order: number, color: RouteMapStop["statusColor"], isFocused: boolean) {
  const bg = PIN_BG[color] || "#0f254a";
  const size = isFocused ? 36 : 30;
  const ring = isFocused ? "0 0 0 5px rgba(16,185,129,0.4), 0 4px 12px rgba(0,0,0,0.4)" : "0 3px 8px rgba(0,0,0,0.35)";
  return L.divIcon({
    className: "moft-numbered-pin",
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${bg};border:3px solid #ffffff;box-shadow:${ring};display:flex;align-items:center;justify-content:center;color:#fff;font-weight:800;font-size:${isFocused ? 14 : 12}px;font-family:system-ui,sans-serif;">${order}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

function createOriginIcon() {
  return L.divIcon({
    className: "moft-origin-pin",
    html: `<div style="width:26px;height:26px;border-radius:9999px;background:#0284c7;border:3px solid #ffffff;box-shadow:0 0 0 6px rgba(14,165,233,0.32);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:900;font-size:11px;">●</div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    popupAnchor: [0, -13],
  });
}

export default function SurveyRouteMap({
  stops,
  origin,
  polyline,
  totalKm,
  totalMinutes,
  isFallback = false,
  sourceLabel = "OpenStreetMap + OSRM",
  focusedOutletId,
  focusNonce = 0,
  googleMapsUrl,
  onSelectStop,
}: SurveyRouteMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const markersByIdRef = useRef<Record<string, L.Marker>>({});

  // Init Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const defaultCenter: [number, number] =
      stops.length > 0
        ? [stops[0].lat, stops[0].lng]
        : origin
        ? [origin.lat, origin.lng]
        : [10.7769, 106.7009];

    const map = L.map(containerRef.current, {
      center: defaultCenter,
      zoom: 13,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    setTimeout(() => map.invalidateSize(), 200);

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      markersByIdRef.current = {};
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-draw markers & polyline whenever route data changes
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    markersByIdRef.current = {};

    const boundsPts: [number, number][] = [];

    // 1. Polyline connecting route stops
    const lineCoords: [number, number][] =
      polyline.length >= 2
        ? polyline
        : [
            ...(origin ? [[origin.lat, origin.lng] as [number, number]] : []),
            ...stops.map((s) => [s.lat, s.lng] as [number, number]),
          ];

    if (lineCoords.length >= 2) {
      L.polyline(lineCoords, {
        color: isFallback ? "#0284c7" : "#059669",
        weight: isFallback ? 4 : 5,
        opacity: 0.88,
        dashArray: isFallback ? "8 8" : undefined,
      }).addTo(group);
      lineCoords.forEach((pt) => boundsPts.push(pt));
    }

    // 2. Origin marker (current GPS / start point)
    if (origin) {
      const m = L.marker([origin.lat, origin.lng], { icon: createOriginIcon() }).addTo(group);
      m.bindPopup(
        `<div style="font-family:system-ui,sans-serif;min-width:160px;">
          <div style="font-size:10px;font-weight:800;color:#0284c7;text-transform:uppercase;">Điểm xuất phát</div>
          <div style="font-size:12px;font-weight:700;color:#0f172a;margin-top:2px;">${origin.label}</div>
        </div>`
      );
      boundsPts.push([origin.lat, origin.lng]);
    }

    // 3. Numbered store pins 1, 2, 3...
    stops.forEach((stop) => {
      const isFocused = focusedOutletId === stop.id;
      const marker = L.marker([stop.lat, stop.lng], {
        icon: createNumberedIcon(stop.order, stop.statusColor, isFocused),
        zIndexOffset: isFocused ? 1000 : 100 - stop.order,
      }).addTo(group);

      const safeName = stop.name.replace(/</g, "&lt;").replace(/>/g, "&gt;");
      const safeAddr = (stop.address || "Đang cập nhật địa chỉ").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      const safeStatus = stop.statusLabel.replace(/</g, "&lt;").replace(/>/g, "&gt;");
      const legBadge =
        stop.legKm != null
          ? `<span style="background:#e0f2fe;color:#0369a1;padding:1px 6px;border-radius:999px;font-size:10px;font-weight:700;margin-left:4px;">+${stop.legKm} km</span>`
          : "";

      marker.bindPopup(
        `<div style="font-family:system-ui,sans-serif;min-width:210px;max-width:250px;">
          <div style="display:flex;align-items:center;gap:4px;margin-bottom:4px;">
            <span style="background:${PIN_BG[stop.statusColor]};color:#fff;padding:1px 7px;border-radius:999px;font-size:10px;font-weight:800;">#${stop.order}</span>
            <span style="font-size:10px;font-weight:700;color:#475569;">${safeStatus}</span>
            ${legBadge}
          </div>
          <div style="font-size:12px;font-weight:800;color:#0f172a;line-height:1.3;">${stop.id} - ${safeName}</div>
          <div style="font-size:11px;color:#475569;margin-top:3px;line-height:1.35;">📍 ${safeAddr}</div>
          <div style="margin-top:8px;display:flex;gap:6px;">
            <a href="/portal/tasks/${encodeURIComponent(stop.id)}" style="flex:1;text-align:center;background:#059669;color:#fff;padding:5px 8px;border-radius:8px;font-size:11px;font-weight:700;text-decoration:none;">Vào khảo sát →</a>
            <a href="https://www.google.com/maps/dir/?api=1&destination=${stop.lat},${stop.lng}" target="_blank" rel="noreferrer" style="background:#f1f5f9;color:#0f172a;padding:5px 8px;border-radius:8px;font-size:11px;font-weight:700;text-decoration:none;">Chỉ đường</a>
          </div>
        </div>`
      );

      marker.on("click", () => {
        if (onSelectStop) onSelectStop(stop.id);
      });

      markersByIdRef.current[stop.id] = marker;
      boundsPts.push([stop.lat, stop.lng]);
    });

    // Auto fitBounds when not focusing a single specific store
    if (!focusedOutletId && boundsPts.length > 0) {
      try {
        map.fitBounds(L.latLngBounds(boundsPts), { padding: [36, 36], maxZoom: 15 });
      } catch {
        // ignore
      }
    }
  }, [stops, origin, polyline, isFallback, focusedOutletId, onSelectStop]);

  // Fly to specific store when user clicks a store in the list
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusedOutletId) return;
    const marker = markersByIdRef.current[focusedOutletId];
    if (marker) {
      const pos = marker.getLatLng();
      map.invalidateSize();
      map.flyTo(pos, 16, { duration: 0.75 });
      setTimeout(() => marker.openPopup(), 450);
    }
  }, [focusedOutletId, focusNonce]);

  return (
    <div className="bg-white rounded-2xl border border-emerald-200 shadow-sm overflow-hidden">
      {/* Thanh tóm tắt lộ trình */}
      <div className="bg-gradient-to-r from-[#064e3b] via-[#047857] to-[#059669] text-white px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold">
          <span className="inline-flex items-center gap-1">
            <Store className="w-3.5 h-3.5 text-lime-200" />
            {stops.length} cửa hàng
          </span>
          <span className="inline-flex items-center gap-1">
            <Navigation className="w-3.5 h-3.5 text-lime-200" />
            {totalKm} km
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-lime-200" />
            ~{totalMinutes} phút
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${
              isFallback ? "bg-amber-400/25 text-amber-100 border border-amber-300/40" : "bg-white/15 text-emerald-100"
            }`}
          >
            {isFallback && <AlertTriangle className="w-3 h-3" />}
            {sourceLabel}
          </span>
          {googleMapsUrl && (
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noreferrer"
              className="px-2 py-0.5 rounded-lg bg-white text-emerald-800 hover:bg-emerald-50 text-[10px] font-extrabold inline-flex items-center gap-1 transition"
            >
              Google Maps <ExternalLink className="w-2.5 h-2.5" />
            </a>
          )}
        </div>
      </div>

      {/* Khung bản đồ OpenStreetMap Leaflet */}
      <div ref={containerRef} className="w-full h-[300px] sm:h-[360px] z-0" />

      {/* Chú thích màu trạng thái */}
      <div className="px-3 py-1.5 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-600">
        <div className="flex flex-wrap items-center gap-2.5 font-semibold">
          <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-[#0284c7]" /> Vị trí của bạn</span>
          <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-[#0f254a]" /> Chưa đi</span>
          <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-[#d97706]" /> Đang làm</span>
          <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-[#059669]" /> Đã duyệt</span>
          <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-[#dc2626]" /> QC Từ chối</span>
        </div>
        <span className="text-slate-400">Bấm ghim hoặc cửa hàng để xem chi tiết</span>
      </div>
    </div>
  );
}
