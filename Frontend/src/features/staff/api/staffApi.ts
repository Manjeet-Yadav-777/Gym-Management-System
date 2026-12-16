import { apiClient } from "@/lib/apiClient";
import type { CreateStaffInput, StaffUser } from "../types";

export async function createStaffApi(
  payload: CreateStaffInput
): Promise<StaffUser> {
  const { data } = await apiClient.post<{ data: StaffUser }>("/users", payload);
  return data.data;
}

export async function updateStaffApi(
  id: string,
  payload: { isActive?: boolean; role?: "MANAGER" | "TRAINER" }
): Promise<StaffUser> {
  const { data } = await apiClient.patch<{ data: StaffUser }>(
    `/users/${id}`,
    payload
  );
  return data.data;
}
