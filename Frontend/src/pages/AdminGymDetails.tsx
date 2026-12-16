import {
  ArrowLeft,
  Building2,
  IndianRupee,
  LogIn,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  useDeleteTenantAdmin,
  useImpersonateTenant,
  useSaasPlans,
  useTenantDetails,
  useUpdateTenantAdmin,
} from "@/features/admin/hooks/useAdmin";
import type { FeatureKey } from "@/features/auth/types";

const FEATURE_META: {
  key: FeatureKey;
  label: string;
  description: string;
}[] = [
  {
    key: "staffAndSalaries",
    label: "Staff & Salaries",
    description: "Manage trainers, managers, and monthly payroll slips.",
  },
  {
    key: "expensesAndReports",
    label: "Other Expenses & Profit/Loss",
    description: "Track operational expenses and Profit & Loss reports.",
  },
  {
    key: "idCards",
    label: "Member ID Cards",
    description: "Generate QR member passes and printable ID cards.",
  },
  {
    key: "whatsappReminders",
    label: "Auto WhatsApp Reminders",
    description: "Automated WhatsApp reminders before expiry (paid add-on).",
  },
  {
    key: "leadsCrm",
    label: "Leads & Enquiries CRM",
    description:
      "Track walk-in, ad, and referral leads and convert to members.",
  },
];

