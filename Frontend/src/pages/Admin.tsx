import { useState } from "react"
import {
  Building2,
  Crown,
  IndianRupee,
  LogIn,
  Search,
  Trash2,
  Users,
} from "lucide-react"
import { DataTable, type Column } from "@/components/shared/DataTable"
import { PageHeader } from "@/components/shared/PageHeader"
import { StatCard } from "@/components/shared/StatCard"
import { StatusBadge } from "@/components/shared/StatusBadge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { CreateTenantDialog } from "@/features/admin/components/CreateTenantDialog"
import { TenantDetailsDialog } from "@/features/admin/components/TenantDetailsDialog"
import {
  useAdminOverview,
  useDeleteTenantAdmin,
  useImpersonateTenant,
  useSaasPlans,
  useUpdateTenantAdmin,
} from "@/features/admin/hooks/useAdmin"
import type { AdminTenantRow } from "@/features/admin/types"
import { useDebounce } from "@/hooks/useDebounce"

export default function Admin() {
  const [search, setSearch] = useState("")
  const debouncedSearch = useDebounce(search, 300)

  const { data, isLoading } = useAdminOverview()
  const { data: saasPlans = [] } = useSaasPlans()
  const { trigger: updateTenant, isMutating: isUpdating } =
    useUpdateTenantAdmin()
  const { trigger: impersonate, isMutating: isImpersonating } =
    useImpersonateTenant()
  const { trigger: deleteTenant, isMutating: isDeleting } =
    useDeleteTenantAdmin()

  const stats = data?.stats
  const tenants = (data?.tenants ?? []).filter((t) => {
    if (!debouncedSearch.trim()) return true
    const q = debouncedSearch.toLowerCase()
    return (
      t.name.toLowerCase().includes(q) ||
      t.ownerEmail.toLowerCase().includes(q) ||
      (t.city ?? "").toLowerCase().includes(q)
    )
  })

  const columns: Column<AdminTenantRow>[] = [
    {
      key: "name",
      header: "Gym Workspace",
      render: (t) => (
        <div>
          <p className="font-medium">{t.name}</p>
          <p className="text-xs text-muted-foreground">
            {t.ownerName} • {t.ownerEmail}
          </p>
        </div>
      ),
    },
    {
      key: "usage",
      header: "Usage & SaaS Bill",
      render: (t) => (
        <div className="text-xs">
          <p className="font-medium">
            {t.memberCount} members • {t.staffCount} staff
          </p>
          <p className="text-emerald-500">
            SaaS Bill: ₹{t.monthlyBillInr.toLocaleString("en-IN")}/mo
          </p>
        </div>
      ),
    },
    {
      key: "planTier",
      header: "SaaS Plan",
      render: (t) => (
        <select
          value={t.saasPlanId ?? ""}
          disabled={isUpdating}
          onChange={(e) =>
            updateTenant({
              id: t.id,
              payload: { saasPlanId: e.target.value || null },
            })
          }
          className="h-7 rounded-md border border-input bg-transparent px-2 text-xs outline-none dark:bg-input/30"
        >
          <option value="">Free Trial</option>
          {saasPlans.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} (
              {p.billingType === "PER_MEMBER"
                ? `₹${p.priceInr}/user`
                : `₹${p.priceInr}`}
              )
            </option>
          ))}
        </select>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (t) => (
        <StatusBadge status={t.isActive ? "ACTIVE" : "EXPIRED"} />
      ),
    },
    {
      key: "action",
      header: "",
      className: "text-right",
      render: (t) => (
        <div className="flex items-center justify-end gap-1.5">
          <TenantDetailsDialog tenantId={t.id} tenantName={t.name} />
          <Button
            size="xs"
            variant="outline"
            disabled={isImpersonating}
            onClick={() => impersonate(t.id)}
            title="Login as Gym Owner"
          >
            <LogIn className="size-3" />
            Login
          </Button>
          <Button
            size="xs"
            variant="ghost"
            disabled={isUpdating}
            onClick={() =>
              updateTenant({ id: t.id, payload: { isActive: !t.isActive } })
            }
          >
            {t.isActive ? "Suspend" : "Activate"}
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={isDeleting}
            onClick={() => deleteTenant(t.id)}
            aria-label="Delete gym"
          >
            <Trash2 className="size-4 text-muted-foreground hover:text-destructive" />
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Gyms & Overview"
        description="Onboard gyms, track MRR, inspect workspaces, and manage subscriptions."
        action={<CreateTenantDialog />}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Monthly Recurring Revenue"
          value={`₹${(stats?.mrrInr ?? 0).toLocaleString("en-IN")}`}
          subtitle={`${stats?.paidGyms ?? 0} paid gyms`}
          icon={IndianRupee}
          tone="success"
        />
        <StatCard
          title="Total Gyms"
          value={stats?.totalGyms ?? 0}
          subtitle={`${stats?.activeGyms ?? 0} active`}
          icon={Building2}
          tone="default"
        />
        <StatCard
          title="Paid Subscriptions"
          value={stats?.paidGyms ?? 0}
          icon={Crown}
          tone="warning"
        />
        <StatCard
          title="Platform Members"
          value={stats?.totalMembers ?? 0}
          icon={Users}
          tone="default"
        />
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search gym, owner email, or city..."
          className="pl-8"
        />
      </div>

      <DataTable
        columns={columns}
        data={tenants}
        getRowKey={(t) => t.id}
        isLoading={isLoading}
        emptyMessage="No gym workspaces yet. Click 'Create Gym' to onboard your first client."
      />
    </div>
  )
}
