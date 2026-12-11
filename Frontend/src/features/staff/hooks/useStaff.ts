import useSWR, { useSWRConfig } from "swr"
import useSWRMutation from "swr/mutation"
import { createStaffApi, updateStaffApi } from "../api/staffApi"
import type { CreateStaffInput, StaffUser } from "../types"

export const STAFF_KEY = "/users"

export function useStaff(enabled = true) {
  return useSWR<StaffUser[]>(enabled ? STAFF_KEY : null)
}

export function useCreateStaff() {
  const { mutate } = useSWRConfig()
  return useSWRMutation(
    STAFF_KEY,
    async (_key, { arg }: { arg: CreateStaffInput }) => createStaffApi(arg),
    {
      onSuccess: () => mutate(STAFF_KEY),
    }
  )
}

export function useUpdateStaff() {
  const { mutate } = useSWRConfig()
  return useSWRMutation(
    `${STAFF_KEY}/update`,
    async (
      _key,
      {
        arg,
      }: { arg: { id: string; payload: { isActive?: boolean; role?: "MANAGER" | "TRAINER" } } }
    ) => updateStaffApi(arg.id, arg.payload),
    {
      onSuccess: () => mutate(STAFF_KEY),
    }
  )
}
