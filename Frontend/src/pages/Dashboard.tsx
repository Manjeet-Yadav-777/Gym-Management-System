import {
  AlertTriangle,
  ArrowRight,
  CreditCard,
  IndianRupee,
  Users,
  Wallet,
} from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/features/auth/hooks/useAuth";
import { MemberFormDialog } from "@/features/members/components/MemberFormDialog";
import { useMembers } from "@/features/members/hooks/useMembers";
import { RecordPaymentDialog } from "@/features/payments/components/RecordPaymentDialog";
import { useDashboardStats } from "@/features/payments/hooks/usePayments";
import { getRenewalWhatsAppUrl } from "@/lib/whatsapp";

export default function Dashboard() {
  const { data: me } = useCurrentUser();
  const { data: stats } = useDashboardStats();
  const { data: membersData } = useMembers({ limit: 100 });
  const members = membersData?.items ?? [];

  const now = new Date();
  const in7Days = new Date(now);
  in7Days.setDate(in7Days.getDate() + 7);

  const expiringSoon = members.filter((m) => {
    if (!m.expiryDate || m.status !== "ACTIVE") return false;
    const exp = new Date(m.expiryDate);
    return exp >= now && exp <= in7Days;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back${me?.user?.name ? `, ${me.user.name.split(" ")[0]}` : ""}`}
        description="Live overview of collections, pending dues, and upcoming renewals."
        action={<MemberFormDialog />}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Today's Collection"
          value={`₹${(stats?.todayCollection ?? 0).toLocaleString("en-IN")}`}
          subtitle={`Month: ₹${(stats?.monthCollection ?? 0).toLocaleString("en-IN")}`}
          icon={IndianRupee}
          tone="success"
        />
        <Link to="/payments" className="block">
          <StatCard
            title="Pending to Collect"
            value={`₹${(stats?.pendingDues ?? 0).toLocaleString("en-IN")}`}
            subtitle="Unpaid & partial fees • Collect now →"
            icon={Wallet}
            tone="danger"
          />
        </Link>
        <StatCard
          title="Active Members"
          value={stats?.activeMembers ?? 0}
          subtitle={`${stats?.totalMembers ?? 0} total registered`}
          icon={Users}
          tone="default"
        />
        <StatCard
          title="Expiring in 7 Days"
          value={stats?.expiringSoonCount ?? expiringSoon.length}
          subtitle={`${stats?.expiredMembers ?? 0} already expired`}
          icon={AlertTriangle}
          tone="danger"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-lg border bg-card p-5 lg:col-span-2">
          <div className="flex items-center justify-between border-b pb-3">
            <div>
              <h2 className="text-sm font-semibold">Expiring Soon</h2>
              <p className="text-xs text-muted-foreground">
                Send 1-click WhatsApp reminders or renew immediately
              </p>
            </div>
            <Link to="/members">
              <Button variant="ghost" size="sm" className="gap-1 text-xs">
                View all <ArrowRight className="size-3.5" />
              </Button>
            </Link>
          </div>

          {expiringSoon.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              No memberships expiring in the next 7 days.
            </div>
          ) : (
            <div className="divide-y pt-2">
              {expiringSoon.slice(0, 5).map((m) => (
                <div
                  key={m.id}
                  className="flex flex-col gap-2 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-medium">{m.fullName}</p>
                    <p className="text-xs text-muted-foreground">
                      {m.phone} • Expires{" "}
                      {m.expiryDate
                        ? new Date(m.expiryDate).toLocaleDateString("en-IN")
                        : "—"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={m.status} />
                    {m.totalFeeInr - m.paidAmountInr > 0 && (
                      <RecordPaymentDialog
                        member={m}
                        trigger={
                          <Button size="xs" variant="outline">
                            Log Payment
                          </Button>
                        }
                      />
                    )}
                    <a
                      href={getRenewalWhatsAppUrl(
                        m.phone,
                        m.fullName,
                        m.expiryDate
                      )}
                      target="_blank"
                      rel="noreferrer"
                      title="Send WhatsApp reminder"
                    >
                      <Button variant="ghost" size="icon-sm" type="button">
                        <WhatsAppIcon className="size-4 text-[#25D366]" />
                      </Button>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-3 rounded-lg border bg-card p-5">
          <h2 className="text-sm font-semibold">Quick Actions</h2>
          <p className="text-xs text-muted-foreground">
            Common front-desk operations.
          </p>
          <div className="space-y-2 pt-2">
            <Link to="/payments" className="block">
              <Button
                variant="outline"
                className="w-full justify-between text-sm"
              >
                <span className="flex items-center gap-2">
                  <IndianRupee className="size-4 text-primary" />
                  Record Payment
                </span>
                <ArrowRight className="size-3.5 text-muted-foreground" />
              </Button>
            </Link>
            <Link to="/members" className="block">
              <Button
                variant="outline"
                className="w-full justify-between text-sm"
              >
                <span className="flex items-center gap-2">
                  <Users className="size-4 text-primary" />
                  Manage Members
                </span>
                <ArrowRight className="size-3.5 text-muted-foreground" />
              </Button>
            </Link>
            <Link to="/plans" className="block">
              <Button
                variant="outline"
                className="w-full justify-between text-sm"
              >
                <span className="flex items-center gap-2">
                  <CreditCard className="size-4 text-primary" />
                  Configure Plans ({stats?.activePlans ?? 0})
                </span>
                <ArrowRight className="size-3.5 text-muted-foreground" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
