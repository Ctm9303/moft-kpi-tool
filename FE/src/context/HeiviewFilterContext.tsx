"use client";

import React, { createContext, useContext, useState, ReactNode } from "react";

export interface HeiviewFilterState {
  province: string;
  zone: string;
  account: string;
  channel: string;
  result: string; // "ALL", "PASS", "FAIL"
  dateFrom: string;
  dateTo: string;
  contactKpi: string;
  kasKpi: string;
  sales: string;
}

export const INITIAL_FILTERS: HeiviewFilterState = {
  province: "",
  zone: "",
  account: "",
  channel: "",
  result: "",
  dateFrom: "2026-11-01",
  dateTo: "2026-11-30",
  contactKpi: "",
  kasKpi: "",
  sales: "",
};

interface HeiviewFilterContextType {
  isFilterOpen: boolean;
  setIsFilterOpen: (open: boolean) => void;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  filterDraft: HeiviewFilterState;
  setFilterDraft: React.Dispatch<React.SetStateAction<HeiviewFilterState>>;
  appliedFilters: HeiviewFilterState;
  applyFilters: () => void;
  resetFilters: () => void;
  hasActiveFilters: boolean;
}

const HeiviewFilterContext = createContext<HeiviewFilterContextType | undefined>(undefined);

export function HeiviewFilterProvider({ children }: { children: ReactNode }) {
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterDraft, setFilterDraft] = useState<HeiviewFilterState>(INITIAL_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<HeiviewFilterState>(INITIAL_FILTERS);

  const applyFilters = () => {
    setAppliedFilters({ ...filterDraft });
    setIsFilterOpen(false);
  };

  const resetFilters = () => {
    setFilterDraft(INITIAL_FILTERS);
    setAppliedFilters(INITIAL_FILTERS);
    setSearchTerm("");
  };

  const hasActiveFilters = Boolean(
    searchTerm ||
    appliedFilters.province ||
    appliedFilters.zone ||
    appliedFilters.account ||
    appliedFilters.channel ||
    appliedFilters.result ||
    appliedFilters.sales ||
    appliedFilters.contactKpi ||
    appliedFilters.kasKpi
  );

  return (
    <HeiviewFilterContext.Provider
      value={{
        isFilterOpen,
        setIsFilterOpen,
        searchTerm,
        setSearchTerm,
        filterDraft,
        setFilterDraft,
        appliedFilters,
        applyFilters,
        resetFilters,
        hasActiveFilters,
      }}
    >
      {children}
    </HeiviewFilterContext.Provider>
  );
}

export function useHeiviewFilter() {
  const ctx = useContext(HeiviewFilterContext);
  if (!ctx) {
    throw new Error("useHeiviewFilter must be used within HeiviewFilterProvider");
  }
  return ctx;
}
