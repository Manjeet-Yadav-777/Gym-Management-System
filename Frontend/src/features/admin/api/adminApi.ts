import type { AuthResponse, TenantFeatures } from "@/features/auth/types";
import { apiClient } from "@/lib/apiClient";
import type {
  CreatePlatformExpenseInput,
  CreateSaasPlanInput,
  CreateTenantAdminInput,
  RecordSaasPaymentInput,
  SaasPlan,
} from "../types";

export async function createSaasPlanApi(
  payload: CreateSaasPlanInput
): Promise<SaasPlan> {
  const { data } = await apiClient.post<{ data: SaasPlan }>(
    "/admin/plans",
    payload
  );
  return data.data;
}

export async function deleteSaasPlanApi(id: string) {
  await apiClient.delete(`/admin/plans/${id}`);
}

export async function recordSaasPaymentApi(payload: RecordSaasPaymentInput) {
  const { data } = await apiClient.post("/admin/payments", payload);
  return data.data;
}

export async function createTenantAdminApi(payload: CreateTenantAdminInput) {
  const { data } = await apiClient.post("/admin/tenants", payload);
  return data.data;
}

export async function impersonateTenantApi(id: string): Promise<AuthResponse> {
  const { data } = await apiClient.post<{ data: AuthResponse }>(
    `/admin/tenants/${id}/impersonate`
  );
  return data.data;
}

export async function updateTenantAdminApi(
  id: string,
  payload: {
    saasPlanId?: string | null;
    isActive?: boolean;
    features?: Partial<TenantFeatures>;
  }
) {
  const { data } = await apiClient.patch(`/admin/tenants/${id}`, payload);
  return data.data;
}

export async function deleteTenantAdminApi(id: string) {
  await apiClient.delete(`/admin/tenants/${id}`);
}

export async function createPlatformExpenseApi(
  payload: CreatePlatformExpenseInput
) {
  const { data } = await apiClient.post("/admin/expenses", payload);
  return data.data;
}

export async function deletePlatformExpenseApi(id: string) {
  await apiClient.delete(`/admin/expenses/${id}`);
}
