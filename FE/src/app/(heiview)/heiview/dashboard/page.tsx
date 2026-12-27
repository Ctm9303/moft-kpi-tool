"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useHeiviewFilter } from "@/context/HeiviewFilterContext";
import {
  MapPin,
  ZoomIn,
  ZoomOut,
  Maximize2,
  RotateCcw,
  RotateCw,
  FlipHorizontal,
  FlipVertical,
  Upload,
  Camera,
  CheckCircle2,
  XCircle,
  ChevronLeft,
  ChevronRight,
  Filter,
  Search,
  Plus,
  Minus,
  Store,
  Award,
  TrendingUp,
  Layers,
  ExternalLink,
} from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import { adminApi } from "@/lib/api";
import { StoreFeedbackPanel } from "@/components/shared/StoreFeedbackPanel";
import { auditStore } from "@/lib/auditStore";

// Initial stores matching live DB & Image 4 (081d1a50) and Image f3387b93
const INITIAL_STORES = [
  {
    stt: 1,
    id: "65704109",
    name: "CO.OPFOOD Hẻm 537 Nguyễn Duy Trinh",
    fullAddress: "DC BÌNH DƯƠNG, Hẻm 537, Phường Bình Trưng Đông, Thành Phố Thủ Đức, Phường Bình Trưng, Thành Phố Hồ Chí Minh",
    tier: "Gold",
    segment: "Mini",
    area: "GHCM",
    channel: "Mini",
    lat: "10.7768",
    lng: "106.7008",
    perfectStore: true,
    createdDate: "2026-11-20",
    saleName: "Đinh Hữu Phúc Thành",
    chainType: "CO.OPFOOD",
    lastFeedback: "3 giờ trước",
    lastUpdated: "23/11/2026 10:00:01",
    contactKpi: "0/2",
    kasKpi: "2/2",
    imgUrl: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80",
    attendancePhotos: [
      "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80",
    ],
    nndPhotos: [
      "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80",
    ],
    fsPhotos: [
      "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80",
    ],
    pricePhotos: [
      "https://images.unsplash.com/photo-1604719312566-8912e9227c6a?auto=format&fit=crop&w=800&q=80",
    ],
    allPhotos: [
      "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80",
    ],
  },
  {
    stt: 2,
    id: "65733475",
    name: "CO.OPSMILE 284/9 Lý Thường Kiệt",
    fullAddress: "DC BÌNH DƯƠNG, 284/9, Phường 14, Quận 10, Thành Phố Hồ Chí Minh",
    tier: "Gold",
    segment: "Mini",
    area: "GHCM",
    channel: "Mini",
    lat: "10.7712",
    lng: "106.6578",
    perfectStore: false,
    createdDate: "2026-11-20",
    saleName: "Đinh Hữu Phúc Thành",
    chainType: "CO.OPSMILE",
    lastFeedback: "3 giờ trước",
    lastUpdated: "23/11/2026 10:00:01",
    contactKpi: "0/4",
    kasKpi: "4/4",
    imgUrl: "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=400&q=80",
    attendancePhotos: [
      "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80",
    ],
    nndPhotos: [
      "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80",
    ],
    fsPhotos: [
      "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80",
    ],
    pricePhotos: [
      "https://images.unsplash.com/photo-1604719312566-8912e9227c6a?auto=format&fit=crop&w=800&q=80",
    ],
    allPhotos: [
      "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80",
    ],
  },
  {
    stt: 3,
    id: "65731078",
    name: "CO.OPSMILE 599 Điện Biên Phủ",
    fullAddress: "DC BÌNH DƯƠNG, 599, Phường 25, Quận Bình Thạnh, Thành Phố Hồ Chí Minh",
    tier: "Gold",
    segment: "Mini",
    area: "GHCM",
    channel: "Mini",
    lat: "10.8012",
    lng: "106.7135",
    perfectStore: false,
    createdDate: "2026-11-20",
    saleName: "Đinh Hữu Phúc Thành",
    chainType: "CO.OPSMILE",
    lastFeedback: "3 giờ trước",
    lastUpdated: "23/11/2026 10:00:01",
    contactKpi: "0/3",
    kasKpi: "3/3",
    imgUrl: "https://images.unsplash.com/photo-1527061011665-3652c757a4d4?auto=format&fit=crop&w=400&q=80",
    attendancePhotos: [
      "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80",
    ],
    nndPhotos: [
      "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80",
    ],
    fsPhotos: [
      "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80",
    ],
    pricePhotos: [
      "https://images.unsplash.com/photo-1604719312566-8912e9227c6a?auto=format&fit=crop&w=800&q=80",
    ],
    allPhotos: [
      "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80",
    ],
  },
  {
    stt: 4,
    id: "65990352",
    name: "SATRAFOODS 67 Củ Chi",
    fullAddress: "DC Satra Lý Thường Kiệt, 67, Tỉnh Lộ 8, Thị Trấn Củ Chi, Huyện Củ Chi, Thành Phố Hồ Chí Minh",
    tier: "Gold",
    segment: "Mini",
    area: "GHCM",
    channel: "Mini",
    lat: "10.9723",
    lng: "106.4952",
    perfectStore: true,
    createdDate: "2026-11-20",
    saleName: "Đinh Hữu Phúc Thành",
    chainType: "SATRAFOODS",
    lastFeedback: "3 giờ trước",
    lastUpdated: "23/11/2026 10:00:01",
    contactKpi: "0/2",
    kasKpi: "2/2",
    imgUrl: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=400&q=80",
    attendancePhotos: [
      "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80",
    ],
    nndPhotos: [
      "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80",
    ],
    fsPhotos: [
      "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80",
    ],
    pricePhotos: [
      "https://images.unsplash.com/photo-1604719312566-8912e9227c6a?auto=format&fit=crop&w=800&q=80",
    ],
    allPhotos: [
      "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80",
    ],
  },
  {
    stt: 5,
    id: "65710897",
    name: "SATRAFOODS 1614A Tỉnh Lộ 8",
    fullAddress: "DC Satra Lý Thường Kiệt, 1614A, Tỉnh Lộ 8, Xã An Nhơn Tây, Huyện Củ Chi, Thành Phố Hồ Chí Minh",
    tier: "Platinum",
    segment: "Mini",
    area: "GHCM",
    channel: "Mini",
    lat: "11.0215",
    lng: "106.4521",
    perfectStore: true,
    createdDate: "2026-11-20",
    saleName: "Đinh Hữu Phúc Thành",
    chainType: "SATRAFOODS",
    lastFeedback: "3 giờ trước",
    lastUpdated: "23/11/2026 10:00:01",
    contactKpi: "0/3",
    kasKpi: "3/3",
    imgUrl: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80",
    attendancePhotos: [
      "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80",
    ],
    nndPhotos: [
      "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80",
    ],
    fsPhotos: [
      "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80",
    ],
    pricePhotos: [
      "https://images.unsplash.com/photo-1604719312566-8912e9227c6a?auto=format&fit=crop&w=800&q=80",
    ],
    allPhotos: [
      "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80",
    ],
  },
  {
    stt: 6,
    id: "61400051",
    name: "WIN+5 NewLife Hạ Long",
    fullAddress: "6 NewLife, Tỉnh Quảng Ninh",
    tier: "Silver",
    segment: "Mini",
    area: "NF3",
    channel: "Mini",
    lat: "20.9500",
    lng: "107.0500",
    perfectStore: true,
    createdDate: "10/08/2026",
    saleName: "Chưa phân bổ",
    chainType: "WIN+",
    lastFeedback: "Chưa có",
    lastUpdated: "21/11/2026 23:47:04",
    contactKpi: "0%",
    kasKpi: "0%",
    imgUrl: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80",
    attendancePhotos: [
      "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80",
    ],
    nndPhotos: [
      "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80",
    ],
    fsPhotos: [
      "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80",
    ],
    pricePhotos: [
      "https://images.unsplash.com/photo-1604719312566-8912e9227c6a?auto=format&fit=crop&w=800&q=80",
    ],
    allPhotos: [
      "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80",
    ],
  },
  {
    stt: 2,
    id: "61400052",
    name: "WIN+5 Tầng 1 NewLife Hạ Long",
    fullAddress: "Tầng 1 NewLife, Tỉnh Quảng Ninh",
    tier: "Silver",
    segment: "Mini",
    area: "NF3",
    channel: "Mini",
    lat: "20.9510",
    lng: "107.0510",
    perfectStore: true,
    createdDate: "10/08/2026",
    saleName: "Chưa phân bổ",
    chainType: "WIN+",
    lastFeedback: "Chưa có",
    lastUpdated: "21/11/2026 23:47:04",
    contactKpi: "0%",
    kasKpi: "0%",
    imgUrl: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80",
    attendancePhotos: [
      "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80",
    ],
    nndPhotos: [
      "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80",
    ],
    fsPhotos: [
      "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80",
    ],
    pricePhotos: [
      "https://images.unsplash.com/photo-1604719312566-8912e9227c6a?auto=format&fit=crop&w=800&q=80",
    ],
    allPhotos: [
      "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80",
    ],
  },
  {
    stt: 3,
    id: "65709184",
    name: "BHX 6 Đường Số 40",
    fullAddress: "BHX_HCM_BCH - Kho ĐC Trần Đại Nghĩa, 6, Phường Tân Tạo, Quận Bình Tân, Phường Tân Tạo, Thành Phố Hồ Chí Minh",
    tier: "Platinum",
    segment: "Mini",
    area: "GREATER HCM",
    channel: "Mini",
    lat: "10.752358311446477",
    lng: "106.60413717148723",
    perfectStore: true,
    createdDate: "2026-11-09",
    saleName: "Lại Thái Thiện",
    chainType: "BHX",
    lastFeedback: "một giờ trước",
    lastUpdated: "10/11/2026 16:00:02",
    contactKpi: "0/1",
    kasKpi: "0/1",
    imgUrl: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80",
    attendancePhotos: [
      "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80",
    ],
    nndPhotos: [
      "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1527061011665-3652c757a4d4?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80",
    ],
    fsPhotos: [
      "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1527061011665-3652c757a4d4?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1580913428706-c311e67898b3?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1604719312566-8912e9227c6a?auto=format&fit=crop&w=800&q=80",
    ],
    pricePhotos: [
      "https://images.unsplash.com/photo-1604719312566-8912e9227c6a?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1580913428706-c311e67898b3?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1527061011665-3652c757a4d4?auto=format&fit=crop&w=800&q=80",
    ],
    allPhotos: [
      "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1527061011665-3652c757a4d4?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1580913428706-c311e67898b3?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1604719312566-8912e9227c6a?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1574634534894-89d7576c8259?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1506377247377-2a5b3b417ebb?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1470337458703-46ad1756a187?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1516594798947-e65505dbb29d?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&w=800&q=80",
    ],
  },
  {
    stt: 2,
    id: "65063905",
    name: "CO.OPFOOD 104 Thân Văn Nhiếp",
    fullAddress: "S6.s3-DC Coop Bình Dương, 104, Phường An Phú, Thành Phố Thủ Đức, Phường Bình Trưng, Thành Phố Hồ Chí Minh",
    tier: "Gold",
    segment: "Mini",
    area: "GREATER HCM",
    channel: "Mini",
    lat: "10.7812",
    lng: "106.6985",
    perfectStore: true,
    createdDate: "2026-11-09",
    saleName: "Đinh Hữu Phúc Thành",
    chainType: "CO.OPFOOD",
    lastFeedback: "một giờ trước",
    lastUpdated: "10/11/2026 16:00:02",
    contactKpi: "0/1",
    kasKpi: "0/1",
    imgUrl: "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=400&q=80",
    attendancePhotos: ["https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80"],
    nndPhotos: ["https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80"],
  },
  {
    stt: 3,
    id: "65708138",
    name: "WIN+ 3 Hẻm 537 Nguyễn Duy Trinh",
    fullAddress: "DC BÌNH DƯƠNG, Hẻm 537, Phường Bình Trưng Đông, Thành Phố Thủ Đức, Phường Bình Trưng, Thành Phố Hồ Chí Minh",
    tier: "Platinum",
    segment: "Mini",
    area: "GREATER HCM",
    channel: "Mini",
    lat: "10.7768",
    lng: "106.7008",
    perfectStore: true,
    createdDate: "2026-11-09",
    saleName: "Nguyễn Bảo Ngọc",
    chainType: "WIN+",
    lastFeedback: "một giờ trước",
    lastUpdated: "10/11/2026 16:00:02",
    contactKpi: "0/1",
    kasKpi: "0/1",
    imgUrl: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80",
    attendancePhotos: ["https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80"],
    nndPhotos: ["https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80"],
  },
  {
    stt: 4,
    id: "64305659",
    name: "WIN+ 3 290 Mai Đăng Chơn",
    fullAddress: "DC ĐÀ NẴNG, 290, Phường Hòa Quý, Quận Ngũ Hành Sơn, Phường Ngũ Hành Sơn, Thành Phố Đà Nẵng",
    tier: "Gold",
    segment: "Mini",
    area: "Central Mid",
    channel: "Mini",
    lat: "16.0544",
    lng: "108.2022",
    perfectStore: false,
    createdDate: "2026-11-09",
    saleName: "Lê Thị Minh Châu",
    chainType: "WIN+",
    lastFeedback: "2 giờ trước",
    lastUpdated: "10/11/2026 15:00:01",
    contactKpi: "0/3",
    kasKpi: "0/3",
    imgUrl: "https://images.unsplash.com/photo-1527061011665-3652c757a4d4?auto=format&fit=crop&w=400&q=80",
    attendancePhotos: ["https://images.unsplash.com/photo-1527061011665-3652c757a4d4?auto=format&fit=crop&w=800&q=80"],
    nndPhotos: ["https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80"],
  },
  {
    stt: 5,
    id: "64305661",
    name: "WIN+ 2 217 Nguyễn Duy Trinh",
    fullAddress: "DC ĐÀ NẴNG, 217, Phường Hòa Hải, Quận Ngũ Hành Sơn, Phường Ngũ Hành Sơn, Thành Phố Đà Nẵng",
    tier: "Gold",
    segment: "Mini",
    area: "Central Mid",
    channel: "Mini",
    lat: "16.0540",
    lng: "108.2020",
    perfectStore: false,
    createdDate: "2026-11-09",
    saleName: "Lê Thị Minh Châu",
    chainType: "WIN+",
    lastFeedback: "2 giờ trước",
    lastUpdated: "10/11/2026 15:00:01",
    contactKpi: "0/2",
    kasKpi: "0/2",
    imgUrl: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=400&q=80",
    attendancePhotos: ["https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80"],
    nndPhotos: ["https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80"],
  },
  {
    stt: 6,
    id: "62911921",
    name: "WIN+ 3 1 Ngõ 71 Lê Văn Lương",
    fullAddress: "1395_DC ITL, Số 1 Ngõ 71, Phường Trung Hòa, Quận Cầu Giấy, Thành Phố Hà Nội",
    tier: "Gold",
    segment: "Mini",
    area: "NORTH",
    channel: "Mini",
    lat: "21.0285",
    lng: "105.8542",
    perfectStore: true,
    createdDate: "2026-11-09",
    saleName: "Hà Thị Thúy Hằng",
    chainType: "WIN+",
    lastFeedback: "2 giờ trước",
    lastUpdated: "10/11/2026 15:00:01",
    contactKpi: "0/2",
    kasKpi: "0/2",
    imgUrl: "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=400&q=80",
    attendancePhotos: ["https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80"],
    nndPhotos: ["https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80"],
  },
  {
    stt: 7,
    id: "63203455",
    name: "WINMART+ R1 Royal City",
    fullAddress: "72A Nguyen trai, Phường Thanh Xuân, Thành Phố Hà Nội",
    tier: "Platinum",
    segment: "Mini",
    area: "MF3",
    channel: "Mini",
    lat: "21.00396",
    lng: "105.81448",
    perfectStore: true,
    createdDate: "10/07/2026",
    saleName: "Đoàn Anh Quân",
    chainType: "WIN+",
    lastFeedback: "Đã duyệt",
    lastUpdated: "23/11/2026 14:15:00",
    contactKpi: "100%",
    kasKpi: "100%",
    isAudited: true,
    imgUrl: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80",
    attendancePhotos: [
      "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80",
    ],
    nndPhotos: [
      "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80",
    ],
    fsPhotos: [
      "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80",
    ],
    pricePhotos: [
      "https://images.unsplash.com/photo-1604719312566-8912e9227c6a?auto=format&fit=crop&w=800&q=80",
    ],
    allPhotos: [
      "https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80",
    ],
  },
];

