import { Trash2 } from "lucide-react"
import { DataTable, type Column } from "@/components/shared/DataTable"
import { StatusBadge } from "@/components/shared/StatusBadge"
import { Button } from "@/components/ui/button"
import { useDeletePlan, usePlans } from "../hooks/usePlans"
import type { Plan } from "../types"

export function PlansTable() {
  const { data = [], isLoading } = usePlans()
  const { trigger: deletePlan, isMutating: isDeleting } = useDeletePlan()

  const columns: Column<Plan>[] = [
    {
      key: "name",
      header: "Plan Name",
      render: (plan) => (
        <div>
          <p className="font-medium">{plan.name}</p>
          {plan.description && (
            <p className="text-xs text-muted-foreground">{plan.description}</p>
          )}
        </div>
      ),
    },
    {
      key: "durationDays",
      header: "Duration",
      render: (plan) => <span>{plan.durationDays} days</span>,
    },
    {
      key: "priceInr",
      header: "Price",
      render: (plan) => (
        <span className="font-semibold">
          ₹{plan.priceInr.toLocaleString("en-IN")}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (plan) => (
        <StatusBadge status={plan.isActive ? "ACTIVE" : "EXPIRED"} />
      ),
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (plan) => (
        <Button
          variant="ghost"
          size="icon-sm"
          disabled={isDeleting}
          onClick={() => deletePlan(plan.id)}
          aria-label="Delete plan"
        >
          <Trash2 className="size-4 text-muted-foreground hover:text-destructive" />
        </Button>
      ),
    },
  ]

  return (
    <DataTable
      columns={columns}
      data={data}
      getRowKey={(plan) => plan.id}
      isLoading={isLoading}
      emptyMessage="No plans yet. Click 'Add Plan' to create your first membership plan."
      renderMobileCard={(plan) => (
        <div>
          <div className="flex items-start justify-between gap-3 border-b border-border/60 px-4 py-3">
            <div className="min-w-0">
              <p className="truncate font-medium">{plan.name}</p>
              {plan.description && (
                <p className="truncate text-xs text-muted-foreground">
                  {plan.description}
                </p>
              )}
            </div>
            <div className="shrink-0 pt-0.5">
              <StatusBadge status={plan.isActive ? "ACTIVE" : "EXPIRED"} />
            </div>
          </div>

          <div className="divide-y divide-border/50 px-4 text-xs">
            <div className="flex items-center justify-between gap-4 py-2.5">
              <span className="text-muted-foreground">Price</span>
              <span className="font-semibold">
                ₹{plan.priceInr.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 py-2.5">
              <span className="text-muted-foreground">Duration</span>
              <span className="font-medium">{plan.durationDays} days</span>
            </div>
          </div>

          <div className="flex items-center justify-end border-t border-border/60 bg-muted/20 px-4 py-2">
            <Button
              variant="ghost"
              size="icon-sm"
              disabled={isDeleting}
              onClick={() => deletePlan(plan.id)}
              aria-label="Delete plan"
            >
              <Trash2 className="size-4 text-muted-foreground hover:text-destructive" />
            </Button>
          </div>
        </div>
      )}
    />
  )
}
