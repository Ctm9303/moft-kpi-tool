export type RoleType = "ADMIN" | "KAS" | "AUDITOR" | "CLIENT";

export interface User {
  id: number;
  username: string;
  full_name: string;
  email?: string;
  phone?: string;
  role_id: RoleType;
  role_name?: string;
  status: "ACTIVE" | "LOCKED";
  created_at?: string;
}

export interface Admin {
  id: number;
  username: string;
  email: string;
  full_name: string;
  phone?: string;
  admin_level: "SUPER_ADMIN" | "OPS_MANAGER";
  is_active: boolean;
  created_at?: string;
}

export interface Outlet {
  id: string;
  name: string;
  account: string;
  tier: "PLATINUM" | "GOLD" | "SILVER" | "BRONZE";
  segment: "HYPER" | "SUPER" | "CVS" | "PROVISION";
  address: string;
  ward?: string;
  district: string;
  province: string;
  area_id: string;
  latitude: number;
  longitude: number;
  is_active: boolean;
  perfect_store?: boolean;
}

export interface Product {
  id: number;
  brand: "HEINEKEN" | "TIGER" | "BIA_VIET" | "LARUE";
  name: string;
  sku_code: string;
  is_must_have: boolean;
}

export interface AuditPhoto {
  id: number;
  audit_id: string;
  photo_type: "SELFIE" | "FACADE" | "GROOMING" | "OVERVIEW" | "SHELF_BEFORE" | "SHELF_AFTER" | "COOLER";
  file_url: string;
  captured_at: string;
}

export interface AuditResult {
  id: number;
  audit_id: string;
  kpi_type: "ATTENDANCE" | "NND" | "PLANOGRAM" | "FAIR_SHARE";
  target_value: number;
  actual_value: number;
  is_passed: boolean;
  explanation: string;
}

export interface AuditItem {
  id: string;
  plan_id?: number;
  outlet_id: string;
  mer_id: string;
  audit_date: string;
  checkin_time: string;
  checkout_time?: string;
  checkin_lat: number;
  checkin_lng: number;
  distance_meters: number;
  face_match_score?: number;
  survey_status: "SUCCESS" | "CUSTOMER_REFUSED" | "UNDER_REPAIR" | "TEMPORARILY_CLOSED" | "FAILED";
  audio_record_url?: string;
  status: "DRAFT" | "SUBMITTED" | "APPROVED" | "REJECTED" | "NEEDS_PHOTO";
  rejection_reason?: string;
  kas_review_status?: "APPROVE" | "PENDING" | "REJECT";
  kas_note?: string;
  kas_evidence_url?: string;
  outlet?: Outlet;
  merchandiser?: {
    id: string;
    full_name: string;
    phone: string;
    area_id: string;
  };
  results?: AuditResult[];
  photos?: AuditPhoto[];
}

export interface ToVisitPlan {
  id: number;
  mer_id: string;
  outlet_id: string;
  visit_date: string;
  visit_type: "TOVISIT_1" | "TOVISIT_2";
  priority: string;
  is_completed: boolean;
  outlet?: Outlet;
}

export interface PeriodLock {
  id: number;
  period_month: string;
  is_locked: boolean;
  locked_by: string;
  locked_at: string;
  total_audits: number;
  total_passed: number;
  total_bonus_fund: number;
}