export default function AdminGymDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data, isLoading } = useTenantDetails(id ?? null);
  const { data: saasPlans = [] } = useSaasPlans();
  const { trigger: updateTenant, isMutating: isUpdating } =
    useUpdateTenantAdmin();
  const { trigger: impersonate, isMutating: isImpersonating } =
    useImpersonateTenant();
  const { trigger: deleteTenant, isMutating: isDeleting } =
    useDeleteTenantAdmin();

  if (isLoading) {
    return (
      <div className="rounded-lg border bg-card p-8 text-center text-sm text-muted-foreground">
        Loading gym details...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="space-y-4">
        <Link to="/admin/gyms">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="size-4" />
            Back to Gyms
          </Button>
        </Link>
        <div className="rounded-lg border bg-card p-8 text-center text-sm text-muted-foreground">
          Gym workspace not found.
        </div>
      </div>
    );
  }

  const { tenant, owner, metrics, staff } = data;
  const balanceDue = Math.max(0, tenant.totalBilledInr - tenant.paidAmountInr);

  const toggleFeature = (key: FeatureKey) => {
    updateTenant({
      id: tenant.id,
      payload: {
        features: {
          ...tenant.features,
          [key]: !tenant.features[key],
        },
      },
    });
  };

  const handleDelete = async () => {
    await deleteTenant(tenant.id);
    navigate("/admin/gyms");
  };

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Link to="/admin/gyms" className="inline-block">
          <Button variant="ghost" size="xs">
            <ArrowLeft className="size-3.5" />
            Back to Gyms
          </Button>
        </Link>

        <PageHeader
          title={tenant.name}
          description={`${owner?.name ?? "Owner"} · ${owner?.email ?? "—"}${tenant.city ? ` · ${tenant.city}` : ""}${tenant.phone ? ` · ${tenant.phone}` : ""}`}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={tenant.isActive ? "ACTIVE" : "EXPIRED"} />
              <Button
                size="sm"
                variant="outline"
                disabled={isImpersonating}
                onClick={() => impersonate(tenant.id)}
              >
                <LogIn className="size-3.5" />
                Login as Owner
              </Button>
              <ConfirmDialog
                title={`${tenant.isActive ? "Suspend" : "Activate"} ${tenant.name}?`}
                description={
                  tenant.isActive
                    ? "Suspending this gym will immediately block login and API access for its owner, managers, and trainers."
                    : "Activating this gym will restore login and workspace access for all its users."
                }
                confirmLabel={tenant.isActive ? "Suspend Gym" : "Activate Gym"}
                variant={tenant.isActive ? "warning" : "default"}
                isLoading={isUpdating}
                onConfirm={() =>
                  updateTenant({
                    id: tenant.id,
                    payload: { isActive: !tenant.isActive },
                  })
                }
                trigger={
                  <Button
                    size="sm"
                    variant={tenant.isActive ? "outline" : "default"}
                    disabled={isUpdating}
                  >
                    {tenant.isActive ? "Suspend Gym" : "Activate Gym"}
                  </Button>
                }
              />
            </div>
          }
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Members"
          value={metrics.totalMembers}
          subtitle={`${metrics.activeMembers} active · ${metrics.expiredMembers} expired`}
          icon={Users}
          tone="default"
        />
        <StatCard
          title="Gym Revenue"
          value={`₹${metrics.totalRevenueInr.toLocaleString("en-IN")}`}
          subtitle={`${metrics.totalPlans} membership plans`}
          icon={IndianRupee}
          tone="success"
        />
        <StatCard
          title="Staff Accounts"
          value={metrics.totalStaff}
          icon={ShieldCheck}
          tone="default"
        />
        <StatCard
          title="SaaS Balance Due"
          value={`₹${balanceDue.toLocaleString("en-IN")}`}
          subtitle={`Paid ₹${tenant.paidAmountInr.toLocaleString("en-IN")} / ₹${tenant.totalBilledInr.toLocaleString("en-IN")}`}
          icon={Building2}
          tone={balanceDue > 0 ? "warning" : "success"}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border bg-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold">SaaS Plan & Billing</h2>
              <p className="text-xs text-muted-foreground">
                Assign or change this gym&apos;s subscription tier.
              </p>
            </div>
            <StatusBadge status={tenant.paymentStatus} />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Active SaaS Plan
            </label>
            <select
              value={tenant.saasPlanId ?? ""}
              disabled={isUpdating}
              onChange={(e) =>
                updateTenant({
                  id: tenant.id,
                  payload: { saasPlanId: e.target.value || null },
                })
              }
              className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none dark:bg-input/30"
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
          </div>

          <div className="divide-y divide-border/50 text-xs">
            <div className="flex items-center justify-between py-2.5">
              <span className="text-muted-foreground">Total Billed</span>
              <span className="font-medium">
                ₹{tenant.totalBilledInr.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="text-muted-foreground">Total Paid</span>
              <span className="font-medium text-emerald-500">
                ₹{tenant.paidAmountInr.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="text-muted-foreground">Next Billing Date</span>
              <span className="font-medium">
                {tenant.nextBillingDate
                  ? new Date(tenant.nextBillingDate).toLocaleDateString(
                      "en-IN",
                      {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      }
                    )
                  : "—"}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-lg border bg-card p-5 space-y-3">
          <div>
            <h2 className="text-sm font-semibold">Feature Flags</h2>
            <p className="text-xs text-muted-foreground">
              Toggle which modules are enabled for {tenant.name}.
            </p>
          </div>

          <div className="divide-y divide-border/60">
            {FEATURE_META.map((item) => {
              const enabled = tenant.features[item.key];
              return (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{item.label}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                  <Switch
                    checked={enabled}
                    disabled={isUpdating}
                    ariaLabel={`Toggle ${item.label}`}
                    onCheckedChange={() => toggleFeature(item.key)}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="rounded-lg border bg-card p-5 space-y-3">
        <h2 className="text-sm font-semibold">
          Staff Accounts ({staff.length})
        </h2>
        {staff.length === 0 ? (
          <p className="text-xs text-muted-foreground">No staff accounts.</p>
        ) : (
          <div className="divide-y divide-border/50">
            {staff.map((u) => (
              <div
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
              >
                <div>
                  <p className="font-medium text-foreground">{u.name}</p>
                  <p className="text-muted-foreground">{u.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{u.role}</Badge>
                  <StatusBadge status={u.isActive ? "ACTIVE" : "EXPIRED"} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
        <div>
          <p className="text-sm font-semibold text-destructive">
            Delete Gym Workspace
          </p>
          <p className="text-xs text-muted-foreground">
            Permanently removes this gym, members, and staff. Collected SaaS
            payment records stay preserved.
          </p>
        </div>
        <ConfirmDialog
          title={`Delete ${tenant.name}?`}
          description="This will permanently delete the gym workspace, all members, plans, and staff accounts. Collected SaaS payment records stay preserved."
          confirmLabel="Delete Gym"
          variant="danger"
          isLoading={isDeleting}
          onConfirm={handleDelete}
          trigger={
            <Button variant="destructive" size="sm" disabled={isDeleting}>
              <Trash2 className="size-3.5" />
              {isDeleting ? "Deleting..." : "Delete Gym"}
            </Button>
          }
        />
      </div>
    </div>
  );
}
