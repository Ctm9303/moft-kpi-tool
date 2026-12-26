"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { adminApi } from "@/lib/api";
import * as XLSX from "xlsx";
import {
  Sparkles,
  Upload,
  Download,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Database,
  RefreshCw,
  Search,
  Filter,
  Eye,
  Layers,
  MapPin,
  Tag,
  Calendar,
  ExternalLink,
} from "lucide-react";

// === MASTER RULES ===
const PROVINCE_TO_BU: Record<string, { bu: string; special: number; area: string }> = {
  // GHCM
  "thành phố hồ chí minh": { bu: "GHCM", special: 0, area: "MF2" },
  "tỉnh đồng nai": { bu: "GHCM", special: 0, area: "MF3" },
  "tỉnh bà rịa-vũng tàu": { bu: "GHCM", special: 0, area: "MF1" },
  "tỉnh bà rịa - vũng tàu": { bu: "GHCM", special: 0, area: "MF1" },
  "tỉnh bình dương": { bu: "GHCM", special: 0, area: "MF2" },
  "tỉnh bình phước": { bu: "GHCM", special: 0, area: "MF1" },

  // NORTH
  "thành phố hà nội": { bu: "NORTH", special: 1, area: "MF2" },
  "thành phố hải phòng": { bu: "NORTH", special: 1, area: "MF3" },
  "tỉnh bắc ninh": { bu: "NORTH", special: 0, area: "MF1" },
  "tỉnh hà tĩnh": { bu: "NORTH", special: 0, area: "MF1" },
  "tỉnh hưng yên": { bu: "NORTH", special: 0, area: "MF1" },
  "tỉnh lào cai": { bu: "NORTH", special: 0, area: "MF1" },
  "tỉnh nghệ an": { bu: "NORTH", special: 0, area: "MF1" },
  "tỉnh ninh bình": { bu: "NORTH", special: 0, area: "MF2" },
  "tỉnh phú thọ": { bu: "NORTH", special: 0, area: "MF1" },
  "tỉnh quảng ninh": { bu: "NORTH", special: 0, area: "MF1" },
  "tỉnh thái nguyên": { bu: "NORTH", special: 0, area: "MF1" },
  "tỉnh thanh hóa": { bu: "NORTH", special: 0, area: "MF1" },
  "tỉnh thái bình": { bu: "NORTH", special: 0, area: "MF1" },
  "tỉnh hà nam": { bu: "NORTH", special: 0, area: "MF1" },
  "tỉnh hải dương": { bu: "NORTH", special: 0, area: "MF1" },
  "tỉnh bắc giang": { bu: "NORTH", special: 0, area: "MF1" },
  "tỉnh vĩnh phúc": { bu: "NORTH", special: 0, area: "MF1" },

  // CENTRAL
  "thành phố đà nẵng": { bu: "Central Mid", special: 1, area: "MF2" },
  "thành phố huế": { bu: "Central Mid", special: 0, area: "MF1" },
  "tỉnh quảng trị": { bu: "Central Mid", special: 0, area: "MF1" },
  "tỉnh quảng bình": { bu: "Central Mid", special: 0, area: "MF1" },
  "tỉnh quảng nam": { bu: "Central Mid", special: 0, area: "MF2" },
  "tỉnh khánh hòa": { bu: "Central Coast", special: 1, area: "MF3" },
  "tỉnh quảng ngãi": { bu: "Central Coast", special: 0, area: "MF3" },
  "tỉnh bình định": { bu: "Central Coast", special: 0, area: "MF2" },
  "tỉnh bình thuận": { bu: "Central Coast", special: 0, area: "MF2" },
  "tỉnh ninh thuận": { bu: "Central Coast", special: 0, area: "MF3" },
  "tỉnh đắk lắk": { bu: "Central Highland", special: 0, area: "MF2" },
  "tỉnh lâm đồng": { bu: "Central Highland", special: 0, area: "MF2" },
  "tỉnh gia lai": { bu: "Central Coast", special: 0, area: "MF2" },
  "tỉnh kon tum": { bu: "Central Coast", special: 0, area: "MF2" },
  "tỉnh đắk nông": { bu: "Central Highland", special: 0, area: "MF2" },
  // MKD & OTHER SOUTH
  "thành phố cần thơ": { bu: "MKD", special: 0, area: "MF2" },
  "tỉnh long an": { bu: "MKD", special: 0, area: "MF2" },
  "tỉnh tây ninh": { bu: "GHCM", special: 0, area: "MF2" },
  "tỉnh tiền giang": { bu: "MKD", special: 0, area: "MF2" },
  "tỉnh bến tre": { bu: "MKD", special: 0, area: "MF2" },
  "tỉnh vĩnh long": { bu: "MKD", special: 0, area: "MF2" },
  "tỉnh trà vinh": { bu: "MKD", special: 0, area: "MF2" },
  "tỉnh đồng tháp": { bu: "MKD", special: 0, area: "MF2" },
  "tỉnh an giang": { bu: "MKD", special: 0, area: "MF2" },
  "tỉnh kiên giang": { bu: "MKD", special: 0, area: "MF2" },
  "tỉnh sóc trăng": { bu: "MKD", special: 0, area: "MF2" },
  "tỉnh hậu giang": { bu: "MKD", special: 0, area: "MF2" },
  "tỉnh bạc liêu": { bu: "MKD", special: 0, area: "MF2" },
  "tỉnh cà mau": { bu: "MKD", special: 0, area: "MF2" },
  "tỉnh phú yên": { bu: "Central Highland", special: 1, area: "MF3" },
};

