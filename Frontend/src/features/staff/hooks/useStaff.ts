import useSWR, { useSWRConfig } from "swr";
import useSWRMutation from "swr/mutation";
import type { PaginatedResponse } from "@/lib/apiClient";
import { createStaffApi, updateStaffApi } from "../api/staffApi";
import type { CreateStaffInput, StaffUser } from "../types";

export const STAFF_KEY = "/users";

type StaffFilters = {
  page?: number;
  limit?: number;
  search?: string;
  activeOnly?: boolean;
  enabled?: boolean;
};

function buildStaffKey(filters?: StaffFilters) {
  const params = new URLSearchParams();
  if (filters?.page) params.set("page", String(filters.page));
  if (filters?.limit) params.set("limit", String(filters.limit));
  if (filters?.search) params.set("search", filters.search);
  if (filters?.activeOnly) params.set("activeOnly", "true");
  const qs = params.toString();
  return qs ? `${STAFF_KEY}?${qs}` : STAFF_KEY;
}

export function useStaff(filters?: StaffFilters) {
  const enabled = filters?.enabled ?? true;
  return useSWR<PaginatedResponse<StaffUser>>(
    enabled ? buildStaffKey(filters) : null
  );
}

export function useCreateStaff() {
  const { mutate } = useSWRConfig();
  return useSWRMutation(
    STAFF_KEY,
    async (_key, { arg }: { arg: CreateStaffInput }) => createStaffApi(arg),
    {
      onSuccess: () =>
        mutate((key) => typeof key === "string" && key.startsWith(STAFF_KEY)),
    }
  );
}

export function useUpdateStaff() {
  const { mutate } = useSWRConfig();
  return useSWRMutation(
    `${STAFF_KEY}/update`,
    async (
      _key,
      {
        arg,
      }: {
        arg: {
          id: string;
          payload: { isActive?: boolean; role?: "MANAGER" | "TRAINER" };
        };
      }
    ) => updateStaffApi(arg.id, arg.payload),
    {
      onSuccess: () =>
        mutate((key) => typeof key === "string" && key.startsWith(STAFF_KEY)),
    }
  );
}
