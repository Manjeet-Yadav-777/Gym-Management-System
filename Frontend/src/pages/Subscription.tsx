import {
  CalendarClock,
  Crown,
  IndianRupee,
  Printer,
  Users,
  Wallet,
} from "lucide-react";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  useCurrentUser,
  useTenantSubscription,
} from "@/features/auth/hooks/useAuth";
import type { TenantSubscriptionResponse } from "@/features/auth/types";
import { printInvoiceReceipt } from "@/lib/printInvoice";

type SubPayment = TenantSubscriptionResponse["payments"][number];

export default function Subscription() {
  const { data: me } = useCurrentUser();
  const { data, isLoading } = useTenantSubscription();

  const plan = data?.plan;
  const usage = data?.usage;
  const billing = data?.billing;
  const payments = data?.payments ?? [];

  const columns: Column<SubPayment>[] = [
    {
      key: "invoiceNo",
      header: "Invoice",
      render: (p) => (
        <span className="font-mono text-xs text-muted-foreground">
          {p.invoiceNo}
        </span>
      ),
    },
    {
      key: "planName",
      header: "Plan",
      render: (p) => <Badge variant="outline">{p.planName}</Badge>,
    },
    {
      key: "mode",
      header: "Mode",
      render: (p) => <Badge variant="outline">{p.mode}</Badge>,
    },
    {
      key: "amount",
      header: "Amount",
      render: (p) => (
        <span className="font-semibold text-emerald-500">
          ₹{p.amountInr.toLocaleString("en-IN")}
        </span>
      ),
    },
    {
      key: "paidAt",
      header: "Paid On",
      render: (p) => (
        <span className="text-muted-foreground">
          {new Date(p.paidAt).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })}
        </span>
      ),
    },
    {
      key: "receipt",
      header: "",
      className: "text-right",
      render: (p) => (
        <Button
          variant="outline"
          size="xs"
          onClick={() =>
            printInvoiceReceipt({
              gymName: "DumbleBee",
              invoiceNo: p.invoiceNo,
              paidDate: new Date(p.paidAt).toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              }),
              memberName: me?.tenant?.name ?? "Gym Workspace",
              memberPhone: me?.tenant?.phone ?? me?.user?.email ?? "",
              planName: `${p.planName} SaaS Subscription`,
              amountInr: p.amountInr,
              totalFeeInr: billing?.totalBilledInr ?? p.amountInr,
              totalPaidInr: billing?.paidAmountInr ?? p.amountInr,
              balanceDue: billing?.balanceDueInr ?? 0,
              mode: p.mode,
              notes: p.notes,
            })
          }
        >
          <Printer className="size-3.5" />
          Receipt
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subscription & Billing"
        description="See your active DumbleBee plan, exact billing calculation, and SaaS payment history."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Current Plan"
          value={data?.planTier ?? "Free Trial"}
          subtitle={
            plan
              ? plan.billingType === "PER_MEMBER"
                ? `₹${plan.priceInr}/user · ${plan.durationDays}d`
                : `₹${plan.priceInr.toLocaleString("en-IN")} fixed · ${plan.durationDays}d`
              : "No paid plan assigned"
          }
          icon={Crown}
          tone="default"
        />
        <StatCard
          title="Cycle Charge"
          value={`₹${(billing?.currentCycleBillInr ?? 0).toLocaleString("en-IN")}`}
          subtitle={`${usage?.totalBillableUsers ?? 0} billable users`}
          icon={Users}
          tone="default"
        />
        <StatCard
          title="Total Paid / Billed"
          value={`₹${(billing?.paidAmountInr ?? 0).toLocaleString("en-IN")}`}
          subtitle={`Billed: ₹${(billing?.totalBilledInr ?? 0).toLocaleString("en-IN")}`}
          icon={IndianRupee}
          tone="success"
        />
        <StatCard
          title="Balance Due"
          value={`₹${(billing?.balanceDueInr ?? 0).toLocaleString("en-IN")}`}
          subtitle={
            billing?.nextBillingDate
              ? `Next bill: ${new Date(billing.nextBillingDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}`
              : "No upcoming bill"
          }
          icon={billing?.balanceDueInr ? Wallet : CalendarClock}
          tone={billing?.balanceDueInr ? "warning" : "success"}
        />
      </div>

      <div className="rounded-lg border bg-card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold">
              How Your Subscription Is Calculated
            </h2>
            <p className="text-xs text-muted-foreground">
              Transparent breakdown of your active plan and user count.
            </p>
          </div>
          {billing && <StatusBadge status={billing.paymentStatus} />}
        </div>

        <div className="divide-y divide-border/50 text-sm">
          <div className="flex items-center justify-between gap-4 py-2.5">
            <span className="text-muted-foreground">Billing Model</span>
            <span className="font-medium">
              {plan
                ? plan.billingType === "PER_MEMBER"
                  ? "Per User (Members + Staff)"
                  : "Fixed Cycle Fee"
                : "Free Trial"}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4 py-2.5">
            <span className="text-muted-foreground">Active Members</span>
            <span className="font-medium">{usage?.memberCount ?? 0}</span>
          </div>
          <div className="flex items-center justify-between gap-4 py-2.5">
            <span className="text-muted-foreground">Staff Accounts</span>
            <span className="font-medium">{usage?.staffCount ?? 0}</span>
          </div>
          {plan?.maxMembers && (
            <div className="flex items-center justify-between gap-4 py-2.5">
              <span className="text-muted-foreground">Member Limit</span>
              <span className="font-medium">
                {usage?.memberCount ?? 0} / {plan.maxMembers}
              </span>
            </div>
          )}
          <div className="flex flex-col justify-between gap-1 pt-3 sm:flex-row sm:items-center">
            <span className="font-medium text-muted-foreground">
              Cycle Calculation
            </span>
            <span className="font-semibold text-emerald-500">
              {billing?.formulaText ?? "—"}
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold">SaaS Payment History</h2>
        <DataTable
          columns={columns}
          data={payments}
          getRowKey={(p) => p.id}
          isLoading={isLoading}
          emptyMessage="No SaaS subscription payments recorded yet."
          renderMobileCard={(p) => (
            <div>
              <div className="flex items-start justify-between gap-3 border-b border-border/60 px-4 py-3">
                <div className="min-w-0">
                  <p className="font-medium">{p.planName}</p>
                  <p className="font-mono text-[11px] text-muted-foreground">
                    {p.invoiceNo}
                  </p>
                </div>
                <span className="shrink-0 text-sm font-semibold text-emerald-500">
                  ₹{p.amountInr.toLocaleString("en-IN")}
                </span>
              </div>

              <div className="divide-y divide-border/50 px-4 text-xs">
                <div className="flex items-center justify-between gap-4 py-2.5">
                  <span className="text-muted-foreground">Mode</span>
                  <Badge variant="outline">{p.mode}</Badge>
                </div>
                <div className="flex items-center justify-between gap-4 py-2.5">
                  <span className="text-muted-foreground">Paid On</span>
                  <span className="font-medium">
                    {new Date(p.paidAt).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end border-t border-border/60 bg-muted/20 px-4 py-2">
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() =>
                    printInvoiceReceipt({
                      gymName: "DumbleBee",
                      invoiceNo: p.invoiceNo,
                      paidDate: new Date(p.paidAt).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      }),
                      memberName: me?.tenant?.name ?? "Gym Workspace",
                      memberPhone: me?.tenant?.phone ?? me?.user?.email ?? "",
                      planName: `${p.planName} SaaS Subscription`,
                      amountInr: p.amountInr,
                      totalFeeInr: billing?.totalBilledInr ?? p.amountInr,
                      totalPaidInr: billing?.paidAmountInr ?? p.amountInr,
                      balanceDue: billing?.balanceDueInr ?? 0,
                      mode: p.mode,
                      notes: p.notes,
                    })
                  }
                >
                  <Printer className="size-3.5" />
                  Receipt
                </Button>
              </div>
            </div>
          )}
        />
      </div>
    </div>
  );
}
