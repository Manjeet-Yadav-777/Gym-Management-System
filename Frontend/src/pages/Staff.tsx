import { useState } from "react"
import { ConfirmDialog } from "@/components/shared/ConfirmDialog"
import { DataTable, type Column } from "@/components/shared/DataTable"
import { PageHeader } from "@/components/shared/PageHeader"
import { StatusBadge } from "@/components/shared/StatusBadge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { StaffFormDialog } from "@/features/staff/components/StaffFormDialog"
import { useStaff, useUpdateStaff } from "@/features/staff/hooks/useStaff"
import type { StaffUser } from "@/features/staff/types"

export default function Staff() {
  const [page, setPage] = useState(1)
  const { data: staffData, isLoading } = useStaff({ page, limit: 10 })
  const data = staffData?.items ?? []
  const meta = staffData?.meta
  const { trigger: updateStaff, isMutating } = useUpdateStaff()

  const columns: Column<StaffUser>[] = [
    {
      key: "name",
      header: "Staff Member",
      render: (u) => (
        <div>
          <p className="font-medium">{u.name}</p>
          <p className="text-xs text-muted-foreground">{u.email}</p>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      render: (u) => <Badge variant="outline">{u.role}</Badge>,
    },
    {
      key: "salary",
      header: "Monthly Salary",
      render: (u) => (
        <span className="font-medium">
          {u.role === "OWNER"
            ? "—"
            : `₹${u.salaryInr.toLocaleString("en-IN")}`}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (u) => (
        <StatusBadge status={u.isActive ? "ACTIVE" : "EXPIRED"} />
      ),
    },
    {
      key: "action",
      header: "",
      className: "text-right",
      render: (u) =>
        u.role === "OWNER" ? (
          <span className="text-xs text-muted-foreground">Owner</span>
        ) : (
          <ConfirmDialog
            title={`${u.isActive ? "Disable" : "Enable"} ${u.name}?`}
            description={
              u.isActive
                ? "Disabled staff members will immediately lose access to login. Past salary payouts remain preserved."
                : "This staff member will regain access to the gym workspace."
            }
            confirmLabel={u.isActive ? "Disable" : "Enable"}
            variant={u.isActive ? "warning" : "default"}
            isLoading={isMutating}
            onConfirm={() =>
              updateStaff({ id: u.id, payload: { isActive: !u.isActive } })
            }
            trigger={
              <Button size="xs" variant="outline" disabled={isMutating}>
                {u.isActive ? "Disable" : "Enable"}
              </Button>
            }
          />
        ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff"
        description="Manage receptionists (Managers), Trainers, and their monthly salaries."
        action={<StaffFormDialog />}
      />

      <DataTable
        columns={columns}
        data={data}
        getRowKey={(u) => u.id}
        isLoading={isLoading}
        emptyMessage="No staff accounts yet."
        pagination={
          meta
            ? {
                page: meta.page,
                totalPages: meta.totalPages,
                total: meta.total,
                pageSize: meta.limit,
                onPageChange: setPage,
              }
            : undefined
        }
      />
    </div>
  )
}
