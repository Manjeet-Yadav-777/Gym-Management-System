import { useState } from "react";
import { Eye } from "lucide-react";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useTenantDetails } from "../hooks/useAdmin";

export function TenantDetailsDialog({
  tenantId,
  tenantName,
}: {
  tenantId: string;
  tenantName: string;
}) {
  const [open, setOpen] = useState(false);
  const { data, isLoading } = useTenantDetails(open ? tenantId : null);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant="ghost" size="icon-sm" title="Inspect Gym">
            <Eye className="size-4 text-muted-foreground" />
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader className="border-b pb-4">
          <DialogTitle>{tenantName} — Inspector</DialogTitle>
        </DialogHeader>

        {isLoading || !data ? (
          <div className="py-8 text-center text-sm text-muted-foreground">
            Loading gym details...
          </div>
        ) : (
          <div className="space-y-5 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-lg border bg-muted/20 p-3 text-xs">
              <div>
                <p className="text-muted-foreground">Owner</p>
                <p className="font-medium">{data.owner?.name ?? "—"}</p>
                <p className="text-muted-foreground">
                  {data.owner?.email ?? "—"}
                </p>
              </div>
              <div className="text-right">
                <p className="text-muted-foreground">Plan & Status</p>
                <div className="mt-1 flex items-center justify-end gap-1.5">
                  <Badge variant="outline">{data.tenant.planTier}</Badge>
                  <StatusBadge
                    status={data.tenant.isActive ? "ACTIVE" : "EXPIRED"}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground">Members</p>
                <p className="mt-1 text-lg font-bold">
                  {data.metrics.totalMembers}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {data.metrics.activeMembers} active
                </p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground">Plans</p>
                <p className="mt-1 text-lg font-bold">
                  {data.metrics.totalPlans}
                </p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground">Gym Revenue</p>
                <p className="mt-1 text-lg font-bold text-emerald-500">
                  ₹{data.metrics.totalRevenueInr.toLocaleString("en-IN")}
                </p>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-muted-foreground uppercase">
                Staff Accounts ({data.staff.length})
              </p>
              <div className="max-h-40 divide-y overflow-y-auto rounded-lg border">
                {data.staff.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-medium">{s.name}</p>
                      <p className="text-muted-foreground">{s.email}</p>
                    </div>
                    <Badge variant="outline">{s.role}</Badge>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