const HEADER_SKIP_IDS = new Set([
  "",
  "none",
  "null",
  "nan",
  "na",
  "mã cửa hàng",
  "mã outlet",
  "outlet_id",
  "external id",
  "account number",
  "sem id",
  "customer_id",
  "code sem",
  "id",
]);

function normalizeIdVal(val: any): string {
  if (val === null || val === undefined) return "";
  let s = String(val).trim();
  if (s.endsWith(".0") && /^\d+\.0$/.test(s)) s = s.slice(0, -2);
  return s;
}

function isLikelyOutletCode(val: string): boolean {
  if (!val) return false;
  const lower = val.toLowerCase();
  if (HEADER_SKIP_IDS.has(lower)) return false;
  // Numeric outlet codes (e.g. 61400051) or compact codes without multi-word spaces
  return /^\d{4,}$/.test(val) || (!val.includes(" ") && val.length >= 3);
}

function getRowField(row: Record<string, any>, exactKeys: string[], prefixFallback?: string): string {
  for (const k of exactKeys) {
    if (row[k] !== undefined && row[k] !== null && String(row[k]).trim() !== "") {
      return String(row[k]).trim();
    }
  }
  if (prefixFallback) {
    const pLower = prefixFallback.toLowerCase();
    for (const key of Object.keys(row)) {
      if (key.toLowerCase().replace(/\s+/g, " ").startsWith(pLower)) {
        const v = row[key];
        if (v !== undefined && v !== null && String(v).trim() !== "") {
          return String(v).trim();
        }
      }
    }
  }
  return "";
}

function extractOutletId(row: Record<string, any>): string {
  // Priority list covering Month 7 (UCA_MER dup col -> Mã Outlet_1, All_KAS -> Outlet_ID, 202607 -> Customer_ID),
  // Month 8 (KAS_Outlet -> Outlet_ID, MER_UCA -> Mã Outlet, GHCM -> External ID / Account Number),
  // Month 9 (All_KAS -> Outlet_ID, All_Mer -> Code SEM, GHCM_Note -> Outlet_ID / Outlet_ID_1, Copy -> External ID),
  // and cleaned 36-col template (Mã cửa hàng).
  const preferredKeys = [
    "Mã Outlet_1",
    "Mã Outlet2",
    "Outlet_ID_1",
    "Outlet_ID",
    "External ID",
    "Account Number",
    "Customer_ID",
    "Code SEM",
    "SEM ID",
    "Mã cửa hàng",
    "Mã Outlet",
  ];

  // Pass 1: prefer values that look like real outlet codes (avoids KAS names in duplicated col G of UCA_MER)
  for (const k of preferredKeys) {
    const v = normalizeIdVal(row[k]);
    if (isLikelyOutletCode(v)) return v;
  }

  // Pass 2: accept non-header value from preferred keys (except col G "Mã Outlet" if col H "Mã Outlet_1" exists)
  const hasDupMaOutlet = Object.prototype.hasOwnProperty.call(row, "Mã Outlet_1");
  for (const k of preferredKeys) {
    if (hasDupMaOutlet && k === "Mã Outlet") continue;
    const v = normalizeIdVal(row[k]);
    if (v && !HEADER_SKIP_IDS.has(v.toLowerCase())) return v;
  }

  // Pass 3: only fallback to "ID" if sheet is NOT UCA_MER (where "ID" is MER employee ID)
  if (!Object.prototype.hasOwnProperty.call(row, "Tên Outlet") && !hasDupMaOutlet) {
    const v = normalizeIdVal(row["ID"]);
    if (isLikelyOutletCode(v)) return v;
  }

  return "";
}