// NND Table Data matching Image 4 & 5
const NND_GROUPS = [
  {
    groupName: "Cao cấp đậm vị",
    result: "1/1",
    items: [
      { name: "02. HEINEKEN ORIGINAL 330ML", target: 0, can: 3, pack: 0, box: 0 },
      { name: "06. TIGER REGULAR 330ml", target: 1, can: 2, pack: 0, box: 18 },
      { name: "15. TIGER COOLPACK CAN (250ML)", target: 1, can: 6, pack: 0, box: 0 },
    ],
  },
  {
    groupName: "Cao cấp nhẹ êm",
    result: "1/1",
    items: [
      { name: "03. HEINEKEN SILVER 330ml", target: 1, can: 6, pack: 0, box: 6 },
      { name: "07. HEINEKEN SILVER COOLPACK 250ML", target: 1, can: 6, pack: 0, box: 0 },
      { name: "09. TIGER CRYSTAL 330ml", target: 1, can: 4, pack: 0, box: 12 },
      { name: "16. TIGER CRYSTAL COOLPACK CAN (250ML)", target: 1, can: 4, pack: 0, box: 12 },
    ],
  },
  {
    groupName: "Cao cấp mới",
    result: "1/1",
    items: [
      { name: "09. HEINEKEN KHÔNG CỒN 250ML", target: 1, can: 5, pack: 0, box: 0 },
      { name: "32. Strongbow Berries Can (330)", target: 0, can: 2, pack: 0, box: 0 },
      { name: "33. Strongbow Dark Fruit Can (330)", target: 0, can: 3, pack: 0, box: 0 },
      { name: "34. Strongbow Gold Can (330)", target: 0, can: 1, pack: 0, box: 0 },
      { name: "35. Strongbow Kiwi & Dragonfruit Bottle (330)", target: 0, can: 0, pack: 0, box: 0 },
      { name: "36. Strongbow Kiwi & Dragonfruit Can (320)", target: 0, can: 0, pack: 0, box: 0 },
      { name: "37. Strongbow Pineapple & Pomegranate Bottle (330)", target: 0, can: 0, pack: 0, box: 0 },
      { name: "38. Strongbow Pineapple & Pomegranate Can (320)", target: 0, can: 2, pack: 0, box: 0 },
    ],
  },
];

// FS (Facing Share) Items matching User Screenshots 1 & 2
// FS items matching Image fe60a1dd.jpg
const FS_ITEMS = [
  { name: "0. ĐỐI THỦ", hvn: null, comp: 192 },
  { name: "01. BIA VIET", hvn: 6, comp: null },
  { name: "02. HEINEKEN ORIGINAL 330ML", hvn: 40, comp: null },
  { name: "03. HEINEKEN ORIGINAL 250ML", hvn: 0, comp: null },
  { name: "03. HEINEKEN SILVER 330ml", hvn: 32, comp: null },
  { name: "05. HEINEKEN SILVER 330ML CHAI", hvn: 0, comp: null },
  { name: "06. HEINEKEN SILVER ALU 330ML CHAI", hvn: 2, comp: null },
  { name: "07. HEINEKEN SILVER COOLPACK 250ML", hvn: 4, comp: null },
  { name: "08. HEINEKEN KHÔNG CỒN 330ML", hvn: 0, comp: null },
  { name: "08. TIGER REGULAR 330ml", hvn: 21, comp: null },
  { name: "09. HEINEKEN KHÔNG CỒN 250ML", hvn: 4, comp: null },
  { name: "09. TIGER CRYSTAL 330ml", hvn: 22, comp: null },
  { name: "10. HEINEKEN SILVER DRAUGHT", hvn: 0, comp: null },
  { name: "15. TIGER COOLPACK CAN (250ML)", hvn: 21, comp: null },
  { name: "16. TIGER CRYSTAL COOLPACK CAN (250ML)", hvn: 6, comp: null },
  { name: "19. TIGER REGULAR DRAUGHT", hvn: 0, comp: null },
  { name: "20. TIGER SOJU 330ML", hvn: 0, comp: null },
  { name: "21. TIGER PLATINUM 330ML", hvn: 0, comp: null },
  { name: "22. LARUE BLUE", hvn: 3, comp: null },
  { name: "23. LARUE SMOOTH 330ML", hvn: 10, comp: null },
  { name: "24. LARUE SPECIAL 330ML", hvn: 3, comp: null },
  { name: "24.1. Larue Gold Can 24s (330)", hvn: 0, comp: null },
  { name: "25. EDELWEISS 330ML", hvn: 0, comp: null },
  { name: "28. BIVINA EXPORT 330ML", hvn: 0, comp: null },
  { name: "30. BIVINA (THƯỜNG)", hvn: 0, comp: null },
  { name: "31. BIVINA EXPORT 250ML", hvn: 0, comp: null },
  { name: "32. Strongbow Berries Can (330)", hvn: 2, comp: null },
  { name: "33. Strongbow Dark Fruit Can (330)", hvn: 3, comp: null },
  { name: "34. Strongbow Gold Can (330)", hvn: 1, comp: null },
  { name: "35. Strongbow Kiwi & Dragonfruit Bottle (330)", hvn: 0, comp: null },
  { name: "36. Strongbow Kiwi & Dragonfruit Can (320)", hvn: 0, comp: null },
  { name: "37. Strongbow Pineapple & Pomegranate Bottle (330)", hvn: 0, comp: null },
  { name: "38. Strongbow Pineapple & Pomegranate Can (320)", hvn: 2, comp: null },
];

// Price Compliance Items matching User Screenshots 4 & 5
const PRICE_COMPLIANCE_ITEMS = [
  { sku: "HEINEKEN SILVER 330ml, đơn vị thùng 24", floorPrice: "457,000", actualPrice: "465,000", result: "Đạt" },
  { sku: "Heineken Silver Coolpack 250ml, đơn vị thùng 24", floorPrice: "385,000", actualPrice: "385,000", result: "Đạt" },
  { sku: "Tiger Coolpack Can (250ml), đơn vị thùng 24", floorPrice: "287,000", actualPrice: "289,000", result: "Đạt" },
  { sku: "TIGER CRYSTAL 330ml, đơn vị thùng 24", floorPrice: "391,000", actualPrice: "409,000", result: "Đạt" },
  { sku: "Tiger Crystal Coolpack Can (250ml), đơn vị thùng 24", floorPrice: "293,000", actualPrice: "318,000", result: "Đạt" },
  { sku: "TIGER REGULAR 330ml, đơn vị thùng 24", floorPrice: "351,000", actualPrice: "370,000", result: "Đạt" },
];

// Planogram Table Items (chỉ giữ lại các sản phẩm có mặt trưng bày > 0)
const PLANOGRAM_ITEMS = [
  { name: "Heniken 0.0 Lon", count: 5 },
  { name: "Heniken Ori Lon", count: 3 },
  { name: "Heniken Siver Chai", count: 4 },
  { name: "Heniken Siver Lon", count: 12 },
  { name: "Tiger Ori Lon", count: 20 },
  { name: "Tiger Siver Lon", count: 16 },
  { name: "loc", count: 8 },
  { name: "thung", count: 6 },
  { name: "u dao", count: 2 },
];

