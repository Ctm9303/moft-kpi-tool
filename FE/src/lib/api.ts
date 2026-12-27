const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "/api/v1";

/**
 * Core Fetch Wrapper with Authentication & Error Handling
 */
export async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<{ success: boolean; message?: string; data?: T; meta?: any; error?: string }> {
  const token = typeof window !== "undefined" ? localStorage.getItem("smollan_token") : null;

  const headers: Record<string, string> = {
    Accept: "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  try {
    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    const json = await res.json();
    return json;
  } catch (error: any) {
    console.error(`[API ERROR] ${endpoint}:`, error);
    return {
      success: false,
      error: error.message || "Không thể kết nối đến máy chủ Backend Laravel (127.0.0.1:8000).",
    };
  }
}

// =========================================================================
// 1. AUTH APIS (Multi-Guard Sanctum)
// =========================================================================
export const authApi = {
  // Đăng nhập Hợp nhất tự động phân luồng vai trò (Admin -> Portal, Client -> HeiView, KAS/Auditor -> Portal)
  login: (body: { username: string; password: string }) =>
    apiFetch<any>("/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  adminLogin: (body: { username: string; password: string }) =>
    apiFetch<any>("/auth/admin/login", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  userLogin: (body: { username: string; password: string }) =>
    apiFetch<any>("/auth/user/login", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  adminMe: () => apiFetch<any>("/auth/admin/me"),
  userMe: () => apiFetch<any>("/auth/user/me"),

  changePassword: (body: {
    current_password: string;
    new_password: string;
    new_password_confirmation: string;
  }) =>
    apiFetch<any>("/auth/change-password", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  logout: () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("smollan_token");
      localStorage.removeItem("smollan_user");
      localStorage.removeItem("smollan_role");
    }
  },
};

// =========================================================================
// 2. ADMIN PORTAL APIS (Ops Manager) - FULL CRUD
// =========================================================================
export const adminApi = {
  // Dashboard Live Stats
  getDashboardStats: () => apiFetch<any>("/admin/dashboard-stats"),

  // Tasks / Audits (HVN EOE) - FULL CRUD
  getAudits: (params?: { search?: string; status?: string; province?: string; account?: string; area_id?: string; month?: string; page?: number }) => {
    const query = new URLSearchParams();
    if (params?.search) query.append("search", params.search);
    if (params?.status && params.status !== "ALL") query.append("status", params.status);
    if (params?.province && params.province !== "ALL") query.append("province", params.province);
    if (params?.account && params.account !== "ALL") query.append("account", params.account);
    if (params?.area_id && params.area_id !== "ALL") query.append("area_id", params.area_id);
    if (params?.month && params.month !== "ALL") query.append("month", params.month);
    if (params?.page) query.append("page", String(params.page));
    return apiFetch<any>(`/admin/audits?${query.toString()}`);
  },

  getAudit: (id: string) => apiFetch<any>(`/admin/audits/${id}`),

  updateAuditStatus: (id: string, body: { status: string; kas_note?: string; rejection_reason?: string; mer_id?: string }) =>
    apiFetch<any>(`/admin/audits/${id}/status`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),

  deleteAudit: (id: string) =>
    apiFetch<any>(`/admin/audits/${id}`, {
      method: "DELETE",
    }),

  // Outlets - FULL CRUD & Excel Import
  getOutlets: (params?: { search?: string; tier?: string; account?: string; segment?: string; province?: string; area_id?: string; month?: string; per_page?: number; page?: number }) => {
    const query = new URLSearchParams();
    if (params?.search) query.append("search", params.search);
    if (params?.tier && params.tier !== "ALL") query.append("tier", params.tier);
    if (params?.account && params.account !== "ALL") query.append("account", params.account);
    if (params?.segment && params.segment !== "ALL") query.append("segment", params.segment);
    if (params?.province && params.province !== "ALL") query.append("province", params.province);
    if (params?.area_id && params.area_id !== "ALL") query.append("area_id", params.area_id);
    if (params?.month && params.month !== "ALL") query.append("month", params.month);
    if (params?.per_page) query.append("per_page", String(params.per_page));
    if (params?.page) query.append("page", String(params.page));
    return apiFetch<any>(`/admin/outlets?${query.toString()}`);
  },

  getOutlet: (id: string) => apiFetch<any>(`/admin/outlets/${id}`),

  createOutlet: (body: any) =>
    apiFetch<any>("/admin/outlets", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  updateOutlet: (id: string, body: any) =>
    apiFetch<any>(`/admin/outlets/${id}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),

  deleteOutlet: (id: string) =>
    apiFetch<any>(`/admin/outlets/${id}`, {
      method: "DELETE",
    }),

  importOutletsExcel: (formData: FormData) =>
    apiFetch<any>("/admin/outlets/import-excel", {
      method: "POST",
      body: formData,
    }),

  // ToVisit Plans - FULL CRUD & Greedy Algorithm
  getToVisitPlans: (params?: { tovisit_type?: string; month_year?: number }) => {
    const query = new URLSearchParams();
    if (params?.tovisit_type && params.tovisit_type !== "ALL") query.append("tovisit_type", params.tovisit_type);
    if (params?.month_year) query.append("month_year", String(params.month_year));
    return apiFetch<any>(`/admin/tovisit/plans?${query.toString()}`);
  },

  runGreedyToVisit: (data?: number | FormData) => {
    if (data instanceof FormData) {
      return apiFetch<any>("/admin/tovisit/generate", {
        method: "POST",
        body: data,
      });
    }
    return apiFetch<any>("/admin/tovisit/generate", {
      method: "POST",
      body: JSON.stringify({ month_year: typeof data === "number" ? data : 202611 }),
    });
  },

  createToVisitPlan: (body: any) =>
    apiFetch<any>("/admin/tovisit/plans", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  deleteToVisitPlan: (id: number) =>
    apiFetch<any>(`/admin/tovisit/plans/${id}`, {
      method: "DELETE",
    }),

  // Period Locks - FULL CRUD
  getPeriodLocks: () => apiFetch<any>("/admin/period-locks"),

  lockPeriod: (monthYear: number) =>
    apiFetch<any>("/admin/period-locks", {
      method: "POST",
      body: JSON.stringify({ month_year: monthYear }),
    }),

  unlockPeriod: (monthYear: number) =>
    apiFetch<any>("/admin/period-locks/unlock", {
      method: "POST",
      body: JSON.stringify({ month_year: monthYear }),
    }),

  deletePeriodLock: (id: number) =>
    apiFetch<any>(`/admin/period-locks/${id}`, {
      method: "DELETE",
    }),

  // Targets API
  getTargets: (params?: { search?: string; month_year?: number; page?: number }) => {
    const query = new URLSearchParams();
    if (params?.search) query.append("search", params.search);
    if (params?.month_year) query.append("month_year", String(params.month_year));
    if (params?.page) query.append("page", String(params.page));
    return apiFetch<any>(`/admin/targets?${query.toString()}`);
  },
  getNndTargets: (params?: { province?: string; account?: string; tier?: string; page?: number }) => {
    const query = new URLSearchParams();
    if (params?.province && params.province !== "ALL") query.append("province", params.province);
    if (params?.account && params.account !== "ALL") query.append("account", params.account);
    if (params?.tier && params.tier !== "ALL") query.append("tier", params.tier);
    if (params?.page) query.append("page", String(params.page));
    return apiFetch<any>(`/admin/targets/nnd?${query.toString()}`);
  },
  importAllKpi: (data: FormData | { csv_text: string }) => {
    const isFormData = data instanceof FormData;
    return apiFetch<any>("/admin/targets/import-all-kpi", {
      method: "POST",
      body: isFormData ? data : JSON.stringify(data),
    });
  },
  importNnd: (data: FormData | { csv_text: string }) => {
    const isFormData = data instanceof FormData;
    return apiFetch<any>("/admin/targets/import-nnd", {
      method: "POST",
      body: isFormData ? data : JSON.stringify(data),
    });
  },
  autoAllocateKpi: (data?: FormData | { month_year?: number }) => {
    if (data instanceof FormData) {
      return apiFetch<any>("/admin/targets/auto-allocate", {
        method: "POST",
        body: data,
      });
    }
    return apiFetch<any>("/admin/targets/auto-allocate", {
      method: "POST",
      body: JSON.stringify(data || { month_year: 202611 }),
    });
  },

  // Products API
  getProducts: (params?: { search?: string; group_name?: string; month?: string; page?: number }) => {
    const query = new URLSearchParams();
    if (params?.search) query.append("search", params.search);
    if (params?.group_name && params.group_name !== "ALL") query.append("group_name", params.group_name);
    if (params?.month && params.month !== "ALL") query.append("month", params.month);
    if (params?.page) query.append("page", String(params.page));
    return apiFetch<any>(`/admin/products?${query.toString()}`);
  },
  createProduct: (body: any) =>
    apiFetch<any>("/admin/products", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updateProduct: (id: string, body: any) =>
    apiFetch<any>(`/admin/products/${id}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),
  deleteProduct: (id: string) =>
    apiFetch<any>(`/admin/products/${id}`, {
      method: "DELETE",
    }),
  importMasterProducts: (formData: FormData) =>
    apiFetch<any>("/admin/products/import-master", {
      method: "POST",
      body: formData,
    }),
  importProductAllocation: (formData: FormData) =>
    apiFetch<any>("/admin/products/import-allocation", {
      method: "POST",
      body: formData,
    }),
  autoAllocateProducts: (body?: { start_date?: string; end_date?: string; status?: number }) =>
    apiFetch<any>("/admin/products/auto-allocate", {
      method: "POST",
      body: JSON.stringify(body || { start_date: "2026-11-01", end_date: "2026-12-05", status: 1 }),
    }),

  // Quản lý Danh sách Nhân viên (Staffs / Accounts) - FULL CRUD, Import & Export
  getStaffs: (params?: { search?: string; role_code?: string; is_working?: string; month?: string; page?: number; per_page?: number }) => {
    const query = new URLSearchParams();
    if (params?.search) query.append("search", params.search);
    if (params?.role_code && params.role_code !== "ALL") query.append("role_code", params.role_code);
    if (params?.is_working !== undefined && params.is_working !== "ALL") query.append("is_working", params.is_working);
    if (params?.month && params.month !== "ALL") query.append("month", params.month);
    if (params?.page) query.append("page", String(params.page));
    if (params?.per_page) query.append("per_page", String(params.per_page));
    return apiFetch<any>(`/admin/staffs?${query.toString()}`);
  },

  bulkDeleteStaffs: (body: Record<string, any>) =>
    apiFetch<any>("/admin/staffs/bulk-delete", { method: "POST", body: JSON.stringify(body) }),
  bulkDeleteOutlets: (body: Record<string, any>) =>
    apiFetch<any>("/admin/outlets/bulk-delete", { method: "POST", body: JSON.stringify(body) }),
  bulkDeleteProducts: (body: Record<string, any>) =>
    apiFetch<any>("/admin/products/bulk-delete", { method: "POST", body: JSON.stringify(body) }),
  bulkDeleteToVisit: (body: Record<string, any>) =>
    apiFetch<any>("/admin/tovisit/bulk-delete", { method: "POST", body: JSON.stringify(body) }),

  createStaff: (body: any) =>
    apiFetch<any>("/admin/staffs", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  updateStaff: (id: number | string, body: any) =>
    apiFetch<any>(`/admin/staffs/${id}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),

  deleteStaff: (id: number | string) =>
    apiFetch<any>(`/admin/staffs/${id}`, {
      method: "DELETE",
    }),

  importStaffsExcel: (formData: FormData) =>
    apiFetch<any>("/admin/staffs/import-excel", {
      method: "POST",
      body: formData,
    }),
};

export const staffsApi = {
  getStaffs: adminApi.getStaffs,
  createStaff: adminApi.createStaff,
  updateStaff: adminApi.updateStaff,
  deleteStaff: adminApi.deleteStaff,
  importStaffsExcel: adminApi.importStaffsExcel,
};

// =========================================================================
// 3. HEIVIEW PORTAL APIS (KAS & Heineken Client)
// =========================================================================
export const heiviewApi = {
  getDashboard: () => apiFetch<any>("/heiview/dashboard"),

  getStores: (search?: string) => {
    const query = new URLSearchParams();
    if (search) query.append("search", search);
    return apiFetch<any>(`/heiview/stores?${query.toString()}`);
  },

  getReportDetail: (auditId: string) => apiFetch<any>(`/heiview/reports/${auditId}`),

  getPlanogramDetail: (auditId: string) => apiFetch<any>(`/heiview/planogram/${auditId}`),

  submitKasReview: (auditId: string, formData: FormData | { review_status: string; kas_note: string }) => {
    const isFormData = formData instanceof FormData;
    return apiFetch<any>(`/heiview/review/${auditId}`, {
      method: "POST",
      body: isFormData ? formData : JSON.stringify(formData),
    });
  },

  createDispute: (body: { audit_id: string; reason: string }) =>
    apiFetch<any>("/disputes", {
      method: "POST",
      body: JSON.stringify(body),
    }),
};

export const staffOrgApi = {
  publishToVisitToKas: (monthYear?: number) =>
    apiFetch<any>("/admin/tovisit/publish-to-kas", {
      method: "POST",
      body: JSON.stringify(monthYear ? { month_year: monthYear } : {}),
    }),
  getPortalMyStores: (staffCode?: string) =>
    apiFetch<any>(`/admin/portal/my-stores${staffCode ? `?staff_code=${encodeURIComponent(staffCode)}` : ""}`),
  getPortalBackupStores: (excludeOutletId?: string) =>
    apiFetch<any>(`/admin/portal/backup-stores${excludeOutletId ? `?exclude_outlet_id=${encodeURIComponent(excludeOutletId)}` : ""}`),
  activateBackupStore: (body: { failed_outlet_id: string; replacement_outlet_id: string; reason: string }) =>
    apiFetch<any>("/admin/portal/activate-backup", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  getStaffStores: (params: { page?: number; per_page?: number; search?: string } = {}) => {
    const q = new URLSearchParams();
    if (params.page) q.set("page", String(params.page));
    if (params.per_page) q.set("per_page", String(params.per_page));
    if (params.search) q.set("search", params.search);
    return apiFetch<any>(`/admin/staff-stores?${q.toString()}`);
  },
  assignStaffStore: (body: { outlet_id: number; staff_code: string; staff_name?: string; role_code?: string; role_name?: string }) =>
    apiFetch<any>("/admin/staff-stores", { method: "POST", body: JSON.stringify(body) }),
  removeStaffStore: (id: number) =>
    apiFetch<any>(`/admin/staff-stores/${id}`, { method: "DELETE" }),
  getPositions: () => apiFetch<any>("/admin/positions"),
  createPosition: (body: any) =>
    apiFetch<any>("/admin/positions", { method: "POST", body: JSON.stringify(body) }),
  updatePosition: (id: number, body: any) =>
    apiFetch<any>(`/admin/positions/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  deletePosition: (id: number) =>
    apiFetch<any>(`/admin/positions/${id}`, { method: "DELETE" }),
  getOrganization: () => apiFetch<any>("/admin/organization"),
};

// =========================================================================
// 4. PHẢN HỒI 2 CHIỀU (KAS <-> KHÁCH HÀNG HEIVIEW <-> ADMIN)
// =========================================================================
export const feedbackApi = {
  list: (params: { outlet_id?: string; audit_id?: string; sender_role?: string }) => {
    const q = new URLSearchParams();
    if (params.outlet_id) q.set("outlet_id", params.outlet_id);
    if (params.audit_id) q.set("audit_id", params.audit_id);
    if (params.sender_role && params.sender_role !== "ALL") q.set("sender_role", params.sender_role);
    return apiFetch<any>(`/feedbacks?${q.toString()}`);
  },
  create: (body: {
    outlet_id: string;
    audit_id?: string;
    sender_role: "KAS" | "CLIENT" | "ADMIN";
    sender_name?: string;
    sender_username?: string;
    content: string;
  }) =>
    apiFetch<any>("/feedbacks", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  remove: (id: number) =>
    apiFetch<any>(`/feedbacks/${id}`, { method: "DELETE" }),
};

// =========================================================================
// 5. CHẤM CÔNG GPS & NHẬN DIỆN KHUÔN MẶT (KAS PORTAL)
// =========================================================================
export const attendanceApi = {
  list: (params?: { staff_username?: string; month?: string; status?: string; search?: string }) => {
    const q = new URLSearchParams();
    if (params?.staff_username) q.set("staff_username", params.staff_username);
    if (params?.month && params.month !== "ALL") q.set("month", params.month);
    if (params?.status && params.status !== "ALL") q.set("status", params.status);
    if (params?.search) q.set("search", params.search);
    const qs = q.toString();
    return apiFetch<any>(`/attendances${qs ? `?${qs}` : ""}`);
  },
  checkIn: (body: {
    staff_username?: string;
    staff_name?: string;
    checkin_lat: number;
    checkin_lng: number;
    checkin_accuracy?: number;
    gps_verified?: boolean;
    gps_note?: string;
    face_image: string;
  }) =>
    apiFetch<any>("/attendances/check-in", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  checkOut: (id: number | string, body?: { checkout_lat?: number; checkout_lng?: number }) =>
    apiFetch<any>(`/attendances/${id}/check-out`, {
      method: "POST",
      body: JSON.stringify(body || {}),
    }),
  remove: (id: number | string) =>
    apiFetch<any>(`/attendances/${id}`, { method: "DELETE" }),
};

// =========================================================================
// 6. ĐỒNG BỘ KHẢO SÁT ĐA THIẾT BỊ (KAS -> ADMIN QC -> HEIVIEW) QUA MYSQL
// =========================================================================
export const portalAuditApi = {
  list: (params?: { status?: string; month?: string; search?: string }) => {
    const q = new URLSearchParams();
    if (params?.status && params.status !== "ALL") q.set("status", params.status);
    if (params?.month && params.month !== "ALL") q.set("month", params.month);
    if (params?.search) q.set("search", params.search);
    const qs = q.toString();
    return apiFetch<any>(`/portal-audits${qs ? `?${qs}` : ""}`);
  },
  get: (outletId: string) => apiFetch<any>(`/portal-audits/${outletId}`),
  upsert: (body: any) =>
    apiFetch<any>("/portal-audits", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  decide: (
    outletId: string,
    body: { status: "APPROVED" | "REJECTED" | "PENDING_QC" | "DISPUTED"; reject_reason?: string; note_text?: string }
  ) =>
    apiFetch<any>(`/portal-audits/${outletId}/decision`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),
  remove: (outletId: string) =>
    apiFetch<any>(`/portal-audits/${outletId}`, { method: "DELETE" }),
};

// =========================================================================
// 7. NHẬT KÝ HOẠT ĐỘNG HỆ THỐNG (AUDIT LOGS)
// =========================================================================
export const activityLogApi = {
  list: (params?: { module?: string; action?: string; search?: string; month?: string; page?: number; per_page?: number }) => {
    const q = new URLSearchParams();
    if (params?.module && params.module !== "ALL") q.set("module", params.module);
    if (params?.action && params.action !== "ALL") q.set("action", params.action);
    if (params?.search) q.set("search", params.search);
    if (params?.month && params.month !== "ALL") q.set("month", params.month);
    if (params?.page) q.set("page", String(params.page));
    if (params?.per_page) q.set("per_page", String(params.per_page));
    const qs = q.toString();
    return apiFetch<any>(`/admin/activity-logs${qs ? `?${qs}` : ""}`);
  },
};

// =========================================================================
// 7. BẢN ĐỒ OPENSTREETMAP (NOMINATIM GEOCODING + OSRM MULTI-WAYPOINT ROUTE)
// =========================================================================
export const geoApi = {
  search: (q: string) => apiFetch<any>(`/geo/search?q=${encodeURIComponent(q)}`),
  reverse: (lat: number, lng: number) =>
    apiFetch<any>(`/geo/reverse?lat=${encodeURIComponent(String(lat))}&lng=${encodeURIComponent(String(lng))}`),
  geocodeOutlets: (outletIds?: string[], limit = 10) =>
    apiFetch<any>("/geo/geocode-outlets", {
      method: "POST",
      body: JSON.stringify({ outlet_ids: outletIds, limit }),
    }),
  calculateRoute: (
    waypoints: Array<{ id?: string; name?: string; lat: number; lng: number }>,
    optimize = false
  ) =>
    apiFetch<any>("/geo/route", {
      method: "POST",
      body: JSON.stringify({ waypoints, optimize }),
    }),
};

/**
 * Helper tải file xuất Excel/CSV kèm Authorization token và đọc số dòng (X-Row-Count)
 */
export async function downloadFilteredExport(
  endpoint: string,
  params: Record<string, string | undefined>,
  fallbackFilename: string
): Promise<{ ok: boolean; rowCount: number; filename: string; error?: string }> {
  const token = typeof window !== "undefined" ? localStorage.getItem("smollan_token") : null;
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v && v !== "ALL") q.set(k, v);
  });
  const url = `${API_BASE_URL}${endpoint}${q.toString() ? `?${q.toString()}` : ""}`;
  try {
    const res = await fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      return { ok: false, rowCount: 0, filename: fallbackFilename, error: `HTTP ${res.status}` };
    }
    const rowCount = parseInt(res.headers.get("X-Row-Count") || "-1", 10);
    const cd = res.headers.get("Content-Disposition") || "";
    const match = cd.match(/filename="?([^"]+)"?/i);
    const filename = match ? match[1] : fallbackFilename;
    const blob = await res.blob();
    const blobUrl = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(blobUrl);
    return { ok: true, rowCount: isNaN(rowCount) ? -1 : rowCount, filename };
  } catch (err: any) {
    return { ok: false, rowCount: 0, filename: fallbackFilename, error: err?.message || "Lỗi kết nối xuất file" };
  }
}
