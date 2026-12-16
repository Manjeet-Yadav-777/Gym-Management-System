import { PageHeader } from "@/components/shared/PageHeader";
import { PlanFormDialog } from "@/features/plans/components/PlanFormDialog";
import { PlansTable } from "@/features/plans/components/PlansTable";

export default function Plans() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Membership Plans"
        description="Configure monthly, quarterly, and annual gym plans."
        action={<PlanFormDialog />}
      />
      <PlansTable />
    </div>
  );
}
