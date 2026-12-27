/**
 * Thuật toán tối ưu lộ trình đi tuyến cho KAS (Nearest Neighbor + Công thức Haversine GPS)
 * - Tính khoảng cách thực tế (km) giữa 2 điểm tọa độ (lat, lng) trên mặt cầu Trái Đất
 * - Sắp xếp chuỗi điểm bán chưa khảo sát theo thứ tự ngắn nhất (Greedy Nearest Neighbor)
 * - Sinh đường dẫn mở lộ trình đa điểm trực tiếp trên Google Maps
 */

export interface RouteStopInput {
  id: string;
  name: string;
  address?: string;
  latitude?: number | null;
  longitude?: number | null;
}

export interface OptimizedStop<T extends RouteStopInput> {
  stop: T;
  order: number;
  legKm: number | null;
  distanceFromStartKm: number | null;
}

export interface OptimizedRouteResult<T extends RouteStopInput> {
  origin: { lat: number; lng: number; label: string };
  ordered: OptimizedStop<T>[];
  totalKm: number;
  estMinutes: number;
  googleMapsUrl: string | null;
}

const EARTH_RADIUS_KM = 6371;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c * 100) / 100;
}

export function hasValidCoords(stop: RouteStopInput): boolean {
  const lat = Number(stop.latitude);
  const lng = Number(stop.longitude);
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) > 0.1 && Math.abs(lng) > 0.1;
}

export function optimizeRouteNearestNeighbor<T extends RouteStopInput>(
  originLat: number,
  originLng: number,
  stops: T[],
  originLabel = "Vị trí hiện tại của bạn"
): OptimizedRouteResult<T> {
  const withCoords = stops.filter(hasValidCoords);
  const withoutCoords = stops.filter((s) => !hasValidCoords(s));

  const remaining = [...withCoords];
  const ordered: OptimizedStop<T>[] = [];
  let curLat = originLat;
  let curLng = originLng;
  let totalKm = 0;

  while (remaining.length > 0) {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const s = remaining[i];
      const d = haversineKm(curLat, curLng, Number(s.latitude), Number(s.longitude));
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    const chosen = remaining.splice(bestIdx, 1)[0];
    const fromOrigin = haversineKm(originLat, originLng, Number(chosen.latitude), Number(chosen.longitude));
    totalKm += bestDist;
    ordered.push({
      stop: chosen,
      order: ordered.length + 1,
      legKm: bestDist,
      distanceFromStartKm: fromOrigin,
    });
    curLat = Number(chosen.latitude);
    curLng = Number(chosen.longitude);
  }

  for (const s of withoutCoords) {
    ordered.push({
      stop: s,
      order: ordered.length + 1,
      legKm: null,
      distanceFromStartKm: null,
    });
  }

  const roundedTotal = Math.round(totalKm * 10) / 10;
  // Tốc độ trung bình di chuyển xe máy nội đô ~25 km/h
  const estMinutes = Math.max(1, Math.round((roundedTotal / 25) * 60));

  let googleMapsUrl: string | null = null;
  const geoStops = ordered.filter((o) => hasValidCoords(o.stop));
  if (geoStops.length > 0) {
    const originParam = `${originLat.toFixed(6)},${originLng.toFixed(6)}`;
    const destStop = geoStops[geoStops.length - 1].stop;
    const destParam = `${Number(destStop.latitude).toFixed(6)},${Number(destStop.longitude).toFixed(6)}`;
    const waypoints = geoStops
      .slice(0, -1)
      .slice(0, 8)
      .map((o) => `${Number(o.stop.latitude).toFixed(6)},${Number(o.stop.longitude).toFixed(6)}`)
      .join("|");
    googleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(originParam)}&destination=${encodeURIComponent(destParam)}${
      waypoints ? `&waypoints=${encodeURIComponent(waypoints)}` : ""
    }&travelmode=driving`;
  }

  return {
    origin: { lat: originLat, lng: originLng, label: originLabel },
    ordered,
    totalKm: roundedTotal,
    estMinutes,
    googleMapsUrl,
  };
}
