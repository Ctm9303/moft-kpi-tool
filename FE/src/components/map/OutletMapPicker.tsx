"use client";

import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Search, MapPin, Loader2, LocateFixed } from "lucide-react";
import { geoApi } from "@/lib/api";

export interface PickedLocation {
  lat: number;
  lng: number;
  address?: string;
  ward?: string;
  district?: string;
  province?: string;
  short_address?: string;
}

interface OutletMapPickerProps {
  latitude: number;
  longitude: number;
  initialQuery?: string;
  onSelectLocation: (loc: PickedLocation) => void;
}

function createPinIcon() {
  return L.divIcon({
    className: "moft-pin-wrapper",
    html: `<div style="width:32px;height:32px;border-radius:9999px;background:#059669;border:3px solid #ffffff;box-shadow:0 4px 12px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:800;font-size:14px;">★</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
}

export default function OutletMapPicker({
  latitude,
  longitude,
  initialQuery = "",
  onSelectLocation,
}: OutletMapPickerProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<PickedLocation[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isReversing, setIsReversing] = useState(false);
  const [resolvedLabel, setResolvedLabel] = useState("");
  const [searchMessage, setSearchMessage] = useState("");

  const safeLat = Number.isFinite(latitude) && Math.abs(latitude) > 0.1 ? latitude : 10.7769;
  const safeLng = Number.isFinite(longitude) && Math.abs(longitude) > 0.1 ? longitude : 106.7009;

  const reverseAndNotify = async (lat: number, lng: number) => {
    setIsReversing(true);
    try {
      const res = await geoApi.reverse(lat, lng);
      if (res?.success && res.data) {
        const d = res.data;
        setResolvedLabel(d.short_address || d.display_name || "");
        onSelectLocation({
          lat: Number(lat.toFixed(6)),
          lng: Number(lng.toFixed(6)),
          address: d.address || d.short_address || "",
          ward: d.ward || "",
          district: d.district || "",
          province: d.province || "",
          short_address: d.short_address || d.display_name || "",
        });
      } else {
        onSelectLocation({ lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) });
      }
    } catch {
      onSelectLocation({ lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) });
    } finally {
      setIsReversing(false);
    }
  };

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [safeLat, safeLng],
      zoom: 15,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker([safeLat, safeLng], {
      draggable: true,
      icon: createPinIcon(),
    }).addTo(map);

    marker.on("dragend", () => {
      const pos = marker.getLatLng();
      reverseAndNotify(pos.lat, pos.lng);
    });

    map.on("click", (e: L.LeafletMouseEvent) => {
      marker.setLatLng(e.latlng);
      reverseAndNotify(e.latlng.lat, e.latlng.lng);
    });

    mapRef.current = map;
    markerRef.current = marker;

    // Fix rendering when inside a Modal transition
    setTimeout(() => map.invalidateSize(), 250);

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (mapRef.current && markerRef.current && Number.isFinite(safeLat) && Number.isFinite(safeLng)) {
      const cur = markerRef.current.getLatLng();
      if (Math.abs(cur.lat - safeLat) > 0.0001 || Math.abs(cur.lng - safeLng) > 0.0001) {
        markerRef.current.setLatLng([safeLat, safeLng]);
        mapRef.current.flyTo([safeLat, safeLng], 16, { duration: 0.6 });
      }
    }
  }, [safeLat, safeLng]);

  const handleSearch = async () => {
    const q = query.trim();
    if (q.length < 2) {
      setSearchMessage("Vui lòng nhập ít nhất 2 ký tự địa chỉ.");
      return;
    }
    setIsSearching(true);
    setSearchMessage("");
    try {
      const res = await geoApi.search(q);
      if (res?.success && Array.isArray(res.data) && res.data.length > 0) {
        setResults(res.data);
      } else {
        setResults([]);
        setSearchMessage("Không tìm thấy địa điểm phù hợp. Hãy thử thêm Quận/Tỉnh hoặc bấm trực tiếp lên bản đồ.");
      }
    } catch {
      setSearchMessage("Không thể kết nối dịch vụ tìm kiếm OpenStreetMap lúc này.");
    } finally {
      setIsSearching(false);
    }
  };

  const handlePickSuggestion = (item: PickedLocation) => {
    setResults([]);
    setResolvedLabel(item.short_address || item.address || "");
    if (mapRef.current && markerRef.current) {
      markerRef.current.setLatLng([item.lat, item.lng]);
      mapRef.current.flyTo([item.lat, item.lng], 16, { duration: 0.7 });
    }
    onSelectLocation(item);
  };

  const handleLocateMe = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        if (mapRef.current && markerRef.current) {
          markerRef.current.setLatLng([lat, lng]);
          mapRef.current.flyTo([lat, lng], 16, { duration: 0.7 });
        }
        reverseAndNotify(lat, lng);
      },
      () => setSearchMessage("Không thể lấy vị trí GPS trình duyệt.")
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5">
        <div className="relative flex-1">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleSearch();
              }
            }}
            placeholder="Nhập địa chỉ hoặc tên địa điểm để tìm trên OpenStreetMap..."
            className="w-full h-9 pl-3 pr-8 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-emerald-600"
          />
          <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
        </div>
        <button
          type="button"
          onClick={handleSearch}
          disabled={isSearching}
          className="h-9 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-60"
        >
          {isSearching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <MapPin className="w-3.5 h-3.5" />}
          Tìm
        </button>
        <button
          type="button"
          onClick={handleLocateMe}
          title="Lấy vị trí GPS hiện tại của tôi"
          className="h-9 px-2.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer shrink-0"
        >
          <LocateFixed className="w-4 h-4" />
        </button>
      </div>

      {results.length > 0 && (
        <div className="border border-emerald-200 bg-white rounded-lg shadow-sm divide-y divide-slate-100 max-h-40 overflow-y-auto">
          {results.map((item, i) => (
            <button
              key={i}
              type="button"
              onClick={() => handlePickSuggestion(item)}
              className="w-full text-left px-3 py-2 text-xs hover:bg-emerald-50 transition flex items-start gap-2 cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
              <span className="text-slate-700 line-clamp-2">{item.short_address || item.address}</span>
            </button>
          ))}
        </div>
      )}

      {searchMessage && <p className="text-[11px] text-amber-700">{searchMessage}</p>}

      <div className="rounded-xl overflow-hidden border border-slate-300 shadow-xs relative">
        <div ref={mapContainerRef} className="w-full h-[220px] z-0" />
        {isReversing && (
          <div className="absolute top-2 right-2 z-[400] bg-white/95 px-2.5 py-1 rounded-full border border-emerald-200 text-[11px] font-semibold text-emerald-700 flex items-center gap-1 shadow-xs">
            <Loader2 className="w-3 h-3 animate-spin" /> Đang lấy địa chỉ...
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200">
        <span className="truncate">
          {resolvedLabel
            ? `📍 ${resolvedLabel}`
            : "Mẹo: Nhập địa chỉ bấm Tìm, hoặc bấm/kéo ghim trên bản đồ để tự động điền Địa chỉ, Quận/Huyện, Tỉnh/TP."}
        </span>
        <span className="font-mono text-[10px] text-slate-600 shrink-0">
          ({safeLat.toFixed(5)}, {safeLng.toFixed(5)})
        </span>
      </div>
    </div>
  );
}
