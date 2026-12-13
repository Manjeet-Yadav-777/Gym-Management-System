import { useNavigate } from "react-router-dom"
import useSWR, { useSWRConfig } from "swr"
import useSWRMutation from "swr/mutation"
import { AUTH_ME_KEY } from "@/features/auth/hooks/useAuth"
import type { TenantFeatures } from "@/features/auth/types"
import { TOKEN_STORAGE_KEY } from "@/lib/apiClient"
import type { PaginatedResponse } from "@/lib/apiClient"
import {
  createPlatformExpenseApi,
  createSaasPlanApi,
  createTenantAdminApi,
  deletePlatformExpenseApi,
  deleteSaasPlanApi,
  deleteTenantAdminApi,
  impersonateTenantApi,
  recordSaasPaymentApi,
  updateTenantAdminApi,
} from "../api/adminApi"
import type {
  AdminOverviewResponse,
  AdminPeriod,
  AdminSystemHealthResponse,
  AdminTenantDetails,
  CreatePlatformExpenseInput,
  CreateSaasPlanInput,
  CreateTenantAdminInput,
  RecordSaasPaymentInput,
  SaasPaymentRecord,
  SaasPlan,
} from "../types"

export const ADMIN_OVERVIEW_KEY = "/admin/overview"
export const ADMIN_PLANS_KEY = "/admin/plans"
export const ADMIN_PAYMENTS_KEY = "/admin/payments"
export const ADMIN_BACKUP_TOKEN_KEY = "gymms_admin_backup_token"

export function useAdminOverview(period: AdminPeriod = "overall") {
  return useSWR<AdminOverviewResponse>(`${ADMIN_OVERVIEW_KEY}?period=${period}`)
}

export function useAdminHealth() {
  return useSWR<AdminSystemHealthResponse>("/admin/health", {
    refreshInterval: 15000,
  })
}

export function useSaasPayments(page = 1, limit = 10) {
  return useSWR<PaginatedResponse<SaasPaymentRecord>>(
    `${ADMIN_PAYMENTS_KEY}?page=${page}&limit=${limit}`
  )
}

export function useRecordSaasPayment() {
  const { mutate } = useSWRConfig()
  return useSWRMutation(
    ADMIN_PAYMENTS_KEY,
    async (_key, { arg }: { arg: RecordSaasPaymentInput }) =>
      recordSaasPaymentApi(arg),
    {
      onSuccess: () => {
        mutate((key) => typeof key === "string" && key.startsWith(ADMIN_PAYMENTS_KEY))
        mutate((key) => typeof key === "string" && key.startsWith(ADMIN_OVERVIEW_KEY))
      },
    }
  )
}

export function useSaasPlans() {
  return useSWR<SaasPlan[]>(ADMIN_PLANS_KEY)
}

export function useCreateSaasPlan() {
  const { mutate } = useSWRConfig()
  return useSWRMutation(
    ADMIN_PLANS_KEY,
    async (_key, { arg }: { arg: CreateSaasPlanInput }) =>
      createSaasPlanApi(arg),
    {
      onSuccess: () => mutate(ADMIN_PLANS_KEY),
    }
  )
}

export function useDeleteSaasPlan() {
  const { mutate } = useSWRConfig()
  return useSWRMutation(
    `${ADMIN_PLANS_KEY}/delete`,
    async (_key, { arg }: { arg: string }) => deleteSaasPlanApi(arg),
    {
      onSuccess: () => {
        mutate(ADMIN_PLANS_KEY)
        mutate((key) => typeof key === "string" && key.startsWith(ADMIN_OVERVIEW_KEY))
      },
    }
  )
}

export function useTenantDetails(id: string | null) {
  return useSWR<AdminTenantDetails>(id ? `/admin/tenants/${id}` : null)
}

export function useCreateTenantAdmin() {
  const { mutate } = useSWRConfig()
  return useSWRMutation(
    `${ADMIN_OVERVIEW_KEY}/create`,
    async (_key, { arg }: { arg: CreateTenantAdminInput }) =>
      createTenantAdminApi(arg),
    {
      onSuccess: () => {
        mutate(
          (key) =>
            typeof key === "string" &&
            (key.startsWith(ADMIN_OVERVIEW_KEY) ||
              key.startsWith("/admin/tenants/"))
        )
      },
    }
  )
}

export function useImpersonateTenant() {
  const navigate = useNavigate()
  const { mutate } = useSWRConfig()

  return useSWRMutation(
    `${ADMIN_OVERVIEW_KEY}/impersonate`,
    async (_key, { arg }: { arg: string }) => impersonateTenantApi(arg),
    {
      onSuccess: (data) => {
        const currentAdminToken = localStorage.getItem(TOKEN_STORAGE_KEY)
        if (currentAdminToken) {
          localStorage.setItem(ADMIN_BACKUP_TOKEN_KEY, currentAdminToken)
        }
        localStorage.setItem(TOKEN_STORAGE_KEY, data.token)
        mutate(() => true, undefined, { revalidate: false })
        mutate(AUTH_ME_KEY, { user: data.user, tenant: data.tenant })
        navigate("/")
      },
    }
  )
}

export function useUpdateTenantAdmin() {
  const { mutate } = useSWRConfig()
  return useSWRMutation(
    `${ADMIN_OVERVIEW_KEY}/update`,
    async (
      _key,
      {
        arg,
      }: {
        arg: {
          id: string
          payload: {
            saasPlanId?: string | null
            isActive?: boolean
            features?: Partial<TenantFeatures>
          }
        }
      }
    ) => updateTenantAdminApi(arg.id, arg.payload),
    {
      onSuccess: () => {
        mutate(
          (key) =>
            typeof key === "string" &&
            (key.startsWith(ADMIN_OVERVIEW_KEY) ||
              key.startsWith("/admin/tenants/"))
        )
      },
    }
  )
}

export function useDeleteTenantAdmin() {
  const { mutate } = useSWRConfig()
  return useSWRMutation(
    `${ADMIN_OVERVIEW_KEY}/delete`,
    async (_key, { arg }: { arg: string }) => deleteTenantAdminApi(arg),
    {
      onSuccess: () => {
        mutate(
          (key) =>
            typeof key === "string" &&
            (key.startsWith(ADMIN_OVERVIEW_KEY) ||
              key.startsWith("/admin/tenants/"))
        )
      },
    }
  )
}

export function useCreatePlatformExpense() {
  const { mutate } = useSWRConfig()
  return useSWRMutation(
    `${ADMIN_OVERVIEW_KEY}/expenses/create`,
    async (_key, { arg }: { arg: CreatePlatformExpenseInput }) =>
      createPlatformExpenseApi(arg),
    {
      onSuccess: () => {
        mutate(
          (key) =>
            typeof key === "string" &&
            (key.startsWith(ADMIN_OVERVIEW_KEY) ||
              key.startsWith("/admin/tenants/"))
        )
      },
    }
  )
}

export function useDeletePlatformExpense() {
  const { mutate } = useSWRConfig()
  return useSWRMutation(
    `${ADMIN_OVERVIEW_KEY}/expenses/delete`,
    async (_key, { arg }: { arg: string }) => deletePlatformExpenseApi(arg),
    {
      onSuccess: () => {
        mutate(
          (key) =>
            typeof key === "string" &&
            (key.startsWith(ADMIN_OVERVIEW_KEY) ||
              key.startsWith("/admin/tenants/"))
        )
      },
    }
  )
}