function pickBestSheet(wb: XLSX.WorkBook): string {
  const prioritySheets = [
    "Master_Outlets_Clean",
    "UCA_MER",
    "MER_UCA",
    "KAS_Outlet",
    "All_KAS",
    "All_Mer",
    "Store master",
    "1",
    "Sheet1",
  ];
  for (const name of prioritySheets) {
    if (wb.SheetNames.includes(name)) return name;
  }
  const nonPivot = wb.SheetNames.find(
    (s) => !/^(pv|pivot|source_db|sheet2|sheet3|sheet6|sheet7)$/i.test(s.trim())
  );
  return nonPivot || wb.SheetNames[0];
}

const ACCOUNT_RULES: Record<string, string> = {
  "7-ELEVEN": "7-ELEVEN",
  "AEON": "AEON",
  "BHX": "BHX",
  "BIG C": "GO",
  "B'S MART": "B'S MART",
  "CIRCLE K": "CIRCLE K",
  "CO.OPFOOD": "CO.OPFOOD",
  "CO.OPMART": "CO.OPMART",
  "COOP": "CO.OPMART",
  "COOPMART": "CO.OPMART",
  "EMART": "EMART",
  "GO": "GO",
  "GS25": "GS25",
  "LOTTE": "LOTTE",
  "MEGA": "MEGA",
  "MINI GO": "MINI GO",
  "MINIGO": "MINI GO",
  "MINISTOP": "MINISTOP",
  "SATRA": "SATRA",
  "SATRAFOODS": "SATRAFOODS",
  "TOPS": "TOPS",
  "TOPS MARKET": "TOPS",
  "WIN+": "WIN+",
  "WINMART": "WINMART",
  "WM": "WINMART",
  "V4-5-6": "WIN+",
  "V1-2-3": "WIN+",
  "WINLIFE": "WIN+",
  "W1-2-3": "WIN+",
  "W4-5-6": "WIN+",
  "CO.OPSMILE": "CO.OPSMILE",
  "FAMILY MART": "FAMILY",
  "FAMILY": "FAMILY",
  "FUJI": "Others",
  "CRV": "Others",
};

// CTKM allocation rules per Account
const CTKM_ACCOUNTS_FULL = ["CO.OPMART", "COOPXTRA", "SGC", "EMART", "GO", "TOPS", "MINI GO", "LOTTE", "MEGA", "AEON"];

