import useSWR, { useSWRConfig } from "swr";
import useSWRMutation from "swr/mutation";
import { MEMBERS_KEY } from "@/features/members/hooks/useMembers";
import type { PaginatedResponse } from "@/lib/apiClient";
import { recordPaymentApi, renewMemberApi } from "../api/paymentsApi";
import type {
  DashboardStats,
  PaymentRecord,
  ProfitLossReport,
  RecordPaymentInput,
  RenewMemberInput,
} from "../types";

export const PAYMENTS_KEY = "/payments";
export const PAYMENTS_STATS_KEY = "/payments/stats";
export const PAYMENTS_REPORT_KEY = "/payments/report";

export function useDashboardStats() {
  return useSWR<DashboardStats>(PAYMENTS_STATS_KEY);
}

export function useProfitLossReport() {
  return useSWR<ProfitLossReport>(PAYMENTS_REPORT_KEY);
}

export function usePayments(page = 1, limit = 10) {
  return useSWR<PaginatedResponse<PaymentRecord>>(
    `${PAYMENTS_KEY}?page=${page}&limit=${limit}`
  );
}

export function useRenewMember() {
  const { mutate } = useSWRConfig();
  return useSWRMutation(
    "/payments/renew",
    async (_key, { arg }: { arg: RenewMemberInput }) => renewMemberApi(arg),
    {
      onSuccess: () => {
        mutate(
          (key) => typeof key === "string" && key.startsWith(PAYMENTS_KEY)
        );
        mutate((key) => typeof key === "string" && key.startsWith(MEMBERS_KEY));
      },
    }
  );
}

export function useRecordPayment() {
  const { mutate } = useSWRConfig();
  return useSWRMutation(
    PAYMENTS_KEY,
    async (_key, { arg }: { arg: RecordPaymentInput }) => recordPaymentApi(arg),
    {
      onSuccess: () => {
        mutate(
          (key) => typeof key === "string" && key.startsWith(PAYMENTS_KEY)
        );
        mutate((key) => typeof key === "string" && key.startsWith(MEMBERS_KEY));
      },
    }
  );
}
