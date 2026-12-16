import useSWR, { useSWRConfig } from "swr";
import useSWRMutation from "swr/mutation";
import { createPlanApi, deletePlanApi } from "../api/plansApi";
import type { CreatePlanInput, Plan } from "../types";

export const PLANS_KEY = "/plans";

export function usePlans() {
  return useSWR<Plan[]>(PLANS_KEY);
}

export function useCreatePlan() {
  const { mutate } = useSWRConfig();
  return useSWRMutation(
    PLANS_KEY,
    async (_key, { arg }: { arg: CreatePlanInput }) => createPlanApi(arg),
    {
      onSuccess: () => {
        mutate(PLANS_KEY);
      },
    }
  );
}

export function useDeletePlan() {
  const { mutate } = useSWRConfig();
  return useSWRMutation(
    `${PLANS_KEY}/delete`,
    async (_key, { arg }: { arg: string }) => deletePlanApi(arg),
    {
      onSuccess: () => {
        mutate(PLANS_KEY);
      },
    }
  );
}