export default function OutletCleanerPage() {
  const { success, error, info } = useToast();

  const [activeTab, setActiveTab] = useState<"outlets" | "tasks" | "rules">("outlets");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [cleanedOutlets, setCleanedOutlets] = useState<any[]>([]);
  const [allocatedTasks, setAllocatedTasks] = useState<any[]>([]);
  const [cleanLog, setCleanLog] = useState<{
    totalProcessed: number;
    sgcConverted: { coopxtra: number; coopmart: number };
    segmentsCleaned: { hs: number; mini: number; cvs: number };
    othersCount: number;
    specialProvincesCount: number;
  } | null>(null);

  const [searchTerm, setSearchTerm] = useState("");

  // Clean raw records into 36-column template
  const processRawData = (rows: any[]) => {
    setIsProcessing(true);
    let countHS = 0;
    let countMini = 0;
    let countCVS = 0;
    let countXtra = 0;
    let countMart = 0;
    let countOthers = 0;
    let countSpecial = 0;

    const cleaned: any[] = [];
    const tasks: any[] = [];
    const seenIds = new Set<string>();

    rows.forEach((row) => {
      // Extract real Outlet ID across Month 7, 8, 9 & cleaned template formats
      const id = extractOutletId(row);
      if (!id || seenIds.has(id)) return;
      seenIds.add(id);

      const name = getRowField(row, [
        "Tên cửa hàng",
        "Tên Outlet",
        "Outlet_Name",
        "STORE Name",
        "Customer_Name",
        "Account Name",
        "Name",
      ]);

      // Normalize Province & BU (ignore placeholder "0")
      let rawProvince = getRowField(row, [
        "Tỉnh/Thành phố",
        "ProvinceName",
        "Tỉnh thành",
        "Province",
        "PROVINCE_Update",
        "PROVINCE_OLD",
        "PROVINCE_Old",
      ]);
      if (rawProvince === "0") rawProvince = "";
      const pKey = rawProvince.toLowerCase();
      const pMeta = PROVINCE_TO_BU[pKey] || { bu: "GHCM", special: 0, area: "MF2" };
      const rawGroupBu = getRowField(row, ["Khu vực", "Group", "Region_Old"]);
      const validBu = /^(GHCM|NORTH|MKD|Central\s+(Mid|Coast|Highland))$/i.test(rawGroupBu)
        ? rawGroupBu
        : "";
      const bu = pMeta.bu || validBu || "GHCM";
      const isSpecialProvince = pMeta.special;
      if (isSpecialProvince === 1) countSpecial++;

      // Normalize District/Ward & Address (strip leading "NULL ")
      const ward = getRowField(row, ["Quận huyện", "DistrictName", "WardName", "Ward", "District"]);
      const address = getRowField(row, [
        "Địa chỉ",
        "Address",
        "Customer_Addr",
        "Address 1: Street 2",
      ]).replace(/^NULL\s+/i, "").trim();

      // Geo point
      const lat = getRowField(row, ["Latitude", "Address 1: Latitude"]);
      const lng = getRowField(row, ["Longitude", "Address 1: Longitude"]);
      let geoPoint = getRowField(row, ["Geo point", "geo"]);
      if (!geoPoint && lat && lng) {
        geoPoint = `${lat} , ${lng}`;
      }

      // Normalize Segment (handles multiline header "Segment\nHyper - Supper/MINI/CVS")
      const rawSeg = getRowField(
        row,
        ["Nhóm cửa hàng", "Segment", "OutletTypeName", "Sub Channel", "GroupSegment", "Group_Segment"],
        "segment"
      ).toLowerCase();
      let cleanSeg = "Mini";
      if (rawSeg.includes("super") || rawSeg.includes("supper") || rawSeg.includes("hyper") || rawSeg === "h&s") {
        cleanSeg = "H&S";
        countHS++;
      } else if (rawSeg.includes("cvs")) {
        cleanSeg = "CVS";
        countCVS++;
      } else {
        cleanSeg = "Mini";
        countMini++;
      }

      // Tier
      const tier = getRowField(row, ["Tier", "Classification"]) || "Silver";

      // Clean Account & SGC Logic
      const rawAcc = getRowField(row, [
        "Loại outlet",
        "Account",
        "ACCOUNT",
        "Customer Cluster New",
        "Customer Cluster SEM Current",
      ]).toUpperCase();
      let cleanAcc = "Others";

      if (rawAcc === "SGC") {
        if (name.toLowerCase().includes("xtra")) {
          cleanAcc = "COOPXTRA";
          countXtra++;
        } else {
          cleanAcc = "CO.OPMART";
          countMart++;
        }
      } else if (ACCOUNT_RULES[rawAcc]) {
        cleanAcc = ACCOUNT_RULES[rawAcc];
      } else {
        // Fallback checks from name
        const lowerName = name.toLowerCase();
        if (lowerName.includes("winmart+") || lowerName.includes("win+")) cleanAcc = "WIN+";
        else if (lowerName.includes("winmart")) cleanAcc = "WINMART";
        else if (lowerName.includes("circle k")) cleanAcc = "CIRCLE K";
        else if (lowerName.includes("gs25")) cleanAcc = "GS25";
        else if (lowerName.includes("bhx") || lowerName.includes("bách hóa xanh")) cleanAcc = "BHX";
        else if (lowerName.includes("co.opxtra") || lowerName.includes("coopxtra")) cleanAcc = "COOPXTRA";
        else if (lowerName.includes("co.opmart") || lowerName.includes("coopmart")) cleanAcc = "CO.OPMART";
        else if (lowerName.includes("go!") || lowerName.includes("big c") || lowerName.includes("bigc")) cleanAcc = "GO";
        else if (lowerName.includes("aeon")) cleanAcc = "AEON";
        else if (lowerName.includes("lotte")) cleanAcc = "LOTTE";
        else if (lowerName.includes("emart")) cleanAcc = "EMART";
        else if (lowerName.includes("mega")) cleanAcc = "MEGA";
        else if (lowerName.includes("satrafoods")) cleanAcc = "SATRAFOODS";
        else if (lowerName.includes("satra")) cleanAcc = "SATRA";
        else {
          cleanAcc = "Others";
          countOthers++;
        }
      }

      // PROMO flag: GHCM = 2, Others = 1
      const promo = bu === "GHCM" ? 2 : 1;
      const rawArea = getRowField(row, ["AreaID", "Region_Update", "Area", "REGION"]);
      const area = /^MF\d+$/i.test(rawArea) ? rawArea.toUpperCase() : pMeta.area || "MF2";

      // Final 36-column standardized record
      const cleanRecord = {
        "Mã cửa hàng": id,
        "Tên cửa hàng": name,
        "Nhóm cửa hàng": cleanSeg,
        "Khu vực": bu,
        "Tỉnh/Thành phố": rawProvince || "Thành Phố Hồ Chí Minh",
        "Quận huyện": ward || "Quận 1",
        "Tình trạng": 1,
        "Geo point": geoPoint,
        "Địa chỉ": address,
        "Điện thoại": "",
        "Ưu tiên audit": "",
        "ToVisit": "",
        "Channel": "",
        "Segment": cleanSeg,
        "Tier": tier,
        "LeadBrand": "",
        "Target ON TOP": "",
        "No PriC": "",
        "NND": "",
        "Loại tủ lạnh": "",
        "TLP": "",
        "Loại outlet": cleanAcc,
        "Subaccount": "",
        "LeadBrand_new": "",
        "Area": area,
        "BU": bu,
        "Thời gian audit khuyến nghị": "",
        "SP": "",
        "SP Fix": "",
        "Quantity": "",
        "Special Province": isSpecialProvince,
        "Leadbrand Indoor": "",
        "Time In": "",
        "cooler_audit": "",
        "Target Table Share - SP": "",
        "PROMO": promo,
      };

      cleaned.push(cleanRecord);

      // Generate Task Allocation (PC & CTKM)
      // 1. Price Com Task (6 rounds)
      let pcPrefix = "PC08260";
      if (cleanSeg === "CVS") {
        for (let i = 1; i <= 6; i++) {
          tasks.push({
            "Mã": `PC08260${i}CVS`,
            "Mã cửa hàng": id,
            "Tình trạng": 1,
            "Từ ngày": "2026-08-07",
            "Đến ngày": "2026-08-31",
          });
        }
      } else if (bu === "NORTH") {
        for (let i = 1; i <= 6; i++) {
          tasks.push({
            "Mã": `PCN08260${i}`,
            "Mã cửa hàng": id,
            "Tình trạng": 1,
            "Từ ngày": "2026-08-07",
            "Đến ngày": "2026-08-31",
          });
        }
      } else {
        for (let i = 1; i <= 6; i++) {
          tasks.push({
            "Mã": `PC08260${i}`,
            "Mã cửa hàng": id,
            "Tình trạng": 1,
            "Từ ngày": "2026-08-07",
            "Đến ngày": "2026-08-31",
          });
        }
      }

      // 2. CTKM allocation based on Account
      if (CTKM_ACCOUNTS_FULL.includes(cleanAcc)) {
        for (let i = 1; i <= 17; i++) {
          const num = i < 10 ? `0${i}` : `${i}`;
          tasks.push({
            "Mã": `CTKM2608${num}`,
            "Mã cửa hàng": id,
            "Tình trạng": 1,
            "Từ ngày": "2026-08-07",
            "Đến ngày": "2026-08-31",
          });
        }
      } else if (cleanAcc === "WINMART") {
        [1, 2, 3, 4, 5, 6, 10, 11].forEach((i) => {
          const num = i < 10 ? `0${i}` : `${i}`;
          tasks.push({
            "Mã": `CTKM2608${num}`,
            "Mã cửa hàng": id,
            "Tình trạng": 1,
            "Từ ngày": "2026-08-07",
            "Đến ngày": "2026-08-31",
          });
        });
      } else if (cleanAcc === "SATRA") {
        for (let i = 1; i <= 17; i++) {
          if (i === 15) continue; // Satra excludes CTKM 15
          const num = i < 10 ? `0${i}` : `${i}`;
          tasks.push({
            "Mã": `CTKM2608${num}`,
            "Mã cửa hàng": id,
            "Tình trạng": 1,
            "Từ ngày": "2026-08-07",
            "Đến ngày": "2026-08-31",
          });
        }
      }
    });

    setCleanedOutlets(cleaned);
    setAllocatedTasks(tasks);
    setCleanLog({
      totalProcessed: cleaned.length,
      sgcConverted: { coopxtra: countXtra, coopmart: countMart },
      segmentsCleaned: { hs: countHS, mini: countMini, cvs: countCVS },
      othersCount: countOthers,
      specialProvincesCount: countSpecial,
    });
    setIsProcessing(false);
    success(
      "Chuẩn hóa dữ liệu thành công!",
      `Đã chuyển đổi ${cleaned.length} cửa hàng sang template 36 cột và sinh ${tasks.length} nhiệm vụ phân bổ.`
    );
  };

  // Handle File Upload (.xlsx, .csv)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: "binary" });

        // Auto-select best outlet sheet across Month 7, 8, 9 & cleaned files
        const sheetName = pickBestSheet(wb);

        const ws = wb.Sheets[sheetName];
        const data: any[] = XLSX.utils.sheet_to_json(ws, { defval: "" });
        info("Đang đọc file...", `Tìm thấy ${data.length} dòng dữ liệu trong sheet '${sheetName}'.`);
        processRawData(data);
      } catch (err: any) {
        error("Lỗi đọc file", err.message);
      }
    };
    reader.readAsBinaryString(file);
  };

  // Load demo sample with 1 click
  const loadDemoMonthlyFile = async () => {
    setIsProcessing(true);
    info("Đang chuẩn hóa file mẫu tháng 8...", "Hệ thống đang nạp file thực tế 100 cửa hàng mẫu.");
    try {
      // Fetch or process from local preloaded dataset
      const res = await adminApi.getOutlets({ search: "", tier: "ALL", account: "ALL" });
      const baseOutlets = res.data && res.data.length > 0 ? res.data : [];
      processRawData(baseOutlets);
    } catch {
      setIsProcessing(false);
    }
  };

  // Export functions (compression: true shrinks 6MB uncompressed xlsx down to ~400KB)
  const exportCleanedOutlets = (format: "xlsx" | "csv") => {
    if (cleanedOutlets.length === 0) return;
    const ws = XLSX.utils.json_to_sheet(cleanedOutlets);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Master_Outlets_Clean");
    XLSX.writeFile(wb, `Danh_Sach_Cua_Hang_Chuan_Hoa.${format}`, { compression: true });
    success("Tải xuống thành công", `File Danh sách cửa hàng (${format.toUpperCase()}) đã được lưu.`);
  };

  const exportAllocatedTasks = (format: "xlsx" | "csv") => {
    if (allocatedTasks.length === 0) return;
    const ws = XLSX.utils.json_to_sheet(allocatedTasks);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Task_Allocation");
    XLSX.writeFile(wb, `File_Phan_Bo_Nhiem_Vu_CTKM.${format}`, { compression: true });
    success("Tải xuống thành công", `File Phân bổ nhiệm vụ (${format.toUpperCase()}) đã được lưu.`);
  };

  // Direct sync to DB via compressed chunked Excel import (always < 500KB/chunk, bypasses 2MB PHP limit)
  const syncToDatabase = async () => {
    if (cleanedOutlets.length === 0) return;
    setIsSyncing(true);
    try {
      const CHUNK_SIZE = 1500;
      let totalSynced = 0;

      for (let i = 0; i < cleanedOutlets.length; i += CHUNK_SIZE) {
        const chunk = cleanedOutlets.slice(i, i + CHUNK_SIZE);
        const ws = XLSX.utils.json_to_sheet(chunk);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Master_Outlets_Clean");
        const wbout = XLSX.write(wb, { bookType: "xlsx", type: "array", compression: true });
        const blob = new Blob([wbout], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        });

        const formData = new FormData();
        formData.append("file", blob, `outlets_chunk_${i}.xlsx`);
        formData.append("month_year", "202611");

        const res: any = await adminApi.importOutletsExcel(formData);
        if (!res.success) {
          const detail =
            res.error ||
            (res.errors ? Object.values(res.errors).flat().join(" ") : "") ||
            res.message ||
            "Không thể nạp dữ liệu vào MySQL.";
          error("Đồng bộ thất bại", detail);
          return;
        }
        totalSynced += res.data?.imported_count ?? chunk.length;
      }

      success(
        "Đồng bộ thành công vào MySQL!",
        `Đã nạp thành công ${totalSynced.toLocaleString()} cửa hàng vào cơ sở dữ liệu.`
      );
    } catch (err: any) {
      error("Lỗi đồng bộ", err.message);
    } finally {
      setIsSyncing(false);
    }
  };

  // Filtered view
  const filteredCleaned = useMemo(() => {
    if (!searchTerm) return cleanedOutlets;
    const s = searchTerm.toLowerCase();
    return cleanedOutlets.filter(
      (o) =>
        o["Mã cửa hàng"]?.toLowerCase().includes(s) ||
        o["Tên cửa hàng"]?.toLowerCase().includes(s) ||
        o["Loại outlet"]?.toLowerCase().includes(s) ||
        o["Tỉnh/Thành phố"]?.toLowerCase().includes(s)
    );
  }, [cleanedOutlets, searchTerm]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <PageHeader
        title="Chuẩn hóa File Outlet List & Phân bổ Tự động"
        description="Quy trình tự động hóa tiếp nhận file Excel thô từ khách hàng, làm sạch BU, Tỉnh thành, Phân khúc (H&S/Mini/CVS), Tên chuỗi (Account), bóc tách SGC và sinh file chuẩn hóa 36 cột + File phân bổ CTKM."
        breadcrumbs={[
          { label: "Smollan Admin", href: "/admin/dashboard" },
          { label: "Master Outlets", href: "/admin/outlets" },
          { label: "Chuẩn hóa Outlet List" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Link href="/admin/outlets">
              <Button variant="outline" size="sm" className="text-xs">
                Quay lại Quản lý Điểm bán
              </Button>
            </Link>
          </div>
        }
      />

      {/* Main Upload & Control Card */}
      <Card className="border-indigo-100 bg-gradient-to-br from-indigo-50/40 via-white to-blue-50/30">
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            {/* Dropzone */}
            <div className="md:col-span-2 border-2 border-dashed border-indigo-200 hover:border-indigo-400 bg-white/80 rounded-2xl p-6 text-center transition-all cursor-pointer relative group">
              <input
                type="file"
                accept=".xlsx, .xls, .csv"
                onChange={handleFileUpload}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <div className="w-12 h-12 mx-auto rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                <Upload className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-slate-800">
                Kéo thả file Outlet List của Khách hàng vào đây (.xlsx / .csv)
              </h4>
              <p className="text-xs text-slate-500 mt-1">
                Hệ thống tự động nhận diện sheet{" "}
                <span className="font-semibold text-indigo-600">
                  UCA_MER, MER_UCA, KAS_Outlet, All_KAS, All_Mer, Store master
                </span>
              </p>
            </div>

            {/* Quick Actions */}
            <div className="flex flex-col gap-3">
              <Button
                onClick={loadDemoMonthlyFile}
                disabled={isProcessing}
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs w-full py-2.5 shadow-sm"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Dùng dữ liệu mẫu tháng 8 (Test ngay)
              </Button>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600 space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Quy tắc làm sạch tích hợp sẵn:
                </div>
                <ul className="list-disc list-inside text-[11px] text-slate-500 pl-1 space-y-0.5">
                  <li>Khắc phục triệt để lỗi #N/A vùng miền</li>
                  <li>Tự động bóc tách SGC (Co.opXtra vs Co.opmart)</li>
                  <li>Phân loại 3 Segment: H&S, Mini, CVS</li>
                  <li>Đồng bộ 100% về template chuẩn 36 cột</li>
                </ul>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* KPI Stats when cleaned */}
      {cleanLog && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Card className="bg-white border-slate-200">
            <CardContent className="p-4">
              <span className="text-xs font-medium text-slate-500">Cửa hàng đã chuẩn hóa</span>
              <p className="text-2xl font-bold text-slate-800 mt-1">{cleanLog.totalProcessed.toLocaleString()}</p>
              <span className="text-[10px] text-emerald-600 font-semibold">100% Hoàn tất</span>
            </CardContent>
          </Card>

          <Card className="bg-white border-slate-200">
            <CardContent className="p-4">
              <span className="text-xs font-medium text-slate-500">Phân khúc (Segment)</span>
              <p className="text-sm font-bold text-slate-800 mt-1">
                Mini: {cleanLog.segmentsCleaned.mini} | H&S: {cleanLog.segmentsCleaned.hs} | CVS:{" "}
                {cleanLog.segmentsCleaned.cvs}
              </p>
              <span className="text-[10px] text-blue-600 font-medium">Quy về đúng 3 nhóm</span>
            </CardContent>
          </Card>

          <Card className="bg-white border-slate-200">
            <CardContent className="p-4">
              <span className="text-xs font-medium text-slate-500">Bóc tách SGC Chuẩn</span>
              <p className="text-sm font-bold text-slate-800 mt-1">
                Xtra: {cleanLog.sgcConverted.coopxtra} | Co.opmart: {cleanLog.sgcConverted.coopmart}
              </p>
              <span className="text-[10px] text-indigo-600 font-medium">Theo từ khóa tên điểm bán</span>
            </CardContent>
          </Card>

          <Card className="bg-white border-slate-200">
            <CardContent className="p-4">
              <span className="text-xs font-medium text-slate-500">Nhiệm vụ phân bổ tự động</span>
              <p className="text-2xl font-bold text-emerald-600 mt-1">{allocatedTasks.length.toLocaleString()}</p>
              <span className="text-[10px] text-slate-500 font-medium">Planogram Check + CTKM</span>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Tabs View */}
      {cleanedOutlets.length > 0 && (
        <Card className="border-slate-200">
          <CardHeader className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveTab("outlets")}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  activeTab === "outlets"
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                1. Danh sách Cửa hàng Chuẩn ({cleanedOutlets.length})
              </button>
              <button
                onClick={() => setActiveTab("tasks")}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  activeTab === "tasks"
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                2. File Phân bổ Nhiệm vụ & CTKM ({allocatedTasks.length})
              </button>
            </div>

            <div className="flex items-center gap-2">
              {activeTab === "outlets" ? (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => exportCleanedOutlets("xlsx")}
                    className="text-xs text-emerald-700 border-emerald-200 bg-emerald-50/50 hover:bg-emerald-100"
                  >
                    <Download className="w-3.5 h-3.5 mr-1 text-emerald-600" /> Tải Excel 36 Cột (.xlsx)
                  </Button>
                  <Button
                    size="sm"
                    onClick={syncToDatabase}
                    disabled={isSyncing}
                    className="text-xs bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    <Database className="w-3.5 h-3.5 mr-1" /> Đồng bộ vào Database MySQL
                  </Button>
                </>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => exportAllocatedTasks("xlsx")}
                  className="text-xs text-indigo-700 border-indigo-200 bg-indigo-50/50 hover:bg-indigo-100"
                >
                  <Download className="w-3.5 h-3.5 mr-1 text-indigo-600" /> Tải File Phân bổ (.xlsx)
                </Button>
              )}
            </div>
          </CardHeader>

          <CardContent className="p-0">
            {/* Tab 1: Outlets view */}
            {activeTab === "outlets" && (
              <div>
                <div className="p-3 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                  <div className="relative w-72">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Lọc mã, tên cửa hàng, account..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <span className="text-[11px] text-slate-500">
                    Hiển thị {Math.min(filteredCleaned.length, 50)} / {filteredCleaned.length} dòng
                  </span>
                </div>

                <div className="overflow-x-auto max-h-[500px]">
                  <table className="w-full text-left text-xs text-slate-600 border-collapse">
                    <thead className="bg-slate-100 text-slate-700 font-semibold sticky top-0 z-10 text-[11px] uppercase tracking-wider">
                      <tr>
                        <th className="py-2.5 px-3">Mã CH</th>
                        <th className="py-2.5 px-3">Tên cửa hàng</th>
                        <th className="py-2.5 px-3">Loại outlet (Clean Account)</th>
                        <th className="py-2.5 px-3">Segment</th>
                        <th className="py-2.5 px-3">BU / Vùng</th>
                        <th className="py-2.5 px-3">Tỉnh/Thành phố</th>
                        <th className="py-2.5 px-3">Special Prov</th>
                        <th className="py-2.5 px-3">PROMO</th>
                        <th className="py-2.5 px-3">Geo point</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredCleaned.slice(0, 50).map((row, idx) => (
                        <tr key={idx} className="hover:bg-blue-50/40 transition-colors">
                          <td className="py-2 px-3 font-mono font-semibold text-blue-600">{row["Mã cửa hàng"]}</td>
                          <td className="py-2 px-3 font-medium text-slate-800">{row["Tên cửa hàng"]}</td>
                          <td className="py-2 px-3">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                              {row["Loại outlet"]}
                            </span>
                          </td>
                          <td className="py-2 px-3">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                row["Segment"] === "H&S"
                                  ? "bg-purple-100 text-purple-700"
                                  : row["Segment"] === "CVS"
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-blue-100 text-blue-700"
                              }`}
                            >
                              {row["Segment"]}
                            </span>
                          </td>
                          <td className="py-2 px-3 font-medium">{row["BU"]}</td>
                          <td className="py-2 px-3">{row["Tỉnh/Thành phố"]}</td>
                          <td className="py-2 px-3 text-center">
                            {row["Special Province"] === 1 ? (
                              <span className="text-[10px] bg-amber-100 text-amber-700 font-bold px-1.5 py-0.5 rounded">
                                1 (Đặc biệt)
                              </span>
                            ) : (
                              <span className="text-slate-400">0</span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-center font-bold text-slate-700">{row["PROMO"]}</td>
                          <td className="py-2 px-3 text-[11px] text-slate-400 font-mono">{row["Geo point"]}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Tab 2: Tasks view */}
            {activeTab === "tasks" && (
              <div className="overflow-x-auto max-h-[500px]">
                <table className="w-full text-left text-xs text-slate-600 border-collapse">
                  <thead className="bg-slate-100 text-slate-700 font-semibold sticky top-0 z-10 text-[11px] uppercase tracking-wider">
                    <tr>
                      <th className="py-2.5 px-4">Mã Task / Đợt / CTKM</th>
                      <th className="py-2.5 px-4">Mã cửa hàng</th>
                      <th className="py-2.5 px-4">Tình trạng</th>
                      <th className="py-2.5 px-4">Từ ngày</th>
                      <th className="py-2.5 px-4">Đến ngày</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {allocatedTasks.slice(0, 50).map((t, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="py-2 px-4 font-mono font-bold text-indigo-600">{t["Mã"]}</td>
                        <td className="py-2 px-4 font-mono text-slate-700">{t["Mã cửa hàng"]}</td>
                        <td className="py-2 px-4">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-700">
                            Hoạt động (1)
                          </span>
                        </td>
                        <td className="py-2 px-4 text-slate-500">{t["Từ ngày"]}</td>
                        <td className="py-2 px-4 text-slate-500">{t["Đến ngày"]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
