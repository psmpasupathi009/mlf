"use client";

import { useCallback } from "react";
import { AsyncSearchSelect } from "@/shared/components/forms/async-search-select";
import { fetchPagedList } from "@/shared/lib/fetch-paged-list";

export type StaffOption = {
  unitId: string;
  name: string | null;
  designation: string | null;
};

export function staffLabel(s: { unitId: string; name: string | null; designation?: string | null }) {
  const base = s.name ? `${s.name} (${s.unitId})` : s.unitId;
  return s.designation ? `${base} · ${s.designation}` : base;
}

/** Any active office employee — assignee picker / report filter. */
export function StaffPicker({
  value,
  selectedLabel,
  onChange,
  placeholder = "Select employee",
  disabled,
  clearable = false,
  clearLabel = "Clear",
  className = "h-11",
}: {
  value: string | null;
  selectedLabel?: string | null;
  onChange: (staff: StaffOption | null) => void;
  placeholder?: string;
  disabled?: boolean;
  clearable?: boolean;
  clearLabel?: string;
  className?: string;
}) {
  const fetchPage = useCallback(
    ({ query, page, pageSize }: { query: string; page: number; pageSize: number }) =>
      fetchPagedList<StaffOption>("/api/tasks/assignees", { query, page, pageSize }),
    []
  );
  return (
    <AsyncSearchSelect<StaffOption>
      value={value}
      selectedLabel={selectedLabel}
      onChange={onChange}
      fetchPage={fetchPage}
      getOptionValue={(s) => s.unitId}
      getOptionLabel={staffLabel}
      placeholder={placeholder}
      searchPlaceholder="Search by name, ID or mobile…"
      className={className}
      disabled={disabled}
      clearable={clearable}
      clearLabel={clearLabel}
      pageSize={10}
    />
  );
}
