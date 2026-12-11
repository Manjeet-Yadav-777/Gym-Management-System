import { Trash2 } from "lucide-react";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { PageHeader } from "@/components/shared/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CreateSaasPlanDialog } from "@/features/admin/components/CreateSaasPlanDialog";
import {
  useDeleteSaasPlan,
  useSaasPlans,
} from "@/features/admin/hooks/useAdmin";
import type { SaasPlan } from "@/features/admin/types";

export default function AdminPlans() {
  const { data: saasPlans = [], isLoading } = useSaasPlans();
  const { trigger: deletePlan, isMutating: isDeleting } = useDeleteSaasPlan();

  const columns: Column<SaasPlan>[] = [
    {
      key: "name",
      header: "Plan Name",
      render: (p) => (
        <div>
          <p className="font-medium">{p.name}</p>
          {p.description && (
            <p className="text-xs text-muted-foreground">{p.description}</p>
          )}
        </div>
      ),
    },
    {
      key: "billingType",
      header: "Billing Model",
      render: (p) => (
        <Badge variant="outline">
          {p.billingType === "PER_MEMBER" ? "Per User" : "Fixed"}
        </Badge>
      ),
    },
    {
      key: "price",
      header: "Pricing",
      render: (p) => (
        <span className="font-semibold">
          ₹{p.priceInr.toLocaleString("en-IN")}
          <span className="text-xs font-normal text-muted-foreground">
            {p.billingType === "PER_MEMBER" ? " / user" : " / flat"}
          </span>
        </span>
      ),
    },
    {
      key: "duration",
      header: "Billing Cycle",
      render: (p) => <span>{p.durationDays} days</span>,
    },
    {
      key: "limit",
      header: "Member Limit",
      render: (p) => (
        <span className="text-xs text-muted-foreground">
          {p.maxMembers ? `${p.maxMembers} members` : "Unlimited"}
        </span>
      ),
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (p) => (
        <Button
          variant="ghost"
          size="icon-sm"
          disabled={isDeleting}
          onClick={() => deletePlan(p.id)}
          aria-label="Delete SaaS plan"
        >
          <Trash2 className="size-4 text-muted-foreground hover:text-destructive" />
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Plans"
        description="Create custom subscription plans and pricing tiers for gym clients."
        action={<CreateSaasPlanDialog />}
      />
      <DataTable
        columns={columns}
        data={saasPlans}
        getRowKey={(p) => p.id}
        isLoading={isLoading}
        emptyMessage="No custom SaaS plans yet. Click 'Create SaaS Plan' to add your first tier."
      />
    </div>
  );
}
