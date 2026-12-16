import { apiClient } from "@/lib/apiClient";
import type { RecordPaymentInput, RenewMemberInput } from "../types";

export async function renewMemberApi(payload: RenewMemberInput) {
  const { data } = await apiClient.post("/payments/renew", payload);
  return data.data;
}

export async function recordPaymentApi(payload: RecordPaymentInput) {
  const { data } = await apiClient.post("/payments", payload);
  return data.data;
}