export default function HeiviewDashboardPage() {
  const { success, error } = useToast();
  const { searchTerm, appliedFilters, hasActiveFilters, resetFilters } = useHeiviewFilter();

  const [stores, setStores] = useState<any[]>([]);
  const [isLoadingStores, setIsLoadingStores] = useState(false);
  const [auditTick, setAuditTick] = useState(0);

  // Lắng nghe khi Admin phê duyệt cửa hàng mới để HeiView tự động cập nhật hiển thị
  // Bỏ qua event tự phát từ syncFromServer (detail.synced === true) để tránh vòng lặp vô hạn
  useEffect(() => {
    const handleUpdate = (e: Event) => {
      if ((e as CustomEvent)?.detail?.synced) return;
      setAuditTick((t) => t + 1);
    };
    const handleFocus = () => setAuditTick((t) => t + 1);
    window.addEventListener("moft_audit_updated", handleUpdate);
    window.addEventListener("focus", handleFocus);
    return () => {
      window.removeEventListener("moft_audit_updated", handleUpdate);
      window.removeEventListener("focus", handleFocus);
    };
  }, []);

  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Expanded rows: store ID -> boolean
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Record<string, string>>({
    "65704109": "Summary", // Tab Summary by default
  });

  // Tải danh sách cửa hàng: ĐỒNG BỘ 100% VỚI KẾT QUẢ AUDIT ĐÃ ĐƯỢC ADMIN QC DUYỆT (APPROVED)
  const loadLiveOutlets = useCallback(async (searchQuery?: string) => {
    if (typeof window === "undefined") return;

    // 1. Đồng bộ trực tiếp từ MySQL (kas_portal_audits) rồi đọc các phiên audit đã được QC duyệt
    const allSaved = await auditStore.syncFromServer();
    const approvedAudits = Object.values(allSaved).filter(
      (a) => a.status === "APPROVED" || auditStore.isApprovedByQc(a.outletId)
    );

    // Chuyển đổi các bài audit đã duyệt thành danh sách cửa hàng hiển thị trên HeiView (tính KPI động 100%)
    const auditedStores = approvedAudits.map((a, idx) => {
      const checkin = a.photos?.checkin;
      const mainshelf = a.photos?.mainshelf || [];
      const overview = a.photos?.overview || [];
      const posm = a.photos?.posm || [];
      const priceUrls = (a.prices || []).map((p: any) => p.imgUrl).filter(Boolean);

      // Tính KPI NND thực tế từ skuRows (trừ nhãn doi thu)
      const hvnSkus = (a.skuRows || []).filter((r: any) => String(r.name || "").toLowerCase() !== "doi thu");
      const nndTotal = a.nndTotalCount || Math.max(1, hvnSkus.length || 7);
      const nndPassed =
        typeof a.nndPassedCount === "number"
          ? a.nndPassedCount
          : hvnSkus.filter((r: any) => r.hasCan || r.hasPack || r.hasCarton).length;
      const nndPass = nndTotal > 0 ? (nndPassed / nndTotal) * 100 >= 50 : true;

      // Tính KPI FS (%) thực tế từ số nhãn HVN / tổng (HVN + đối thủ/ủ đảo/thùng)
      const compCount =
        (a.skuRows || []).filter((r: any) => String(r.name || "").toLowerCase() === "doi thu" && r.hasCan).length +
        (a.competitors || []).filter((c: any) => c.shelfFacing === "Có" || Number(c.shelfFacing) > 0).length;
      const computedFs =
        typeof a.fsScore === "number" && a.fsScore > 0
          ? Math.round(a.fsScore)
          : Math.round((nndPassed / Math.max(1, nndPassed + compCount)) * 100);
      const targetFs = 50;

      // Tính Price Compliance thực tế
      const priceTotal = typeof a.priceTotalCount === "number" && a.priceTotalCount > 0 ? a.priceTotalCount : (a.prices?.length || 6);
      const pricePassed =
        typeof a.pricePassedCount === "number"
          ? a.pricePassedCount
          : a.prices?.length
          ? a.prices.filter((p: any) => p.isValidPrice !== false).length
          : priceTotal;
      const priceOk = priceTotal === 0 || pricePassed === priceTotal;

      // Perfect Store động
      const isPerfect =
        typeof a.perfectStore === "boolean"
          ? a.perfectStore
          : nndPass && computedFs >= targetFs && priceOk;

      const allImgs = [
        ...overview,
        ...mainshelf,
        ...posm,
        ...(checkin ? [checkin] : []),
        ...priceUrls,
      ];

      const defaultThumb =
        mainshelf[0] ||
        overview[0] ||
        checkin ||
        "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80";

      return {
        stt: idx + 1,
        id: a.outletId,
        name: a.outletName,
        fullAddress: a.outletAddress,
        tier: "Platinum",
        segment: a.outletSegment || "Mini",
        area: a.outletAddress?.includes("Hà Nội") ? "MF3" : (a.outletAddress?.includes("Đà Nẵng") ? "QN1" : "GHCM"),
        channel: a.outletSegment || "Mini",
        lat: a.geoPoint?.lat || "21.00396",
        lng: a.geoPoint?.lng || "105.81448",
        perfectStore: isPerfect,
        nndPassed,
        nndTotal,
        nndPass,
        fsActual: computedFs,
        targetFs,
        pricePassed,
        priceTotal,
        createdDate: a.auditDate || "23/11/2026",
        saleName: a.auditorName || "Đoàn Anh Quân",
        chainType: a.outletName?.includes("WIN") ? "WIN+" : "COOP",
        lastFeedback: "QC Đã duyệt",
        lastUpdated: a.updatedAt ? new Date(a.updatedAt).toLocaleString("vi-VN") : "Hôm nay",
        contactKpi: `${pricePassed}/${priceTotal}`,
        kasKpi: `${nndPassed}/${nndTotal}`,
        isAudited: true,
        hasTarget: true,
        imgUrl: defaultThumb,
        attendancePhotos: checkin ? [checkin] : (overview.length ? overview : [defaultThumb]),
        nndPhotos: mainshelf.length ? mainshelf : (overview.length ? overview : [defaultThumb]),
        fsPhotos: mainshelf.length ? mainshelf : [defaultThumb],
        pricePhotos: priceUrls.length ? priceUrls : [defaultThumb],
        allPhotos: allImgs.length ? allImgs : [defaultThumb],
        savedAudit: a,
      };
    });

    // Quy trình chuẩn 100% theo dữ liệu thực tế MySQL:
    // HeiView CHỈ hiển thị các cửa hàng ĐÃ ĐƯỢC KAS KHẢO SÁT VÀ AUDITOR/QC PHÊ DUYỆT (APPROVED)
    // Không chèn dữ liệu mẫu cứng (INITIAL_STORES) để đảm bảo khi xóa danh sách cửa hàng thì HeiView cũng trống sạch.
    setStores(auditedStores);

    if (auditedStores.length > 0) {
      const firstId = auditedStores[0].id;
      setActiveTab((prev) => (prev[firstId] ? prev : { ...prev, [firstId]: "Summary" }));
    }
  }, []);

  useEffect(() => {
    loadLiveOutlets(searchTerm);
  }, [searchTerm, auditTick, loadLiveOutlets]);

  // Filtered stores based on real criteria
  const filteredStores = useMemo(() => {
    return stores.filter((store) => {
      // 1. Search store (from header input) - Priority match by Store Code (e.g. 63203455, 61400051)
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase().trim();
        const cleanTerm = term.replace(/\D/g, "");
        const matchesId = store.id?.toLowerCase().includes(term) || (cleanTerm.length >= 4 && store.id?.replace(/\D/g, "").includes(cleanTerm));
        const matchesName = store.name?.toLowerCase().includes(term);
        const matchesAddress = store.fullAddress?.toLowerCase().includes(term);
        const matchesSale = store.saleName?.toLowerCase().includes(term);
        if (!matchesId && !matchesName && !matchesAddress && !matchesSale) return false;
        return true; // Match found by explicit search!
      }

      // 0. Quy trình chuẩn: HeiView CHỈ hiển thị những cửa hàng ĐÃ ĐƯỢC ADMIN/QC DUYỆT HOÀN THÀNH
      // Các cửa hàng chưa được audit, hoặc KAS mới gửi mà QC chưa duyệt, sẽ KHÔNG hiện trên HeiView
      if (store.isAudited === false || store.saleName === "Chưa phân bổ") {
        return false;
      }

      // Đối với các cửa hàng trong vòng đời khảo sát: Chỉ hiển thị khi Admin/QC đã bấm Duyệt (APPROVED)
      const auditRec = auditStore.getByOutletId(store.id);
      if (auditRec && auditRec.status !== "APPROVED") {
        return false;
      }

      // 2. Province (Tỉnh/Thành)
      if (appliedFilters.province) {
        const prov = appliedFilters.province.toLowerCase().replace(/^(tỉnh|thành phố)\s+/i, "").trim();
        if (!store.fullAddress?.toLowerCase().includes(prov)) return false;
      }

      // 3. Zone (Khu vực)
      if (appliedFilters.zone) {
        const z = appliedFilters.zone.toLowerCase().trim();
        const matchesArea = store.area?.toLowerCase().includes(z);
        const matchesAddr = store.fullAddress?.toLowerCase().includes(z);
        if (!matchesArea && !matchesAddr) return false;
      }

      // 4. Account (Loại hình cửa hàng: COOPXTRA, BHX, WIN+...)
      if (appliedFilters.account) {
        const acc = appliedFilters.account.toLowerCase().trim();
        const matchesChain = store.chainType?.toLowerCase().includes(acc);
        const matchesName = store.name?.toLowerCase().includes(acc);
        if (!matchesChain && !matchesName) return false;
      }

      // 5. Channel (Kênh: H&S, Mini, CVS...)
      if (appliedFilters.channel) {
        const chan = appliedFilters.channel.toLowerCase().trim();
        const matchesChan = store.channel?.toLowerCase().includes(chan);
        const matchesSeg = store.segment?.toLowerCase().includes(chan);
        if (!matchesChan && !matchesSeg) return false;
      }

      // 6. Result (Đạt/Rớt)
      if (appliedFilters.result) {
        if (appliedFilters.result === "PASS" && !store.perfectStore) return false;
        if (appliedFilters.result === "FAIL" && store.perfectStore) return false;
      }

      // 7. Sales (Tìm theo tên sale)
      if (appliedFilters.sales?.trim()) {
        const s = appliedFilters.sales.toLowerCase().trim();
        if (!store.saleName?.toLowerCase().includes(s)) return false;
      }

      // 8. Contact Center KPI
      if (appliedFilters.contactKpi?.trim()) {
        if (!store.contactKpi?.includes(appliedFilters.contactKpi.trim())) return false;
      }

      // 9. KAS/KAE KPI
      if (appliedFilters.kasKpi?.trim()) {
        if (!store.kasKpi?.includes(appliedFilters.kasKpi.trim())) return false;
      }

      return true;
    });
  }, [stores, searchTerm, appliedFilters, auditTick]);

  // Pagination state (20 stores per page as requested by user)
  const [quickFilter, setQuickFilter] = useState<"ALL" | "PASS" | "FAIL" | "PLATINUM" | "GOLD">("ALL");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 20;

  // Reset to page 1 whenever filters or search term changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, appliedFilters, quickFilter]);

  const kpiOverview = useMemo(() => {
    const total = filteredStores.length;
    const targetStores = filteredStores.filter((s: any) => s.hasTarget !== false);
    const passCount = targetStores.filter((s: any) => s.perfectStore).length;
    const passRate = targetStores.length > 0 ? Math.round((passCount / targetStores.length) * 100) : 0;
    const fsValues = targetStores.map((s: any) => Number(s.fsActual ?? 53));
    const avgFs = fsValues.length > 0 ? Math.round(fsValues.reduce((a, b) => a + b, 0) / fsValues.length) : 0;
    const platinumCount = filteredStores.filter((s: any) => String(s.tier || "").toUpperCase() === "PLATINUM").length;
    const goldCount = filteredStores.filter((s: any) => String(s.tier || "").toUpperCase() === "GOLD").length;
    const silverCount = filteredStores.filter((s: any) => String(s.tier || "").toUpperCase() === "SILVER").length;
    return { total, passCount, failCount: Math.max(0, targetStores.length - passCount), passRate, avgFs, platinumCount, goldCount, silverCount };
  }, [filteredStores]);

  const displayedStores = useMemo(() => {
    if (quickFilter === "ALL") return filteredStores;
    if (quickFilter === "PASS") return filteredStores.filter((s: any) => s.hasTarget !== false && s.perfectStore);
    if (quickFilter === "FAIL") return filteredStores.filter((s: any) => s.hasTarget !== false && !s.perfectStore);
    if (quickFilter === "PLATINUM") return filteredStores.filter((s: any) => String(s.tier || "").toUpperCase() === "PLATINUM");
    if (quickFilter === "GOLD") return filteredStores.filter((s: any) => String(s.tier || "").toUpperCase() === "GOLD");
    return filteredStores;
  }, [filteredStores, quickFilter]);

  const totalPages = Math.max(1, Math.ceil(displayedStores.length / pageSize));

  const paginatedStores = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return displayedStores.slice(start, start + pageSize);
  }, [displayedStores, currentPage, pageSize]);

  // Photo viewer states
  const [currentPhotoIdx, setCurrentPhotoIdx] = useState<Record<string, number>>({});
  const [zoomLevel, setZoomLevel] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);

  // Form responses
  const [ccDecision, setCcDecision] = useState("AGREE");
  const [kasDecision, setKasDecision] = useState("AGREE");
  const [ccResponse, setCcResponse] = useState("");
  const [kasResponse, setKasResponse] = useState("");

  const toggleRow = (id: string) => {
    if (expandedRowId === id) {
      setExpandedRowId(null);
    } else {
      setExpandedRowId(id);
      if (!activeTab[id]) {
        setActiveTab((prev) => ({ ...prev, [id]: "Summary" }));
      }
    }
  };

  const handleTabChange = (storeId: string, tabName: string) => {
    setActiveTab((prev) => ({ ...prev, [storeId]: tabName }));
    setCurrentPhotoIdx((prev) => ({ ...prev, [storeId]: 0 }));
    setZoomLevel(1);
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
  };

  const handleSendFeedback = (type: string) => {
    success(`Gửi phản hồi ${type} thành công!`, "Thông tin đã được đồng bộ vào hệ thống quản lý.");
  };

  const SUB_TABS = [
    "Summary",
    "Attendance",
    "NND",
    "FS",
    "Price Compliance",
    "Planogram",
    "Images",
  ];


  // Chia sẻ chung bảng chi tiết 7 tab Target (Summary, Attendance, NND, FS, Price Compliance, Planogram, Images) cho cả Mobile và Desktop
  const renderStoreDetailPanel = (store: any) => {
    const hasTarget = (store as any).hasTarget !== false;
    const currentTab = activeTab[store.id] || "Summary";
    const photoList: string[] =
      currentTab === "Attendance"
        ? store.attendancePhotos
        : currentTab === "NND"
        ? store.nndPhotos
        : currentTab === "FS"
        ? ((store as any).fsPhotos as string[]) || store.nndPhotos
        : currentTab === "Price Compliance"
        ? ((store as any).pricePhotos as string[]) || store.nndPhotos
        : currentTab === "Images"
        ? ((store as any).allPhotos as string[]) || store.attendancePhotos
        : store.nndPhotos;
    const activePhotoIndex = currentPhotoIdx[store.id] || 0;
    const activePhotoUrl = photoList[activePhotoIndex] || store.imgUrl;
    return (
                        <div className="w-full pb-6">
                          {/* Inner Tabs Bar */}
                          <div className="flex items-center justify-between px-3 sm:px-5 py-2.5 sm:py-3 border-b border-white/10 bg-[#020c1f]/90 overflow-x-auto gap-4">
                            <div className="flex items-center gap-1.5">
                              {SUB_TABS.map((tab) => {
                                const isActive = currentTab === tab;
                                return (
                                  <button
                                    key={tab}
                                    type="button"
                                    onClick={() => handleTabChange(store.id, tab)}
                                    className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                                      isActive
                                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 shadow-xs"
                                        : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
                                    }`}
                                  >
                                    {tab}
                                  </button>
                                );
                              })}
                            </div>
                            <span className="hidden xl:inline-flex items-center gap-1.5 text-[11px] text-slate-400 shrink-0">
                              <ExternalLink className="w-3 h-3 text-emerald-400" />
                              Chi tiết điểm bán #{store.id}
                            </span>
                          </div>

                          {/* ================================================================ */}
                          {/* 1. TAB: SUMMARY (Matching Image 2) */}
                          {/* ================================================================ */}
                          {currentTab === "Summary" && (
                            <div className="p-3 sm:p-6 space-y-4 animate-fade-in">
                              {!hasTarget && (
                                <div className="p-3 rounded-lg bg-blue-950/60 border border-blue-700/60 flex items-center justify-between text-xs text-blue-200">
                                  <div className="flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-blue-400"></span>
                                    <span>Cửa hàng này <strong>chưa nạp file Target</strong>. Các chỉ số KPI tự động hiển thị <strong>0%</strong> theo quy định.</span>
                                  </div>
                                  <span className="text-[11px] text-blue-300 italic">Sẽ tính toán sau khi nạp file Target</span>
                                </div>
                              )}

                              {/* Row 1 Cards — Nhấn từng ô để mở thẳng tab chi tiết */}
                              {(() => {
                                const pricePass = (store.pricePassed ?? 6) >= (store.priceTotal ?? 6);
                                const fsPass = (store.fsActual ?? 55) >= (store.targetFs || 50);
                                const nndPassFlag = store.nndPass !== false;
                                const failReasons: string[] = [];
                                if (!nndPassFlag) failReasons.push(`NND (${store.nndPassed ?? 0}/${store.nndTotal || 7})`);
                                if (!fsPass) failReasons.push(`FS (${store.fsActual ?? 0}%/${store.targetFs || 50}%)`);
                                if (!pricePass) failReasons.push(`Price Com (${store.pricePassed ?? 0}/${store.priceTotal ?? 6})`);
                                const firstFailTab = !pricePass ? "Price Compliance" : !fsPass ? "FS" : !nndPassFlag ? "NND" : "Attendance";
                                return (
                                  <>
                                    <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
                                      {/* Card: Perfect Store */}
                                      <button
                                        type="button"
                                        onClick={() => handleTabChange(store.id, firstFailTab)}
                                        className={`rounded-xl p-4 text-center text-white flex flex-col justify-between shadow-lg h-28 border transition-all hover:-translate-y-0.5 hover:shadow-xl cursor-pointer ${
                                          !hasTarget
                                            ? "bg-slate-700/80 border-slate-600"
                                            : store.perfectStore
                                            ? "bg-gradient-to-br from-[#008f39] to-[#00b84b] border-emerald-300/40"
                                            : "bg-gradient-to-br from-rose-600 to-red-700 border-rose-400/50"
                                        }`}
                                        title={store.perfectStore ? "Cửa hàng đạt đủ 3 chuẩn Perfect Store" : `Bấm để xem mục bị rớt: ${failReasons.join(", ")}`}
                                      >
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-white/85">
                                          Perfect Store
                                        </span>
                                        <span className="text-2xl font-black tracking-tight">{!hasTarget ? "0%" : store.perfectStore ? "ĐẠT" : "RỚT"}</span>
                                        <span className="text-[10px] text-white/90 font-semibold truncate w-full">
                                          {!hasTarget
                                            ? "Chưa có Target"
                                            : store.perfectStore
                                            ? "PICOS Standard • Đủ 3/3"
                                            : failReasons.length > 0
                                            ? `Rớt: ${failReasons.join(", ")}`
                                            : "Chưa đạt chuẩn PICOS"}
                                        </span>
                                      </button>

                                      {/* Card: NND */}
                                      <button
                                        type="button"
                                        onClick={() => handleTabChange(store.id, "NND")}
                                        className={`rounded-xl bg-white/95 p-4 text-center text-slate-900 flex flex-col justify-between shadow-md h-28 border transition-all hover:-translate-y-0.5 hover:ring-2 hover:ring-emerald-400 cursor-pointer ${
                                          hasTarget && !nndPassFlag ? "border-rose-400 ring-2 ring-rose-400/70" : "border-white/20"
                                        }`}
                                        title="Nhấn để xem chi tiết bảng NND"
                                      >
                                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">NND</span>
                                        <span className={`text-2xl font-black ${!hasTarget ? "text-slate-400" : !nndPassFlag ? "text-rose-600" : "text-emerald-600"}`}>
                                          {!hasTarget
                                            ? "0%"
                                            : typeof store.nndPassed === "number"
                                            ? `${store.nndPassed}/${store.nndTotal || 7}`
                                            : "ĐẠT"}
                                        </span>
                                        <span className="text-[10px] text-emerald-700 font-semibold">Xem chi tiết NND →</span>
                                      </button>

                                      {/* Card: FS (%) */}
                                      <button
                                        type="button"
                                        onClick={() => handleTabChange(store.id, "FS")}
                                        className={`rounded-xl bg-white/95 p-4 text-center text-slate-900 flex flex-col justify-between shadow-md h-28 border transition-all hover:-translate-y-0.5 hover:ring-2 hover:ring-emerald-400 cursor-pointer ${
                                          hasTarget && !fsPass ? "border-rose-400 ring-2 ring-rose-400/70" : "border-white/20"
                                        }`}
                                        title="Nhấn để xem chi tiết bảng Facing Share (FS)"
                                      >
                                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">FS (%)</span>
                                        <span className={`text-2xl font-black ${!hasTarget ? "text-slate-400" : fsPass ? "text-emerald-600" : "text-rose-600"}`}>
                                          {!hasTarget ? "0%" : `${store.fsActual ?? 55}/${store.targetFs || 50}`}
                                        </span>
                                        <span className="text-[10px] text-emerald-700 font-semibold">Xem chi tiết FS →</span>
                                      </button>

                                      {/* Card: Visibility */}
                                      <button
                                        type="button"
                                        onClick={() => handleTabChange(store.id, "Images")}
                                        className="rounded-xl bg-white/95 p-4 text-center text-slate-900 flex flex-col justify-between shadow-md h-28 border border-white/20 transition-all hover:-translate-y-0.5 hover:ring-2 hover:ring-emerald-400 cursor-pointer"
                                        title="Nhấn để xem ảnh trưng bày POSM / Display"
                                      >
                                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Visibility</span>
                                        <span className={`text-2xl font-black ${!hasTarget ? "text-slate-400" : "text-emerald-600"}`}>
                                          {!hasTarget ? "0%" : "1/1"}
                                        </span>
                                        <span className="text-[10px] text-slate-500 font-semibold">Xem hình ảnh →</span>
                                      </button>

                                      {/* Card: Price Compliance */}
                                      <button
                                        type="button"
                                        onClick={() => handleTabChange(store.id, "Price Compliance")}
                                        className={`rounded-xl bg-white/95 p-4 text-center text-slate-900 flex flex-col justify-between shadow-md h-28 border transition-all hover:-translate-y-0.5 hover:ring-2 hover:ring-emerald-400 cursor-pointer ${
                                          hasTarget && !pricePass ? "border-rose-400 ring-2 ring-rose-400/80 bg-rose-50/95" : "border-white/20"
                                        }`}
                                        title="Nhấn để xem chi tiết từng sản phẩm Price Compliance"
                                      >
                                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                                          Price Compliance
                                        </span>
                                        <span className={`text-2xl font-black ${!hasTarget ? "text-slate-400" : pricePass ? "text-emerald-600" : "text-rose-600"}`}>
                                          {!hasTarget
                                            ? "0%"
                                            : `${store.pricePassed ?? 6}/${store.priceTotal ?? 6}`}
                                        </span>
                                        <span className={`text-[10px] font-semibold ${hasTarget && !pricePass ? "text-rose-600" : "text-emerald-700"}`}>
                                          {hasTarget && !pricePass ? "Chưa đạt giá sàn →" : "Xem chi tiết giá →"}
                                        </span>
                                      </button>
                                    </div>

                                    {/* Row 2 Cards */}
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 max-w-4xl">
                                      {/* Card: Sales Fundamental */}
                                      <button
                                        type="button"
                                        onClick={() => handleTabChange(store.id, "Attendance")}
                                        className={`rounded-xl p-4 text-center text-white flex flex-col justify-between shadow-lg h-28 border transition-all hover:-translate-y-0.5 cursor-pointer ${
                                          !hasTarget
                                            ? "bg-slate-700/80 border-slate-600"
                                            : "bg-gradient-to-br from-[#008f39] to-[#059669] border-emerald-300/40"
                                        }`}
                                      >
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-white/85">
                                          Sales Fundamental
                                        </span>
                                        <span className="text-2xl font-black">{!hasTarget ? "0%" : "3/3"}</span>
                                        <span className="text-[10px] text-white/80 font-medium">Xem Attendance →</span>
                                      </button>

                                      {/* Card: Planogram */}
                                      <button
                                        type="button"
                                        onClick={() => handleTabChange(store.id, "Planogram")}
                                        className="rounded-xl bg-white/95 p-4 text-center text-slate-900 flex flex-col justify-between shadow-md h-28 border border-white/20 transition-all hover:-translate-y-0.5 hover:ring-2 hover:ring-emerald-400 cursor-pointer"
                                      >
                                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Planogram</span>
                                        <span className={`text-2xl font-black ${!hasTarget ? "text-slate-400" : "text-emerald-600"}`}>
                                          {!hasTarget ? "0%" : "ĐẠT"}
                                        </span>
                                        <span className="text-[10px] text-emerald-700 font-semibold">Xem Planogram →</span>
                                      </button>

                                      {/* Card: SOD (%) */}
                                      <button
                                        type="button"
                                        onClick={() => handleTabChange(store.id, "FS")}
                                        className="rounded-xl bg-white/95 p-4 text-center text-slate-900 flex flex-col justify-between shadow-md h-28 border border-white/20 transition-all hover:-translate-y-0.5 hover:ring-2 hover:ring-emerald-400 cursor-pointer"
                                      >
                                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">SOD (%)</span>
                                        <span className={`text-2xl font-black ${!hasTarget ? "text-slate-400" : "text-emerald-600"}`}>
                                          {!hasTarget ? "0%" : "94/50"}
                                        </span>
                                        <span className="text-[10px] text-slate-500 font-semibold">Share of Display →</span>
                                      </button>

                                      {/* Card: PowerClaim */}
                                      <button
                                        type="button"
                                        onClick={() => handleTabChange(store.id, "Images")}
                                        className="rounded-xl bg-white/95 p-4 text-center text-slate-900 flex flex-col justify-between shadow-md h-28 border border-white/20 transition-all hover:-translate-y-0.5 hover:ring-2 hover:ring-emerald-400 cursor-pointer"
                                      >
                                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">PowerClaim</span>
                                        <span className={`text-2xl font-black ${!hasTarget ? "text-slate-400" : "text-slate-800"}`}>
                                          {!hasTarget ? "0%" : "7/3"}
                                        </span>
                                        <span className="text-[10px] text-slate-500 font-semibold">Xem hình ảnh →</span>
                                      </button>
                                    </div>
                                  </>
                                );
                              })()}
                            </div>
                          )}

                          {/* ================================================================ */}
                          {/* 2. TAB: ATTENDANCE (Matching Image 3) */}
                          {/* ================================================================ */}
                          {currentTab === "Attendance" && (
                            <div className="p-3 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 animate-fade-in">
                              {/* Left Column: Form Tình trạng điểm bán */}
                              <div className="lg:col-span-6 space-y-4">
                                <h3 className="text-sm font-bold uppercase tracking-wider text-white">
                                  TÌNH TRẠNG ĐIỂM BÁN
                                </h3>

                                <div className="space-y-2">
                                  <p className="text-[11px] font-semibold text-amber-400">
                                    Tình trạng khảo sát điểm bán
                                  </p>
                                  <div className="space-y-1 text-xs">
                                    {[
                                      "0. Khảo sát thành công",
                                      "1. Khách hàng từ chối hợp tác",
                                      "2. Cửa hàng đang sửa chữa",
                                      "3. Chủ cửa hàng đi vắng (revisit)",
                                      "4. Cửa hàng đóng cửa tạm thời (revisit)",
                                      "5. Cửa hàng thay đổi loại hình kinh doanh",
                                      "6. Cửa hàng đóng cửa vĩnh viễn",
                                    ].map((opt, idx) => (
                                      <label
                                        key={idx}
                                        className="flex items-center gap-2 text-slate-200 cursor-pointer hover:text-white"
                                      >
                                        <input
                                          type="radio"
                                          name={`store_status_${store.id}`}
                                          defaultChecked={idx === 0}
                                          className="text-emerald-500 focus:ring-0"
                                        />
                                        <span>{opt}</span>
                                      </label>
                                    ))}
                                  </div>
                                </div>

                                <div>
                                  <label className="block text-[11px] font-medium text-slate-400 mb-1">
                                    Ngày thực hiện
                                  </label>
                                  <input
                                    type="text"
                                    defaultValue={store.createdDate}
                                    readOnly
                                    className="w-full max-w-sm px-3 py-1.5 rounded bg-[#0a1f48] border border-slate-700 text-xs text-white"
                                  />
                                </div>

                                <div>
                                  <label className="block text-[11px] font-medium text-slate-400 mb-1">Ghi chú</label>
                                  <textarea
                                    rows={3}
                                    className="w-full px-3 py-1.5 rounded bg-[#0a1f48] border border-slate-700 text-xs text-white focus:outline-none"
                                    placeholder="Ghi chú chi tiết khảo sát..."
                                  />
                                </div>

                                <div>
                                  <label className="block text-[11px] font-medium text-slate-400 mb-1">
                                    Vị trí thực hiện (GEO POINT)
                                  </label>
                                  <div className="flex items-center gap-2 max-w-sm">
                                    <input
                                      type="text"
                                      defaultValue={store.lat}
                                      readOnly
                                      className="w-1/2 px-2.5 py-1.5 rounded bg-[#0a1f48] border border-slate-700 text-[11px] text-white font-mono"
                                    />
                                    <input
                                      type="text"
                                      defaultValue={store.lng}
                                      readOnly
                                      className="w-1/2 px-2.5 py-1.5 rounded bg-[#0a1f48] border border-slate-700 text-[11px] text-white font-mono"
                                    />
                                  </div>
                                  <span className="text-blue-400 text-[11px] mt-1 inline-block">
                                    Khoảng cách 0
                                  </span>
                                </div>
                              </div>

                              {/* Right Column: Photo Viewer with Toolbar matching Image 3 */}
                              <div className="lg:col-span-6 space-y-3">
                                {/* Toolbar & Counter */}
                                <div className="flex items-center justify-between text-xs text-slate-300 pb-1 border-b border-slate-800">
                                  <span className="font-bold">
                                    {activePhotoIndex + 1}/{photoList.length}
                                  </span>

                                  {/* Photo manipulation toolbar */}
                                  <div className="flex items-center space-x-2 text-slate-300">
                                    <button
                                      onClick={() => setZoomLevel((z) => Math.min(z + 0.25, 3))}
                                      className="p-1 hover:text-white"
                                      title="Phóng to"
                                    >
                                      <ZoomIn className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={() => setZoomLevel((z) => Math.max(z - 0.25, 0.5))}
                                      className="p-1 hover:text-white"
                                      title="Thu nhỏ"
                                    >
                                      <ZoomOut className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={() => {
                                        setZoomLevel(1);
                                        setRotation(0);
                                        setFlipH(false);
                                        setFlipV(false);
                                      }}
                                      className="p-1 hover:text-white text-[10px] font-bold"
                                      title="Reset 1:1"
                                    >
                                      1:1
                                    </button>
                                    <button
                                      onClick={() => setRotation((r) => r - 90)}
                                      className="p-1 hover:text-white"
                                      title="Xoay trái"
                                    >
                                      <RotateCcw className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={() => setRotation((r) => r + 90)}
                                      className="p-1 hover:text-white"
                                      title="Xoay phải"
                                    >
                                      <RotateCw className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={() => setFlipH(!flipH)}
                                      className="p-1 hover:text-white"
                                      title="Lật ngang"
                                    >
                                      <FlipHorizontal className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={() => setFlipV(!flipV)}
                                      className="p-1 hover:text-white"
                                      title="Lật dọc"
                                    >
                                      <FlipVertical className="w-3.5 h-3.5" />
                                    </button>
                                    <button className="p-1 hover:text-white" title="Toàn màn hình">
                                      <Maximize2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>

                                {/* Main Photo Preview */}
                                <div className="relative w-full h-80 rounded-lg overflow-hidden bg-black/40 border border-slate-700 flex items-center justify-center">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={activePhotoUrl}
                                    alt="Attendance photo"
                                    style={{
                                      transform: `scale(${zoomLevel}) rotate(${rotation}deg) scaleX(${
                                        flipH ? -1 : 1
                                      }) scaleY(${flipV ? -1 : 1})`,
                                      transition: "transform 0.2s ease-out",
                                    }}
                                    className="max-h-full max-w-full object-contain"
                                  />
                                </div>

                                {/* Thumbnails Strip */}
                                <div className="flex items-center gap-2 overflow-x-auto pt-1">
                                  {photoList.map((url: string, i: number) => (
                                    <button
                                      key={i}
                                      onClick={() => setCurrentPhotoIdx((prev) => ({ ...prev, [store.id]: i }))}
                                      className={`relative w-16 h-12 rounded overflow-hidden border-2 transition-all shrink-0 ${
                                        activePhotoIndex === i ? "border-emerald-400" : "border-slate-700 opacity-60"
                                      }`}
                                    >
                                      {/* eslint-disable-next-line @next/next/no-img-element */}
                                      <img src={url} alt={`Thumb ${i}`} className="w-full h-full object-cover" />
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>
                          )}

                          {/* ================================================================ */}
                          {/* 3. TAB: NND (Matching Image 4 & Image 5) */}
                          {/* ================================================================ */}
                          {currentTab === "NND" && (
                            <div className="p-3 sm:p-6 space-y-4 animate-fade-in">
                              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                                {/* Left Column: Table & Yellow Feedback Boxes */}
                                <div className="lg:col-span-7 space-y-3">
                                  {/* Green banner: Kết quả NND: Đạt - Contained inside Left Column */}
                                  <div className="w-full bg-[#00a844] text-white px-3 py-1.5 rounded text-xs font-bold tracking-wide flex items-center justify-between shadow-xs">
                                    <div className="flex items-center gap-2">
                                      <span className="px-2.5 py-0.5 rounded bg-[#00702d] text-white font-bold text-xs select-none shadow-xs">
                                        NND
                                      </span>
                                      <span>Kết quả NND: Đạt</span>
                                    </div>
                                    <div className="flex items-center gap-6 pr-2 text-xs font-bold">
                                      <span>Actual: 4</span>
                                      <span>Target: {store.targetNnd || 4}</span>
                                      <span>Result: 100%</span>
                                    </div>
                                  </div>
                                  {/* NND SKU Table */}
                                  <div className="overflow-x-auto rounded border border-slate-700 bg-white text-slate-900 shadow-sm">
                                    <table className="w-full text-left text-[11px] border-collapse">
                                      <thead className="bg-[#f0f2f5] text-slate-700 font-bold border-b border-slate-300">
                                        <tr>
                                          <th className="p-2 border-r border-slate-300">Nhóm sản phẩm</th>
                                          <th className="p-2 border-r border-slate-300">Tên sản phẩm</th>
                                          <th className="p-2 text-center border-r border-slate-300 w-12">Target</th>
                                          <th className="p-2 text-center border-r border-slate-300 w-12">Lon</th>
                                          <th className="p-2 text-center border-r border-slate-300 w-12">Lốc</th>
                                          <th className="p-2 text-center border-r border-slate-300 w-12">Thùng</th>
                                          <th className="p-2 text-center w-14">Result</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-slate-200">
                                        {((store.savedAudit?.skuRows?.filter((r: any) => r.hasCan || r.canFacing || r.packFacing || r.cartonFacing)?.length)
  ? [
      {
        groupName: "Sản phẩm thực tế KAS đã audit",
        result: "1/1",
        items: store.savedAudit.skuRows
          .filter((r: any) => r.hasCan || r.canFacing || r.packFacing || r.cartonFacing)
          .map((r: any) => ({
            name: r.name,
            target: 1,
            can: Number(r.canFacing) || 0,
            pack: Number(r.packFacing) || 0,
            box: Number(r.cartonFacing) || 0,
          })),
      },
    ]
  : NND_GROUPS).map((group, gIdx) => (
                                          <React.Fragment key={gIdx}>
                                            {group.items.map((item: any, itemIdx: number) => (
                                              <tr key={itemIdx} className="hover:bg-slate-50">
                                                {/* Group Column: Span all rows in group */}
                                                {itemIdx === 0 && (
                                                  <td
                                                    rowSpan={group.items.length}
                                                    className="p-2.5 font-bold text-slate-900 bg-slate-50/50 align-top border-r border-slate-300"
                                                  >
                                                    {group.groupName}
                                                  </td>
                                                )}

                                                <td className="p-2 font-medium text-slate-800 border-r border-slate-300">
                                                  {item.name}
                                                </td>
                                                <td className="p-2 text-center border-r border-slate-300">{item.target}</td>
                                                <td className="p-2 text-center font-bold text-slate-900 border-r border-slate-300">
                                                  {item.can}
                                                </td>
                                                <td className="p-2 text-center border-r border-slate-300">{item.pack}</td>
                                                <td className="p-2 text-center border-r border-slate-300">{item.box}</td>

                                                {/* Result column: Span all rows in group with green background */}
                                                {itemIdx === 0 && (
                                                  <td
                                                    rowSpan={group.items.length}
                                                    className="p-2 text-center font-black text-white bg-[#00a844] align-middle"
                                                  >
                                                    {group.result}
                                                  </td>
                                                )}
                                              </tr>
                                            ))}
                                          </React.Fragment>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>

                                  {/* Yellow Feedback Box 1: Contact Center (Matching Image 5) */}
                                  <div className="rounded-xl border border-amber-300/70 bg-gradient-to-br from-amber-50 to-orange-50/70 text-slate-900 p-4 space-y-3 shadow-sm">
                                    <div className="flex items-center justify-between">
                                      <span className="font-bold text-xs uppercase">Phản hồi NND Contact Center</span>
                                      <div className="flex items-center gap-4 text-xs font-semibold">
                                        <label className="flex items-center gap-1 cursor-pointer">
                                          <input
                                            type="radio"
                                            name={`cc_nnd_${store.id}`}
                                            defaultChecked
                                            onChange={() => setCcDecision("AGREE")}
                                          />
                                          <span>Đồng ý</span>
                                        </label>
                                        <label className="flex items-center gap-1 cursor-pointer">
                                          <input
                                            type="radio"
                                            name={`cc_nnd_${store.id}`}
                                            onChange={() => setCcDecision("DISAGREE")}
                                          />
                                          <span>Từ chối</span>
                                        </label>
                                      </div>
                                    </div>

                                    <div className="space-y-1 text-xs">
                                      <div className="flex items-center gap-2">
                                        <span className="font-semibold text-slate-800 w-16">Smollan</span>
                                        <input
                                          type="text"
                                          placeholder="Phản hồi: ..."
                                          className="flex-1 px-2.5 py-1 rounded bg-white text-slate-900 border border-amber-400 text-xs focus:outline-none"
                                        />
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <span className="font-semibold text-slate-800 w-16"></span>
                                        <input
                                          type="text"
                                          placeholder="Ghi chú: ..."
                                          className="flex-1 px-2.5 py-1 rounded bg-white text-slate-900 border border-amber-400 text-xs focus:outline-none"
                                        />
                                      </div>
                                    </div>

                                    <div>
                                      <p className="text-[11px] font-bold text-slate-800 mb-1">
                                        Contact Center Cung cấp hình ảnh NND ()
                                      </p>
                                      <button className="px-3 py-1.5 rounded bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 flex items-center justify-center">
                                        <Upload className="w-4 h-4 text-slate-600" />
                                      </button>
                                    </div>

                                    <div className="flex items-center justify-between pt-1">
                                      <button
                                        onClick={() => handleSendFeedback("Contact Center")}
                                        className="px-4 py-1.5 rounded bg-white text-slate-800 border border-slate-300 hover:bg-slate-50 text-xs font-semibold"
                                      >
                                        Phản hồi
                                      </button>
                                      <button
                                        onClick={() => handleSendFeedback("Contact Center")}
                                        className="px-6 py-1.5 rounded-lg bg-[#00702a] text-white text-xs font-bold hover:bg-[#005a22] transition-colors shadow-xs cursor-pointer"
                                      >
                                        Gửi
                                      </button>
                                    </div>
                                  </div>

                                  {/* Yellow Feedback Box 2: KAS / KAE (Matching Image 5) */}
                                  <div className="rounded-xl border border-amber-300/70 bg-gradient-to-br from-amber-50 to-orange-50/70 text-slate-900 p-4 space-y-3 shadow-sm">
                                    <div className="flex items-center justify-between">
                                      <span className="font-bold text-xs uppercase">Phản hồi NND KAS/KAE</span>
                                      <div className="flex items-center gap-4 text-xs font-semibold">
                                        <label className="flex items-center gap-1 cursor-pointer">
                                          <input
                                            type="radio"
                                            name={`kas_nnd_${store.id}`}
                                            defaultChecked
                                            onChange={() => setKasDecision("AGREE")}
                                          />
                                          <span>Đồng ý</span>
                                        </label>
                                        <label className="flex items-center gap-1 cursor-pointer">
                                          <input
                                            type="radio"
                                            name={`kas_nnd_${store.id}`}
                                            onChange={() => setKasDecision("DISAGREE")}
                                          />
                                          <span>Từ chối</span>
                                        </label>
                                      </div>
                                    </div>

                                    <div className="space-y-1 text-xs">
                                      <div className="flex items-center gap-2">
                                        <span className="font-semibold text-slate-800 w-16">Smollan</span>
                                        <input
                                          type="text"
                                          placeholder="Phản hồi: ..."
                                          className="flex-1 px-2.5 py-1 rounded bg-white text-slate-900 border border-amber-400 text-xs focus:outline-none"
                                        />
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <span className="font-semibold text-slate-800 w-16"></span>
                                        <input
                                          type="text"
                                          placeholder="Ghi chú: ..."
                                          className="flex-1 px-2.5 py-1 rounded bg-white text-slate-900 border border-amber-400 text-xs focus:outline-none"
                                        />
                                      </div>
                                    </div>

                                    <div>
                                      <p className="text-[11px] font-bold text-slate-800 mb-1">
                                        KAS/KAE Cung cấp hình ảnh NND ()
                                      </p>
                                      <div className="flex items-center gap-2">
                                        <button className="px-3 py-1.5 rounded bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 flex items-center justify-center">
                                          <Upload className="w-4 h-4 text-slate-600" />
                                        </button>
                                        <button className="px-3 py-1.5 rounded bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 flex items-center justify-center">
                                          <Camera className="w-4 h-4 text-slate-600" />
                                        </button>
                                      </div>
                                    </div>

                                    <div className="flex items-center justify-between pt-1">
                                      <button
                                        onClick={() => handleSendFeedback("KAS/KAE")}
                                        className="px-4 py-1.5 rounded bg-white text-slate-800 border border-slate-300 hover:bg-slate-50 text-xs font-semibold"
                                      >
                                        Phản hồi
                                      </button>
                                      <button
                                        onClick={() => handleSendFeedback("KAS/KAE")}
                                        className="px-6 py-1.5 rounded-lg bg-[#00702a] text-white text-xs font-bold hover:bg-[#005a22] transition-colors shadow-xs cursor-pointer"
                                      >
                                        Gửi
                                      </button>
                                    </div>
                                  </div>
                                </div>

                                {/* Right Column: Photo Viewer matching Image 4 & 5 */}
                                <div className="lg:col-span-5 space-y-3">
                                  {/* Toolbar & Counter 1/5 */}
                                  <div className="flex items-center justify-between text-xs text-slate-300 pb-1 border-b border-slate-800">
                                    <span className="font-bold">
                                      {activePhotoIndex + 1}/{photoList.length}
                                    </span>

                                    {/* Photo manipulation toolbar */}
                                    <div className="flex items-center space-x-2 text-slate-300">
                                      <button
                                        onClick={() => setZoomLevel((z) => Math.min(z + 0.25, 3))}
                                        className="p-1 hover:text-white"
                                        title="Phóng to"
                                      >
                                        <ZoomIn className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        onClick={() => setZoomLevel((z) => Math.max(z - 0.25, 0.5))}
                                        className="p-1 hover:text-white"
                                        title="Thu nhỏ"
                                      >
                                        <ZoomOut className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        onClick={() => {
                                          setZoomLevel(1);
                                          setRotation(0);
                                          setFlipH(false);
                                          setFlipV(false);
                                        }}
                                        className="p-1 hover:text-white text-[10px] font-bold"
                                        title="Reset 1:1"
                                      >
                                        1:1
                                      </button>
                                      <button
                                        onClick={() => setRotation((r) => r - 90)}
                                        className="p-1 hover:text-white"
                                        title="Xoay trái"
                                      >
                                        <RotateCcw className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        onClick={() => setRotation((r) => r + 90)}
                                        className="p-1 hover:text-white"
                                        title="Xoay phải"
                                      >
                                        <RotateCw className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        onClick={() => setFlipH(!flipH)}
                                        className="p-1 hover:text-white"
                                        title="Lật ngang"
                                      >
                                        <FlipHorizontal className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        onClick={() => setFlipV(!flipV)}
                                        className="p-1 hover:text-white"
                                        title="Lật dọc"
                                      >
                                        <FlipVertical className="w-3.5 h-3.5" />
                                      </button>
                                      <button className="p-1 hover:text-white" title="Toàn màn hình">
                                        <Maximize2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>

                                  {/* Main Shelf Image */}
                                  <div className="relative w-full h-80 rounded-lg overflow-hidden bg-black/40 border border-slate-700 flex items-center justify-center">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                      src={activePhotoUrl}
                                      alt="NND Shelf photo"
                                      style={{
                                        transform: `scale(${zoomLevel}) rotate(${rotation}deg) scaleX(${
                                          flipH ? -1 : 1
                                        }) scaleY(${flipV ? -1 : 1})`,
                                        transition: "transform 0.2s ease-out",
                                      }}
                                      className="max-h-full max-w-full object-contain"
                                    />
                                  </div>

                                  {/* 5 Carousel Thumbnails */}
                                  <div className="flex items-center gap-2 overflow-x-auto pt-1">
                                    {photoList.map((url: string, i: number) => (
                                      <button
                                        key={i}
                                        onClick={() => setCurrentPhotoIdx((prev) => ({ ...prev, [store.id]: i }))}
                                        className={`relative w-16 h-12 rounded overflow-hidden border-2 transition-all shrink-0 ${
                                          activePhotoIndex === i ? "border-emerald-400" : "border-slate-700 opacity-60"
                                        }`}
                                      >
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img src={url} alt={`NND Thumb ${i}`} className="w-full h-full object-cover" />
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* ================================================================ */}
                          {/* 4. TAB: FS (Facing Share - Matching User Upload 1, 2, 3) */}
                          {/* ================================================================ */}
                          {currentTab === "FS" && (
                            <div className="p-3 sm:p-6 space-y-4 animate-fade-in">
                              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                                {/* Left Column: Table & 2 Yellow Feedback Boxes */}
                                <div className="lg:col-span-7 space-y-3">
                                  {/* Green banner with Mainshelf badge & Actual/Target/Result metrics - Contained inside Left Column */}
                                  <div className="w-full bg-[#00a844] text-white px-3 py-1.5 rounded text-xs font-bold tracking-wide flex items-center justify-between shadow-xs">
                                    <div className="flex items-center gap-2">
                                      <span className="px-2.5 py-0.5 rounded bg-[#00702d] text-white font-bold text-xs select-none shadow-xs">
                                        Mainshelf
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-6 pr-2 text-xs font-bold">
                                      <span>Actual: {store.fsActual ?? 53}%</span>
                                      <span>Target: {store.targetFs || 50}%</span>
                                      <span>Result: {Math.round(((store.fsActual ?? 53) / (store.targetFs || 50)) * 100)}%</span>
                                    </div>
                                  </div>

                                  {/* FS Products Table (Dark Navy Matching Image 1 & 2) */}
                                  <div className="overflow-x-auto rounded border border-[#1e3a6c] bg-[#051838] text-white shadow-sm max-h-[560px] overflow-y-auto">
                                    <table className="w-full text-left text-[11px] border-collapse">
                                      <thead className="bg-[#00205b] text-white font-bold border-b border-[#1e3a6c] sticky top-0 z-10 shadow-xs">
                                        <tr>
                                          <th className="p-2 border-r border-[#1e3a6c]">Product</th>
                                          <th className="p-2 text-center border-r border-[#1e3a6c] w-16">HVN</th>
                                          <th className="p-2 text-center border-r border-[#1e3a6c] w-20">Competitor</th>
                                          <th className="p-2 text-center w-16">Result</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-[#1e3a6c]/60">
                                        {((store.savedAudit?.skuRows?.filter((r: any) => r.canFacing)?.length)
  ? [
      ...(store.savedAudit.competitors || []).map((c: any) => ({
        name: `ĐỐI THỦ: ${c.name}`,
        hvn: null,
        comp: Number(c.shelfFacing) || 0,
      })),
      ...store.savedAudit.skuRows.filter((r: any) => r.canFacing).map((r: any) => ({
        name: r.name,
        hvn: Number(r.canFacing) || 0,
        comp: null,
      })),
    ]
  : FS_ITEMS).map((item, idx) => (
                                          <tr key={idx} className="hover:bg-[#0a2350]/60 transition-colors">
                                            <td className="p-2 font-medium text-slate-200 border-r border-[#1e3a6c]">
                                              {item.name}
                                            </td>
                                            <td className="p-2 text-center font-bold text-slate-100 border-r border-[#1e3a6c]">
                                              {item.hvn !== null ? item.hvn : ""}
                                            </td>
                                            <td className="p-2 text-center font-bold text-slate-100 border-r border-[#1e3a6c]">
                                              {item.comp !== null ? item.comp : ""}
                                            </td>
                                            {/* Result column spanned across all rows with 53% / () in green text */}
                                            {idx === 0 && (
                                              <td
                                                rowSpan={FS_ITEMS.length}
                                                className="p-2 text-center font-black text-[#00e676] bg-[#051838] align-middle border-l border-[#1e3a6c]"
                                              >
                                                <div className="flex flex-col items-center justify-center space-y-0.5">
                                                  <span className="text-sm font-black">53%</span>
                                                  <span className="text-xs font-bold text-[#00e676]">()</span>
                                                </div>
                                              </td>
                                            )}
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>

                                  {/* Yellow Feedback Box 1: FS Contact Center (Matching Image 3) */}
                                  <div className="rounded-xl border border-amber-300/70 bg-gradient-to-br from-amber-50 to-orange-50/70 text-slate-900 p-4 space-y-3 shadow-sm">
                                    <div className="flex items-center justify-between">
                                      <span className="font-bold text-xs uppercase">Phản hồi FS Contact Center</span>
                                      <div className="flex items-center gap-4 text-xs font-semibold">
                                        <label className="flex items-center gap-1 cursor-pointer">
                                          <input
                                            type="radio"
                                            name={`cc_fs_${store.id}`}
                                            defaultChecked
                                          />
                                          <span>Đồng ý</span>
                                        </label>
                                        <label className="flex items-center gap-1 cursor-pointer">
                                          <input
                                            type="radio"
                                            name={`cc_fs_${store.id}`}
                                          />
                                          <span>Từ chối</span>
                                        </label>
                                      </div>
                                    </div>

                                    <div className="space-y-1 text-xs">
                                      <div className="flex items-center gap-2">
                                        <span className="font-semibold text-slate-800 w-16">Smollan</span>
                                        <input
                                          type="text"
                                          placeholder="Phản hồi: ..."
                                          className="flex-1 px-2.5 py-1 rounded bg-white text-slate-900 border border-amber-400 text-xs focus:outline-none"
                                        />
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <span className="font-semibold text-slate-800 w-16"></span>
                                        <input
                                          type="text"
                                          placeholder="Ghi chú: ..."
                                          className="flex-1 px-2.5 py-1 rounded bg-white text-slate-900 border border-amber-400 text-xs focus:outline-none"
                                        />
                                      </div>
                                    </div>

                                    <div>
                                      <p className="text-[11px] font-bold text-slate-800 mb-1">
                                        Contact Center Cung cấp hình ảnh FS ()
                                      </p>
                                      <button className="px-3 py-1.5 rounded bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 flex items-center justify-center">
                                        <Upload className="w-4 h-4 text-slate-600" />
                                      </button>
                                    </div>

                                    <div className="flex items-center justify-between pt-1">
                                      <button
                                        onClick={() => handleSendFeedback("FS Contact Center")}
                                        className="px-4 py-1.5 rounded bg-white text-slate-800 border border-slate-300 hover:bg-slate-50 text-xs font-semibold"
                                      >
                                        Phản hồi
                                      </button>
                                      <button
                                        onClick={() => handleSendFeedback("FS Contact Center")}
                                        className="px-6 py-1.5 rounded-lg bg-[#00702a] text-white text-xs font-bold hover:bg-[#005a22] transition-colors shadow-xs cursor-pointer"
                                      >
                                        Gửi
                                      </button>
                                    </div>
                                  </div>

                                  {/* Yellow Feedback Box 2: FS KAS/KAE (Matching Image 3) */}
                                  <div className="rounded-xl border border-amber-300/70 bg-gradient-to-br from-amber-50 to-orange-50/70 text-slate-900 p-4 space-y-3 shadow-sm">
                                    <div className="flex items-center justify-between">
                                      <span className="font-bold text-xs uppercase">Phản hồi FS KAS/KAE</span>
                                      <div className="flex items-center gap-4 text-xs font-semibold">
                                        <label className="flex items-center gap-1 cursor-pointer">
                                          <input
                                            type="radio"
                                            name={`kas_fs_${store.id}`}
                                            defaultChecked
                                          />
                                          <span>Đồng ý</span>
                                        </label>
                                        <label className="flex items-center gap-1 cursor-pointer">
                                          <input
                                            type="radio"
                                            name={`kas_fs_${store.id}`}
                                          />
                                          <span>Từ chối</span>
                                        </label>
                                      </div>
                                    </div>

                                    <div className="space-y-1 text-xs">
                                      <div className="flex items-center gap-2">
                                        <span className="font-semibold text-slate-800 w-16">Smollan</span>
                                        <input
                                          type="text"
                                          placeholder="Phản hồi: ..."
                                          className="flex-1 px-2.5 py-1 rounded bg-white text-slate-900 border border-amber-400 text-xs focus:outline-none"
                                        />
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <span className="font-semibold text-slate-800 w-16"></span>
                                        <input
                                          type="text"
                                          placeholder="Ghi chú: ..."
                                          className="flex-1 px-2.5 py-1 rounded bg-white text-slate-900 border border-amber-400 text-xs focus:outline-none"
                                        />
                                      </div>
                                    </div>

                                    <div>
                                      <p className="text-[11px] font-bold text-slate-800 mb-1">
                                        KAS/KAE Cung cấp hình ảnh FS ()
                                      </p>
                                      <div className="flex items-center gap-2">
                                        <button className="px-3 py-1.5 rounded bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 flex items-center justify-center">
                                          <Upload className="w-4 h-4 text-slate-600" />
                                        </button>
                                        <button className="px-3 py-1.5 rounded bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 flex items-center justify-center">
                                          <Camera className="w-4 h-4 text-slate-600" />
                                        </button>
                                      </div>
                                    </div>

                                    <div className="flex items-center justify-between pt-1">
                                      <button
                                        onClick={() => handleSendFeedback("FS KAS/KAE")}
                                        className="px-4 py-1.5 rounded bg-white text-slate-800 border border-slate-300 hover:bg-slate-50 text-xs font-semibold"
                                      >
                                        Phản hồi
                                      </button>
                                      <button
                                        onClick={() => handleSendFeedback("FS KAS/KAE")}
                                        className="px-6 py-1.5 rounded-lg bg-[#00702a] text-white text-xs font-bold hover:bg-[#005a22] transition-colors shadow-xs cursor-pointer"
                                      >
                                        Gửi
                                      </button>
                                    </div>
                                  </div>
                                </div>

                                {/* Right Column: Photo Viewer matching Image fe60a1dd.jpg */}
                                <div className="lg:col-span-5 space-y-3">
                                  {/* Top header row aligning with the green banner: counter 1 / 13 */}
                                  <div className="flex items-center justify-between text-xs text-slate-300 pb-1 border-b border-slate-800">
                                    <span className="font-bold text-sm text-slate-200">
                                      {activePhotoIndex + 1} / {photoList.length > 0 ? photoList.length : 13}
                                    </span>

                                    {/* Photo manipulation toolbar */}
                                    <div className="flex items-center space-x-2 text-slate-300">
                                      <button
                                        onClick={() => setZoomLevel((z) => Math.min(z + 0.25, 3))}
                                        className="p-1 hover:text-white"
                                        title="Phóng to"
                                      >
                                        <ZoomIn className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        onClick={() => setZoomLevel((z) => Math.max(z - 0.25, 0.5))}
                                        className="p-1 hover:text-white"
                                        title="Thu nhỏ"
                                      >
                                        <ZoomOut className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        onClick={() => {
                                          setZoomLevel(1);
                                          setRotation(0);
                                          setFlipH(false);
                                          setFlipV(false);
                                        }}
                                        className="p-1 hover:text-white text-[10px] font-bold"
                                        title="Reset 1:1"
                                      >
                                        1:1
                                      </button>
                                      <button
                                        onClick={() => setRotation((r) => r - 90)}
                                        className="p-1 hover:text-white"
                                        title="Xoay trái"
                                      >
                                        <RotateCcw className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        onClick={() => setRotation((r) => r + 90)}
                                        className="p-1 hover:text-white"
                                        title="Xoay phải"
                                      >
                                        <RotateCw className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        onClick={() => setFlipH(!flipH)}
                                        className="p-1 hover:text-white"
                                        title="Lật ngang"
                                      >
                                        <FlipHorizontal className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        onClick={() => setFlipV(!flipV)}
                                        className="p-1 hover:text-white"
                                        title="Lật dọc"
                                      >
                                        <FlipVertical className="w-3.5 h-3.5" />
                                      </button>
                                      <button className="p-1 hover:text-white" title="Toàn màn hình">
                                        <Maximize2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>

                                  {/* Main FS Warehouse / Shelf Photo */}
                                  <div className="relative w-full h-80 rounded-lg overflow-hidden bg-black/40 border border-slate-700 flex items-center justify-center">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                      src={activePhotoUrl}
                                      alt="FS Warehouse Shelf photo"
                                      style={{
                                        transform: `scale(${zoomLevel}) rotate(${rotation}deg) scaleX(${
                                          flipH ? -1 : 1
                                        }) scaleY(${flipV ? -1 : 1})`,
                                        transition: "transform 0.2s ease-out",
                                      }}
                                      className="max-h-full max-w-full object-contain"
                                    />
                                  </div>

                                  {/* 8 Carousel Thumbnails */}
                                  <div className="flex items-center gap-2 overflow-x-auto pt-1">
                                    {photoList.map((url: string, i: number) => (
                                      <button
                                        key={i}
                                        onClick={() => setCurrentPhotoIdx((prev) => ({ ...prev, [store.id]: i }))}
                                        className={`relative w-16 h-12 rounded overflow-hidden border-2 transition-all shrink-0 ${
                                          activePhotoIndex === i ? "border-emerald-400" : "border-slate-700 opacity-60"
                                        }`}
                                      >
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img src={url} alt={`FS Thumb ${i}`} className="w-full h-full object-cover" />
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* ================================================================ */}
                          {/* 5. TAB: PRICE COMPLIANCE (Matching User Upload 4 & 5) */}
                          {/* ================================================================ */}
                          {currentTab === "Price Compliance" && (
                            <div className="p-3 sm:p-6 space-y-4 animate-fade-in">
                              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                                {/* Left Column: Table & 2 Yellow Feedback Boxes */}
                                <div className="lg:col-span-7 space-y-3">
                                  {/* Green banner with Actual/Target/Result metrics - Contained inside Left Column */}
                                  <div className="w-full bg-[#00a844] text-white px-3 py-1.5 rounded text-xs font-bold tracking-wide flex items-center justify-between shadow-xs">
                                    <div className="flex items-center gap-2">
                                      <span className="font-bold text-xs uppercase">Price Compliance</span>
                                    </div>
                                    <div className="flex items-center gap-6 pr-2 text-xs font-bold">
                                      <span>Actual: {store.pricePassed ?? 6}</span>
                                      <span>Target: {store.priceTotal ?? 6}</span>
                                      <span>Result: {(store.pricePassed ?? 6) >= (store.priceTotal ?? 6) ? "Đạt" : "Rớt"}</span>
                                    </div>
                                  </div>
                                  {/* Price Compliance Table (Dark Navy Matching Image 4) */}
                                  <div className="overflow-x-auto rounded border border-[#1e3a6c] bg-[#051838] text-white shadow-sm">
                                    <table className="w-full text-left text-[11px] border-collapse">
                                      <thead className="bg-[#00205b] text-white font-bold border-b border-[#1e3a6c]">
                                        <tr>
                                          <th className="p-2 border-r border-[#1e3a6c]">SKU</th>
                                          <th className="p-2 text-center border-r border-[#1e3a6c] w-24">Giá sàn</th>
                                          <th className="p-2 text-center border-r border-[#1e3a6c] w-24">Giá thực tế</th>
                                          <th className="p-2 text-center w-20">Kết quả</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-[#1e3a6c]/60">
                                        {((store.savedAudit?.prices?.length)
  ? store.savedAudit.prices.map((p: any) => ({
      name: p.productInfo,
      floorPrice: p.floorPrice ? Number(p.floorPrice).toLocaleString() + " đ" : "446,000 đ",
      actualPrice: p.storePrice ? Number(p.storePrice).toLocaleString() + " đ" : "465,000 đ",
      result: p.isValidPrice !== false ? "Đạt" : "Rớt",
    }))
  : PRICE_COMPLIANCE_ITEMS).map((item: any, idx: number) => (
                                          <tr key={idx} className="hover:bg-[#0a2350]/60 transition-colors">
                                            <td className="p-2 font-medium text-slate-200 border-r border-[#1e3a6c]">
                                              {item.sku || item.name}
                                            </td>
                                            <td className="p-2 text-center font-mono text-slate-200 border-r border-[#1e3a6c]">
                                              {item.floorPrice}
                                            </td>
                                            <td className="p-2 text-center font-mono font-bold text-slate-100 border-r border-[#1e3a6c]">
                                              {item.actualPrice}
                                            </td>
                                            <td className={`p-2 text-center font-bold ${item.result === "Rớt" ? "text-rose-400" : "text-emerald-400"}`}>
                                              {item.result}
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>

                                  {/* Yellow Feedback Box 1: Price Compliance Contact Center (Matching Image 5) */}
                                  <div className="rounded-xl border border-amber-300/70 bg-gradient-to-br from-amber-50 to-orange-50/70 text-slate-900 p-4 space-y-3 shadow-sm">
                                    <div className="flex items-center justify-between">
                                      <span className="font-bold text-xs uppercase">Phản hồi Price Compliance Contact Center</span>
                                      <div className="flex items-center gap-4 text-xs font-semibold">
                                        <label className="flex items-center gap-1 cursor-pointer">
                                          <input
                                            type="radio"
                                            name={`cc_pc_${store.id}`}
                                            defaultChecked
                                          />
                                          <span>Đồng ý</span>
                                        </label>
                                        <label className="flex items-center gap-1 cursor-pointer">
                                          <input
                                            type="radio"
                                            name={`cc_pc_${store.id}`}
                                          />
                                          <span>Từ chối</span>
                                        </label>
                                      </div>
                                    </div>

                                    <div className="space-y-1 text-xs">
                                      <div className="flex items-center gap-2">
                                        <span className="font-semibold text-slate-800 w-16">Smollan</span>
                                        <input
                                          type="text"
                                          placeholder="Phản hồi: ..."
                                          className="flex-1 px-2.5 py-1 rounded bg-white text-slate-900 border border-amber-400 text-xs focus:outline-none"
                                        />
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <span className="font-semibold text-slate-800 w-16"></span>
                                        <input
                                          type="text"
                                          placeholder="Ghi chú: ..."
                                          className="flex-1 px-2.5 py-1 rounded bg-white text-slate-900 border border-amber-400 text-xs focus:outline-none"
                                        />
                                      </div>
                                    </div>

                                    <div>
                                      <p className="text-[11px] font-bold text-slate-800 mb-1">
                                        Contact Center Cung cấp hình ảnh Price Compliance ()
                                      </p>
                                      <button className="px-3 py-1.5 rounded bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 flex items-center justify-center">
                                        <Upload className="w-4 h-4 text-slate-600" />
                                      </button>
                                    </div>

                                    <div className="flex items-center justify-between pt-1">
                                      <button
                                        onClick={() => handleSendFeedback("Price Compliance Contact Center")}
                                        className="px-4 py-1.5 rounded bg-white text-slate-800 border border-slate-300 hover:bg-slate-50 text-xs font-semibold"
                                      >
                                        Phản hồi
                                      </button>
                                      <button
                                        onClick={() => handleSendFeedback("Price Compliance Contact Center")}
                                        className="px-6 py-1.5 rounded-lg bg-[#00702a] text-white text-xs font-bold hover:bg-[#005a22] transition-colors shadow-xs cursor-pointer"
                                      >
                                        Gửi
                                      </button>
                                    </div>
                                  </div>

                                  {/* Yellow Feedback Box 2: Price Compliance KAS/KAE (Matching Image 5) */}
                                  <div className="rounded-xl border border-amber-300/70 bg-gradient-to-br from-amber-50 to-orange-50/70 text-slate-900 p-4 space-y-3 shadow-sm">
                                    <div className="flex items-center justify-between">
                                      <span className="font-bold text-xs uppercase">Phản hồi Price Compliance KAS/KAE</span>
                                      <div className="flex items-center gap-4 text-xs font-semibold">
                                        <label className="flex items-center gap-1 cursor-pointer">
                                          <input
                                            type="radio"
                                            name={`kas_pc_${store.id}`}
                                            defaultChecked
                                          />
                                          <span>Đồng ý</span>
                                        </label>
                                        <label className="flex items-center gap-1 cursor-pointer">
                                          <input
                                            type="radio"
                                            name={`kas_pc_${store.id}`}
                                          />
                                          <span>Từ chối</span>
                                        </label>
                                      </div>
                                    </div>

                                    <div className="space-y-1 text-xs">
                                      <div className="flex items-center gap-2">
                                        <span className="font-semibold text-slate-800 w-16">Smollan</span>
                                        <input
                                          type="text"
                                          placeholder="Phản hồi: ..."
                                          className="flex-1 px-2.5 py-1 rounded bg-white text-slate-900 border border-amber-400 text-xs focus:outline-none"
                                        />
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <span className="font-semibold text-slate-800 w-16"></span>
                                        <input
                                          type="text"
                                          placeholder="Ghi chú: ..."
                                          className="flex-1 px-2.5 py-1 rounded bg-white text-slate-900 border border-amber-400 text-xs focus:outline-none"
                                        />
                                      </div>
                                    </div>

                                    <div>
                                      <p className="text-[11px] font-bold text-slate-800 mb-1">
                                        KAS/KAE Cung cấp hình ảnh Price Compliance ()
                                      </p>
                                      <div className="flex items-center gap-2">
                                        <button className="px-3 py-1.5 rounded bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 flex items-center justify-center">
                                          <Upload className="w-4 h-4 text-slate-600" />
                                        </button>
                                        <button className="px-3 py-1.5 rounded bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 flex items-center justify-center">
                                          <Camera className="w-4 h-4 text-slate-600" />
                                        </button>
                                      </div>
                                    </div>

                                    <div className="flex items-center justify-between pt-1">
                                      <button
                                        onClick={() => handleSendFeedback("Price Compliance KAS/KAE")}
                                        className="px-4 py-1.5 rounded bg-white text-slate-800 border border-slate-300 hover:bg-slate-50 text-xs font-semibold"
                                      >
                                        Phản hồi
                                      </button>
                                      <button
                                        onClick={() => handleSendFeedback("Price Compliance KAS/KAE")}
                                        className="px-6 py-1.5 rounded-lg bg-[#00702a] text-white text-xs font-bold hover:bg-[#005a22] transition-colors shadow-xs cursor-pointer"
                                      >
                                        Gửi
                                      </button>
                                    </div>
                                  </div>
                                </div>

                                {/* Right Column: Photo Viewer (1/6 Price Tags) matching Image 4 & 5 */}
                                <div className="lg:col-span-5 space-y-3">
                                  {/* Toolbar & Counter 1/6 */}
                                  <div className="flex items-center justify-between text-xs text-slate-300 pb-1 border-b border-slate-800">
                                    <span className="font-bold">
                                      {activePhotoIndex + 1}/{photoList.length}
                                    </span>

                                    {/* Photo manipulation toolbar */}
                                    <div className="flex items-center space-x-2 text-slate-300">
                                      <button
                                        onClick={() => setZoomLevel((z) => Math.min(z + 0.25, 3))}
                                        className="p-1 hover:text-white"
                                        title="Phóng to"
                                      >
                                        <ZoomIn className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        onClick={() => setZoomLevel((z) => Math.max(z - 0.25, 0.5))}
                                        className="p-1 hover:text-white"
                                        title="Thu nhỏ"
                                      >
                                        <ZoomOut className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        onClick={() => {
                                          setZoomLevel(1);
                                          setRotation(0);
                                          setFlipH(false);
                                          setFlipV(false);
                                        }}
                                        className="p-1 hover:text-white text-[10px] font-bold"
                                        title="Reset 1:1"
                                      >
                                        1:1
                                      </button>
                                      <button
                                        onClick={() => setRotation((r) => r - 90)}
                                        className="p-1 hover:text-white"
                                        title="Xoay trái"
                                      >
                                        <RotateCcw className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        onClick={() => setRotation((r) => r + 90)}
                                        className="p-1 hover:text-white"
                                        title="Xoay phải"
                                      >
                                        <RotateCw className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        onClick={() => setFlipH(!flipH)}
                                        className="p-1 hover:text-white"
                                        title="Lật ngang"
                                      >
                                        <FlipHorizontal className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        onClick={() => setFlipV(!flipV)}
                                        className="p-1 hover:text-white"
                                        title="Lật dọc"
                                      >
                                        <FlipVertical className="w-3.5 h-3.5" />
                                      </button>
                                      <button className="p-1 hover:text-white" title="Toàn màn hình">
                                        <Maximize2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>

                                  {/* Main Price Tag Photo */}
                                  <div className="relative w-full h-80 rounded-lg overflow-hidden bg-black/40 border border-slate-700 flex items-center justify-center">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                      src={activePhotoUrl}
                                      alt="Price Compliance Tag photo"
                                      style={{
                                        transform: `scale(${zoomLevel}) rotate(${rotation}deg) scaleX(${
                                          flipH ? -1 : 1
                                        }) scaleY(${flipV ? -1 : 1})`,
                                        transition: "transform 0.2s ease-out",
                                      }}
                                      className="max-h-full max-w-full object-contain"
                                    />
                                  </div>

                                  {/* 6 Carousel Thumbnails */}
                                  <div className="flex items-center gap-2 overflow-x-auto pt-1">
                                    {photoList.map((url: string, i: number) => (
                                      <button
                                        key={i}
                                        onClick={() => setCurrentPhotoIdx((prev) => ({ ...prev, [store.id]: i }))}
                                        className={`relative w-16 h-12 rounded overflow-hidden border-2 transition-all shrink-0 ${
                                          activePhotoIndex === i ? "border-emerald-400" : "border-slate-700 opacity-60"
                                        }`}
                                      >
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img src={url} alt={`Price Tag Thumb ${i}`} className="w-full h-full object-cover" />
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* ================================================================ */}
                          {/* 6. TAB: PLANOGRAM (Chỉ hiển thị các sản phẩm CÓ mặt trưng bày) */}
                          {/* ================================================================ */}
                          {currentTab === "Planogram" && (() => {
                            const hasAuditSkus = Array.isArray(store.savedAudit?.skuRows) && store.savedAudit.skuRows.length > 0;
                            const auditPlanogramRows = hasAuditSkus
                              ? [
                                  ...store.savedAudit.skuRows
                                    .filter((r: any) => {
                                      const n = String(r.name || "").toLowerCase().trim();
                                      if (n === "doi thu") return false;
                                      return (
                                        Boolean(r.hasCan) ||
                                        Boolean(r.hasPack) ||
                                        Boolean(r.hasCarton) ||
                                        Number(r.canFacing || 0) > 0 ||
                                        Number(r.packFacing || 0) > 0 ||
                                        Number(r.cartonFacing || 0) > 0
                                      );
                                    })
                                    .map((r: any) => {
                                      const qty =
                                        Number(r.canFacing || 0) +
                                        Number(r.packFacing || 0) +
                                        Number(r.cartonFacing || 0);
                                      return {
                                        name: r.name,
                                        count: qty > 0 ? qty : 1,
                                        label: qty > 0 ? String(qty) : "Có",
                                      };
                                    }),
                                  ...(store.savedAudit.competitors || [])
                                    .filter((c: any) => {
                                      const n = String(c.name || "").toLowerCase().trim();
                                      if (n === "doi thu") return false;
                                      return c.shelfFacing === "Có" || Number(c.shelfFacing || 0) > 0 || Boolean(c.hasCarton);
                                    })
                                    .map((c: any) => {
                                      const qty = Number(c.shelfFacing || 0);
                                      return {
                                        name: c.name,
                                        count: qty > 0 ? qty : 1,
                                        label: qty > 0 ? String(qty) : "Có",
                                      };
                                    }),
                                ]
                              : PLANOGRAM_ITEMS.filter((item) => item.count > 0).map((item) => ({
                                  name: item.name,
                                  count: item.count,
                                  label: String(item.count),
                                }));

                            const actualPlanogram = auditPlanogramRows.reduce((sum, item) => sum + item.count, 0);
                            const targetPlanogram = hasAuditSkus ? Math.max(1, store.nndTotal || 7) : (store.targetPlano || 20);
                            const resultPlanogramPct = Math.round((actualPlanogram / targetPlanogram) * 100);

                            return (
                            <div className="p-3 sm:p-6 space-y-4 animate-fade-in">
                              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                                {/* Left Column: Table & 2 Yellow Feedback Boxes */}
                                <div className="lg:col-span-6 space-y-3">
                                  {/* Green banner with Actual / Target / Result */}
                                  <div className="w-full bg-[#00a844] text-white px-3 py-1.5 rounded text-xs font-bold tracking-wide flex flex-wrap items-center justify-between gap-2 shadow-xs">
                                    <div className="flex items-center gap-2">
                                      <span className="px-2.5 py-0.5 rounded bg-[#00702d] text-white font-bold text-xs select-none shadow-xs">
                                        Planogram
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-4 sm:gap-6 pr-2 text-xs font-bold">
                                      <span>Actual: {actualPlanogram}</span>
                                      <span>Target: {targetPlanogram}</span>
                                      <span>Result: {resultPlanogramPct}%</span>
                                    </div>
                                  </div>
                                  {/* Planogram Table (Chỉ hiển thị sản phẩm có mặt) */}
                                  <div className="overflow-x-auto rounded border border-[#1e3a6c] bg-[#051838] text-white shadow-sm max-h-[560px] overflow-y-auto">
                                    <table className="w-full text-left text-[11px] border-collapse">
                                      <thead className="bg-[#00205b] text-white font-bold border-b border-[#1e3a6c] sticky top-0 z-10 shadow-xs">
                                        <tr>
                                          <th className="p-2 border-r border-[#1e3a6c]">Product</th>
                                          <th className="p-2 text-center w-24">Planogram</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-[#1e3a6c]/60">
                                        {auditPlanogramRows.length === 0 ? (
                                          <tr>
                                            <td colSpan={2} className="p-4 text-center text-slate-400 italic">
                                              Chưa có sản phẩm nào có mặt trưng bày tại điểm bán.
                                            </td>
                                          </tr>
                                        ) : (
                                          auditPlanogramRows.map((item, idx) => (
                                            <tr key={idx} className="hover:bg-[#0a2350]/60 transition-colors">
                                              <td className="p-2 font-medium text-slate-200 border-r border-[#1e3a6c]">
                                                {item.name}
                                              </td>
                                              <td className="p-2 text-center font-bold text-emerald-300">
                                                {item.label}
                                              </td>
                                            </tr>
                                          ))
                                        )}
                                      </tbody>
                                    </table>
                                  </div>

                                  {/* Yellow Feedback Box 1: Planogram Contact Center (Matching Image 2) */}
                                  <div className="rounded-xl border border-amber-300/70 bg-gradient-to-br from-amber-50 to-orange-50/70 text-slate-900 p-4 space-y-3 shadow-sm">
                                    <div className="flex items-center justify-between">
                                      <span className="font-bold text-xs uppercase">Phản hồi Planogram Contact Center</span>
                                      <div className="flex items-center gap-4 text-xs font-semibold">
                                        <label className="flex items-center gap-1 cursor-pointer">
                                          <input
                                            type="radio"
                                            name={`cc_pl_${store.id}`}
                                            defaultChecked
                                          />
                                          <span>Đồng ý</span>
                                        </label>
                                        <label className="flex items-center gap-1 cursor-pointer">
                                          <input
                                            type="radio"
                                            name={`cc_pl_${store.id}`}
                                          />
                                          <span>Từ chối</span>
                                        </label>
                                      </div>
                                    </div>

                                    <div className="space-y-1 text-xs">
                                      <div className="flex items-center gap-2">
                                        <span className="font-semibold text-slate-800 w-16">Smollan</span>
                                        <input
                                          type="text"
                                          placeholder="Phản hồi: ..."
                                          className="flex-1 px-2.5 py-1 rounded bg-white text-slate-900 border border-amber-400 text-xs focus:outline-none"
                                        />
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <span className="font-semibold text-slate-800 w-16"></span>
                                        <input
                                          type="text"
                                          placeholder="Ghi chú: ..."
                                          className="flex-1 px-2.5 py-1 rounded bg-white text-slate-900 border border-amber-400 text-xs focus:outline-none"
                                        />
                                      </div>
                                    </div>

                                    <div>
                                      <p className="text-[11px] font-bold text-slate-800 mb-1">
                                        Contact Center Cung cấp hình ảnh Planogram ()
                                      </p>
                                      <button className="px-3 py-1.5 rounded bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 flex items-center justify-center">
                                        <Upload className="w-4 h-4 text-slate-600" />
                                      </button>
                                    </div>

                                    <div className="flex items-center justify-between pt-1">
                                      <button
                                        onClick={() => handleSendFeedback("Planogram Contact Center")}
                                        className="px-4 py-1.5 rounded bg-white text-slate-800 border border-slate-300 hover:bg-slate-50 text-xs font-semibold"
                                      >
                                        Phản hồi
                                      </button>
                                      <button
                                        onClick={() => handleSendFeedback("Planogram Contact Center")}
                                        className="px-6 py-1.5 rounded-lg bg-[#00702a] text-white text-xs font-bold hover:bg-[#005a22] transition-colors shadow-xs cursor-pointer"
                                      >
                                        Gửi
                                      </button>
                                    </div>
                                  </div>

                                  {/* Yellow Feedback Box 2: Planogram KAS/KAE (Matching Image 2) */}
                                  <div className="rounded-xl border border-amber-300/70 bg-gradient-to-br from-amber-50 to-orange-50/70 text-slate-900 p-4 space-y-3 shadow-sm">
                                    <div className="flex items-center justify-between">
                                      <span className="font-bold text-xs uppercase">Phản hồi Planogram KAS/KAE</span>
                                      <div className="flex items-center gap-4 text-xs font-semibold">
                                        <label className="flex items-center gap-1 cursor-pointer">
                                          <input
                                            type="radio"
                                            name={`kas_pl_${store.id}`}
                                            defaultChecked
                                          />
                                          <span>Đồng ý</span>
                                        </label>
                                        <label className="flex items-center gap-1 cursor-pointer">
                                          <input
                                            type="radio"
                                            name={`kas_pl_${store.id}`}
                                          />
                                          <span>Từ chối</span>
                                        </label>
                                      </div>
                                    </div>

                                    <div className="space-y-1 text-xs">
                                      <div className="flex items-center gap-2">
                                        <span className="font-semibold text-slate-800 w-16">Smollan</span>
                                        <input
                                          type="text"
                                          placeholder="Phản hồi: ..."
                                          className="flex-1 px-2.5 py-1 rounded bg-white text-slate-900 border border-amber-400 text-xs focus:outline-none"
                                        />
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <span className="font-semibold text-slate-800 w-16"></span>
                                        <input
                                          type="text"
                                          placeholder="Ghi chú: ..."
                                          className="flex-1 px-2.5 py-1 rounded bg-white text-slate-900 border border-amber-400 text-xs focus:outline-none"
                                        />
                                      </div>
                                    </div>

                                    <div>
                                      <p className="text-[11px] font-bold text-slate-800 mb-1">
                                        KAS/KAE Cung cấp hình ảnh Planogram ()
                                      </p>
                                      <div className="flex items-center gap-2">
                                        <button className="px-3 py-1.5 rounded bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 flex items-center justify-center">
                                          <Upload className="w-4 h-4 text-slate-600" />
                                        </button>
                                        <button className="px-3 py-1.5 rounded bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 flex items-center justify-center">
                                          <Camera className="w-4 h-4 text-slate-600" />
                                        </button>
                                      </div>
                                    </div>

                                    <div className="flex items-center justify-between pt-1">
                                      <button
                                        onClick={() => handleSendFeedback("Planogram KAS/KAE")}
                                        className="px-4 py-1.5 rounded bg-white text-slate-800 border border-slate-300 hover:bg-slate-50 text-xs font-semibold"
                                      >
                                        Phản hồi
                                      </button>
                                      <button
                                        onClick={() => handleSendFeedback("Planogram KAS/KAE")}
                                        className="px-6 py-1.5 rounded-lg bg-[#00702a] text-white text-xs font-bold hover:bg-[#005a22] transition-colors shadow-xs cursor-pointer"
                                      >
                                        Gửi
                                      </button>
                                    </div>
                                  </div>
                                </div>

                                {/* Right Column: Clean Dark Navy Canvas with Fullscreen Button matching Image 1 */}
                                <div className="lg:col-span-6 flex flex-col justify-between rounded border border-slate-800 bg-[#030e24] p-4 min-h-[300px]">
                                  <div className="flex justify-end">
                                    <button
                                      className="p-1.5 rounded bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                                      title="Toàn màn hình"
                                    >
                                      <Maximize2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                  <div className="flex flex-col items-center justify-center text-center py-16 text-slate-500">
                                    <p className="text-xs">Sơ đồ phối cảnh Planogram hiển thị đầy đủ theo chuẩn PICOS</p>
                                    <span className="text-[11px] text-slate-600 mt-1">
                                      Đạt {actualPlanogram}/{targetPlanogram} chỉ tiêu trưng bày ({auditPlanogramRows.length} SKU có mặt)
                                    </span>
                                  </div>
                                  <div></div>
                                </div>
                              </div>
                            </div>
                            );
                          })()}

                          {/* ================================================================ */}
                          {/* 7. TAB: IMAGES (Full 22 Audit Photos matching Image 3) */}
                          {/* ================================================================ */}
                          {currentTab === "Images" && (
                            <div className="p-3 sm:p-6 space-y-4 animate-fade-in">
                              {/* Header Toolbar & Counter (1 / 22) */}
                              <div className="flex items-center justify-between text-xs text-slate-300 pb-2 border-b border-slate-800">
                                <span className="font-bold text-sm tracking-wide">
                                  {activePhotoIndex + 1} / {photoList.length}
                                </span>

                                {/* Photo manipulation toolbar */}
                                <div className="flex items-center space-x-2 text-slate-300">
                                  <button
                                    onClick={() => setZoomLevel((z) => Math.min(z + 0.25, 3))}
                                    className="p-1.5 hover:text-white hover:bg-slate-800 rounded transition-colors"
                                    title="Phóng to"
                                  >
                                    <ZoomIn className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => setZoomLevel((z) => Math.max(z - 0.25, 0.5))}
                                    className="p-1.5 hover:text-white hover:bg-slate-800 rounded transition-colors"
                                    title="Thu nhỏ"
                                  >
                                    <ZoomOut className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => {
                                      setZoomLevel(1);
                                      setRotation(0);
                                      setFlipH(false);
                                      setFlipV(false);
                                    }}
                                    className="px-2 py-1 hover:text-white hover:bg-slate-800 rounded text-xs font-bold transition-colors"
                                    title="Reset 1:1"
                                  >
                                    1:1
                                  </button>
                                  <button
                                    onClick={() => setRotation((r) => r - 90)}
                                    className="p-1.5 hover:text-white hover:bg-slate-800 rounded transition-colors"
                                    title="Xoay trái"
                                  >
                                    <RotateCcw className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => setRotation((r) => r + 90)}
                                    className="p-1.5 hover:text-white hover:bg-slate-800 rounded transition-colors"
                                    title="Xoay phải"
                                  >
                                    <RotateCw className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => setFlipH(!flipH)}
                                    className="p-1.5 hover:text-white hover:bg-slate-800 rounded transition-colors"
                                    title="Lật ngang"
                                  >
                                    <FlipHorizontal className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => setFlipV(!flipV)}
                                    className="p-1.5 hover:text-white hover:bg-slate-800 rounded transition-colors"
                                    title="Lật dọc"
                                  >
                                    <FlipVertical className="w-4 h-4" />
                                  </button>
                                  <button
                                    className="p-1.5 hover:text-white hover:bg-slate-800 rounded transition-colors"
                                    title="Toàn màn hình"
                                  >
                                    <Maximize2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>

                              {/* Big Main Photo Preview */}
                              <div className="relative w-full h-[260px] sm:h-[460px] rounded-lg overflow-hidden bg-black/60 border border-slate-700 flex items-center justify-center shadow-lg">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={activePhotoUrl}
                                  alt={`Audit Photo ${activePhotoIndex + 1}`}
                                  style={{
                                    transform: `scale(${zoomLevel}) rotate(${rotation}deg) scaleX(${
                                      flipH ? -1 : 1
                                    }) scaleY(${flipV ? -1 : 1})`,
                                    transition: "transform 0.2s ease-out",
                                  }}
                                  className="max-h-full max-w-full object-contain"
                                />
                              </div>

                              {/* 22 Thumbnails Horizontal Strip */}
                              <div className="flex items-center gap-2 overflow-x-auto py-2 px-1 bg-[#030e24] rounded-lg border border-slate-800">
                                {photoList.map((url: string, i: number) => (
                                  <button
                                    key={i}
                                    onClick={() => setCurrentPhotoIdx((prev) => ({ ...prev, [store.id]: i }))}
                                    className={`relative w-20 h-14 rounded overflow-hidden border-2 transition-all shrink-0 ${
                                      activePhotoIndex === i
                                        ? "border-emerald-400 scale-105 shadow-md shadow-emerald-500/20"
                                        : "border-slate-700 opacity-60 hover:opacity-100"
                                    }`}
                                  >
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={url} alt={`Thumb ${i + 1}`} className="w-full h-full object-cover" />
                                    <span className="absolute bottom-0 right-0 px-1 py-0.2 bg-black/70 text-[9px] text-white font-mono">
                                      {i + 1}
                                    </span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* ================================================================ */}
                          {/* PHẢN HỒI 2 CHIỀU: PHẦN 1 (KAS) & PHẦN 2 (KHÁCH HÀNG HEIVIEW) */}
                          {/* ================================================================ */}
                          <StoreFeedbackPanel
                            outletId={String(store.id)}
                            storeName={store.name}
                            viewerRole="CLIENT"
                            theme="dark"
                          />
                        </div>
    );
  };

  if (!isMounted) {
    return (
      <div className="min-h-screen bg-[#f3f4f6] flex items-center justify-center p-8">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-bold text-slate-600">Đang đồng bộ dữ liệu báo cáo HeiView...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-5 space-y-5 text-slate-900">
      {/* Executive KPI Overview Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Total Approved Outlets */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Cửa hàng đã duyệt QC
            </p>
            <div className="flex items-baseline gap-2 mt-1.5">
              <span className="text-2xl font-black text-slate-900">
                {kpiOverview.total.toLocaleString()}
              </span>
              <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                Realtime
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Hiển thị trực tiếp các điểm bán đạt chuẩn duyệt
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center shadow-sm shrink-0">
            <Store className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 2: Perfect Store Rate */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Tỷ lệ Perfect Store
              </p>
              <div className="flex items-baseline gap-2 mt-1.5">
                <span className="text-2xl font-black text-[#00702a]">{kpiOverview.passRate}%</span>
                <span className="text-xs font-semibold text-slate-500">
                  ({kpiOverview.passCount} Đạt / {kpiOverview.failCount} Rớt)
                </span>
              </div>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#00702a] to-[#00a844] text-white flex items-center justify-center shadow-sm shrink-0">
              <Award className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2.5 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#00702a] to-emerald-400 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, kpiOverview.passRate)}%` }}
            />
          </div>
        </div>

        {/* KPI 3: Facing Share Average */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Trung bình Facing Share
              </p>
              <div className="flex items-baseline gap-2 mt-1.5">
                <span className="text-2xl font-black text-slate-900">{kpiOverview.avgFs}%</span>
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                    kpiOverview.avgFs >= 50
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-amber-50 text-amber-700 border border-amber-200"
                  }`}
                >
                  Target ≥ 50%
                </span>
              </div>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            Tỷ lệ trưng bày kệ chính HVN trên tổng ngành hàng
          </p>
        </div>

        {/* KPI 4: Tier Distribution */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex items-center justify-between">
          <div className="flex-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Cơ cấu Phân hạng (Tier)
            </p>
            <div className="flex flex-wrap items-center gap-1.5 mt-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                Platinum: {kpiOverview.platinumCount}
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                Gold: {kpiOverview.goldCount}
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                Silver: {kpiOverview.silverCount}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1.5">
              Nhấn dòng cửa hàng để xem chi tiết 7 tab KPI
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center shadow-sm shrink-0 ml-2">
            <Layers className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Quick Filter Pills + Active Filter Chips */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white px-4 py-3 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { key: "ALL", label: "Tất cả", count: kpiOverview.total },
            { key: "PASS", label: "Đạt Perfect Store", count: kpiOverview.passCount },
            { key: "FAIL", label: "Chưa đạt (Rớt)", count: kpiOverview.failCount },
            { key: "PLATINUM", label: "Platinum", count: kpiOverview.platinumCount },
            { key: "GOLD", label: "Gold", count: kpiOverview.goldCount },
          ].map((pill) => {
            const active = quickFilter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => setQuickFilter(pill.key as any)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? "bg-[#00702a] text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/80"
                }`}
              >
                <span>{pill.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                    active ? "bg-white/20 text-white" : "bg-white text-slate-700"
                  }`}
                >
                  {pill.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {hasActiveFilters && (
            <>
              <span className="font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                Đang lọc: {displayedStores.length} / {stores.length} CH
              </span>
              {appliedFilters.province && (
                <span className="bg-slate-100 text-slate-700 px-2 py-1 rounded-lg font-medium">
                  Tỉnh: {appliedFilters.province}
                </span>
              )}
              {appliedFilters.zone && (
                <span className="bg-slate-100 text-slate-700 px-2 py-1 rounded-lg font-medium">
                  Zone: {appliedFilters.zone}
                </span>
              )}
              {appliedFilters.account && (
                <span className="bg-slate-100 text-slate-700 px-2 py-1 rounded-lg font-medium">
                  Chuỗi: {appliedFilters.account}
                </span>
              )}
              {appliedFilters.channel && (
                <span className="bg-slate-100 text-slate-700 px-2 py-1 rounded-lg font-medium">
                  Kênh: {appliedFilters.channel}
                </span>
              )}
              {appliedFilters.result && (
                <span className="bg-slate-100 text-slate-700 px-2 py-1 rounded-lg font-medium">
                  KQ: {appliedFilters.result === "PASS" ? "ĐẠT" : "RỚT"}
                </span>
              )}
              {searchTerm && (
                <span className="bg-blue-50 text-blue-700 border border-blue-200 px-2 py-1 rounded-lg font-medium">
                  Tìm: &ldquo;{searchTerm}&rdquo;
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  resetFilters();
                  setQuickFilter("ALL");
                }}
                className="text-xs font-bold text-rose-600 hover:text-rose-800 hover:underline cursor-pointer"
              >
                Xóa bộ lọc
              </button>
            </>
          )}
        </div>
      </div>

      {/* Mobile Responsive Card View (< md) */}
      <div className="md:hidden space-y-3">
        {paginatedStores.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center space-y-2 shadow-xs">
            <p className="text-sm font-bold text-slate-700">
              {stores.length === 0
                ? "Chưa có cửa hàng nào được QC phê duyệt hiển thị trên HeiView"
                : "Không tìm thấy cửa hàng nào phù hợp với bộ lọc."}
            </p>
            <p className="text-xs text-slate-500">
              {stores.length === 0
                ? "Quy trình: Import Cửa hàng → Phân bổ ToVisit / Nhân viên → KAS khảo sát → Auditor duyệt (Approved)."
                : "Hãy thử đổi tiêu chí hoặc xóa bộ lọc."}
            </p>
          </div>
        ) : (
          paginatedStores.map((store) => {
            const isExpanded = expandedRowId === store.id;
            const hasTarget = (store as any).hasTarget !== false;
            return (
              <div
                key={`mobile-${store.id}`}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden"
              >
                <div className="p-3.5 flex items-start gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={store.imgUrl}
                    alt={store.name}
                    className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                        {store.tier}
                      </span>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {store.area}
                      </span>
                      {hasTarget && (
                        <span
                          className={`ml-auto inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            store.perfectStore
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-rose-50 text-rose-700 border-rose-200"
                          }`}
                        >
                          {store.perfectStore ? "✓ ĐẠT" : "✕ RỚT"}
                        </span>
                      )}
                    </div>
                    <h3 className="font-bold text-sm text-slate-900 leading-snug">
                      {store.name}
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                      #{store.id} • {store.fullAddress}
                    </p>
                    <div className="flex items-center justify-between gap-2 mt-2.5 pt-2 border-t border-slate-100 text-[11px]">
                      <span className="text-slate-600 font-medium truncate">
                        KAS: <strong>{store.saleName}</strong>
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <a
                          href={`https://www.google.com/maps?q=${store.lat},${store.lng}`}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded-lg bg-blue-50 text-blue-600"
                          title="Google Maps"
                        >
                          <MapPin className="w-3.5 h-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => toggleRow(store.id)}
                          className="px-2.5 py-1 rounded-lg bg-[#00702a] text-white font-bold text-[11px] cursor-pointer"
                        >
                          {isExpanded ? "Thu gọn" : "Xem KPI"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {isExpanded && (
                  <div className="bg-gradient-to-b from-[#061838] to-[#030e24] text-white border-t border-emerald-500/30 overflow-x-hidden">
                    {renderStoreDetailPanel(store)}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Table Container (md+) */}
      <div className="hidden md:block w-full overflow-hidden rounded-2xl border border-slate-200/90 shadow-sm bg-white">
        <div className="w-full overflow-x-auto">
        <table className="w-full text-left border-collapse">
          {/* Master Header - Executive Heineken Green Gradient */}
          <thead className="bg-gradient-to-r from-[#005822] via-[#00702a] to-[#047857] text-white font-semibold text-[11px] uppercase tracking-wider select-none">
            <tr>
              <th className="py-3.5 px-2.5 text-center w-10"></th>
              <th className="py-3.5 px-2 text-center w-12">STT</th>
              <th className="py-3.5 px-3 text-center">Hình ảnh</th>
              <th className="py-3.5 px-2 text-center">DA</th>
              <th className="py-3.5 px-3 min-w-[290px]">Cửa hàng</th>
              <th className="py-3.5 px-3 text-center">Khu vực</th>
              <th className="py-3.5 px-2 text-center">Kênh</th>
              <th className="py-3.5 px-2 text-center">Geo</th>
              <th className="py-3.5 px-3 text-center">Perfect Store</th>
              <th className="py-3.5 px-3 text-center">Ngày tạo</th>
              <th className="py-3.5 px-3 text-center">Nhân viên KAS</th>
              <th className="py-3.5 px-2 text-center">Chuỗi</th>
              <th className="py-3.5 px-3 text-center">Phản hồi</th>
              <th className="py-3.5 px-3 text-center">Cập nhật cuối</th>
              <th className="py-3.5 px-2 text-center">CC KPI</th>
              <th className="py-3.5 px-2.5 text-center">KAS KPI</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 text-slate-800">
            {paginatedStores.map((store, idx) => {
              const currentStt = (currentPage - 1) * pageSize + idx + 1;
              const isExpanded = expandedRowId === store.id;
              const hasTarget = (store as any).hasTarget !== false;
              const tierUpper = String(store.tier || "").toUpperCase();
              const tierClass =
                tierUpper === "PLATINUM"
                  ? "bg-purple-50 text-purple-700 border-purple-200"
                  : tierUpper === "GOLD"
                  ? "bg-amber-50 text-amber-800 border-amber-200"
                  : tierUpper === "SILVER"
                  ? "bg-slate-100 text-slate-700 border-slate-300"
                  : "bg-orange-50 text-orange-700 border-orange-200";

              return (
                <React.Fragment key={store.id}>
                  {/* Master Store Row */}
                  <tr
                    className={`transition-colors hover:bg-emerald-50/40 ${
                      isExpanded ? "bg-emerald-50/60" : idx % 2 === 1 ? "bg-slate-50/35" : "bg-white"
                    }`}
                  >
                    {/* Toggle Button */}
                    <td className="py-3.5 px-2.5 text-center">
                      <button
                        type="button"
                        onClick={() => toggleRow(store.id)}
                        className={`w-6 h-6 rounded-lg flex items-center justify-center border transition-all cursor-pointer mx-auto ${
                          isExpanded
                            ? "bg-[#00702a] border-[#00702a] text-white shadow-xs"
                            : "bg-white border-slate-300 text-slate-600 hover:border-[#00702a] hover:text-[#00702a]"
                        }`}
                        title={isExpanded ? "Thu gọn chi tiết" : "Xem chi tiết 7 tab KPI"}
                      >
                        {isExpanded ? <Minus className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                      </button>
                    </td>

                    {/* STT */}
                    <td className="py-3.5 px-2 text-center font-bold text-slate-500 text-xs font-mono">
                      {currentStt}
                    </td>

                    {/* Thumbnail */}
                    <td className="py-3.5 px-3 text-center">
                      <button
                        type="button"
                        onClick={() => toggleRow(store.id)}
                        className="relative w-16 h-12 rounded-xl overflow-hidden border border-slate-200 mx-auto shadow-xs block group cursor-pointer"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={store.imgUrl}
                          alt={store.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        />
                      </button>
                    </td>

                    {/* DA */}
                    <td className="py-3.5 px-2 text-center text-slate-400 text-xs">—</td>

                    {/* Store Info */}
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${tierClass}`}>
                          {store.tier}
                        </span>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {store.segment}
                        </span>
                        <span className="text-[10px] font-mono font-semibold text-slate-400">
                          #{store.id}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleRow(store.id)}
                        className="text-slate-900 hover:text-[#00702a] font-bold text-[13px] text-left cursor-pointer block transition-colors"
                      >
                        {store.name}
                      </button>
                      <p className="text-[11px] text-slate-500 leading-snug mt-0.5 max-w-md line-clamp-2">
                        {store.fullAddress}
                      </p>
                    </td>

                    {/* Khu vực */}
                    <td className="py-3.5 px-3 text-center">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold">
                        {store.area}
                      </span>
                    </td>

                    {/* Kênh */}
                    <td className="py-3.5 px-2 text-center text-xs text-slate-600 font-medium">
                      {store.channel}
                    </td>

                    {/* Geo Link */}
                    <td className="py-3.5 px-2 text-center">
                      <a
                        href={`https://www.google.com/maps?q=${store.lat},${store.lng}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors"
                        title={`Mở bản đồ: ${store.lat}, ${store.lng}`}
                      >
                        <MapPin className="w-4 h-4" />
                      </a>
                    </td>

                    {/* Perfect Store */}
                    <td className="py-3.5 px-3 text-center">
                      {!hasTarget ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-slate-100 text-slate-500 font-bold text-[11px]">
                          0%
                        </span>
                      ) : store.perfectStore ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[11px]">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          ĐẠT
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-bold text-[11px]">
                          <XCircle className="w-3.5 h-3.5 text-rose-500" />
                          RỚT
                        </span>
                      )}
                    </td>

                    {/* Ngày tạo */}
                    <td className="py-3.5 px-3 text-center text-slate-600 text-xs font-mono whitespace-nowrap">
                      {store.createdDate}
                    </td>

                    {/* Sale */}
                    <td className="py-3.5 px-3 text-center font-semibold text-slate-800 text-xs">
                      {store.saleName}
                    </td>

                    {/* Loại */}
                    <td className="py-3.5 px-2 text-center">
                      <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100 font-bold text-[11px]">
                        {store.chainType}
                      </span>
                    </td>

                    {/* Phản hồi */}
                    <td className="py-3.5 px-3 text-center text-slate-500 text-xs">
                      {store.lastFeedback}
                    </td>

                    {/* Cập nhật cuối */}
                    <td className="py-3.5 px-3 text-center text-slate-500 text-[11px] font-mono whitespace-nowrap">
                      {store.lastUpdated}
                    </td>

                    {/* Contact Center KPI */}
                    <td className="py-3.5 px-2 text-center font-bold text-slate-700 text-xs font-mono">
                      {store.contactKpi}
                    </td>

                    {/* KAS/KAE KPI */}
                    <td className="py-3.5 px-2.5 text-center font-bold text-emerald-700 text-xs font-mono">
                      {store.kasKpi}
                    </td>
                  </tr>

                  {/* ========================================================================= */}
                  {/* EXPANDABLE ACCORDION DETAIL ROW (Executive Dark Navy Panel) */}
                  {/* ========================================================================= */}
                  {isExpanded && (
                    <tr className="bg-gradient-to-b from-[#061838] to-[#030e24] text-white">
                      <td colSpan={16} className="p-0 border-b-2 border-emerald-500/30">
                        {renderStoreDetailPanel(store)}
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}

            {displayedStores.length === 0 && (
              <tr>
                <td colSpan={16} className="py-16 text-center text-slate-500 bg-slate-50/40">
                  {stores.length === 0 ? (
                    <div className="max-w-md mx-auto space-y-2">
                      <p className="text-sm font-bold text-slate-700">
                        Chưa có cửa hàng nào được QC phê duyệt hiển thị trên HeiView
                      </p>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Dữ liệu thực tế sẽ tự động xuất hiện theo đúng quy trình:
                        <br />
                        <span className="font-semibold text-emerald-700">
                          Import Cửa hàng → Phân bổ ToVisit / Nhân viên → KAS khảo sát → Auditor duyệt (Approved)
                        </span>
                      </p>
                    </div>
                  ) : (
                    <>
                      <p className="text-sm font-bold text-slate-700 mb-1">
                        Không tìm thấy cửa hàng nào phù hợp với bộ lọc hiện tại.
                      </p>
                      <p className="text-xs text-slate-400 mb-4">
                        Hãy thử thay đổi tiêu chí tìm kiếm hoặc đặt lại bộ lọc để xem toàn bộ danh sách.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          resetFilters();
                          setQuickFilter("ALL");
                        }}
                        className="px-4 py-2 rounded-xl bg-[#00702a] text-white text-xs font-semibold hover:bg-[#005a22] transition-colors shadow-xs cursor-pointer"
                      >
                        Xóa tất cả bộ lọc
                      </button>
                    </>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
        </div>

      {/* Pagination at bottom: 20 stores per page */}
      <div className="flex flex-col sm:flex-row items-center justify-between px-5 py-3.5 gap-3 text-xs text-slate-600 border-t border-slate-100 bg-slate-50/70 select-none">
        <div>
          <span>Hiển thị </span>
          <span className="font-bold text-slate-900">
            {displayedStores.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}
          </span>
          <span> - </span>
          <span className="font-bold text-slate-900">
            {Math.min(currentPage * pageSize, displayedStores.length)}
          </span>
          <span> trong tổng số </span>
          <span className="font-bold text-slate-900">{displayedStores.length}</span>
          <span> cửa hàng (20 cửa hàng/trang)</span>
        </div>

        <div className="flex items-center space-x-1">
          <button
            type="button"
            disabled={currentPage === 1}
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors flex items-center justify-center"
            title="Trang trước"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {Array.from({ length: totalPages }, (_, i) => i + 1)
            .filter((p) => {
              if (totalPages <= 7) return true;
              return p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1;
            })
            .reduce<(number | string)[]>((acc, p, idx, arr) => {
              if (idx > 0 && (p as number) - (arr[idx - 1] as number) > 1) {
                acc.push("...");
              }
              acc.push(p);
              return acc;
            }, [])
            .map((item, idx) => {
              if (item === "...") {
                return (
                  <span key={`dots-${idx}`} className="px-2 py-1 text-slate-400">
                    ...
                  </span>
                );
              }
              const pageNum = item as number;
              const isActive = pageNum === currentPage;
              return (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => setCurrentPage(pageNum)}
                  className={`min-w-[32px] h-8 px-2.5 rounded-lg font-semibold transition-all cursor-pointer ${
                    isActive
                      ? "bg-[#00702a] text-white font-bold shadow-xs cursor-default"
                      : "border border-slate-200 bg-white hover:bg-slate-100 text-slate-700"
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}

          <button
            type="button"
            disabled={currentPage === totalPages || totalPages === 0}
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors flex items-center justify-center"
            title="Trang tiếp"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
      </div>
    </div>
  );
}
