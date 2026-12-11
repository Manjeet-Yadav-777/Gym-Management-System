import {
  Building2,
  Clock,
  Crown,
  IndianRupee,
  Receipt,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react"
import { Link } from "react-router-dom"
import { PageHeader } from "@/components/shared/PageHeader"
import { StatCard } from "@/components/shared/StatCard"
import { Button } from "@/components/ui/button"
import { CreateTenantDialog } from "@/features/admin/components/CreateTenantDialog"
import { useAdminOverview } from "@/features/admin/hooks/useAdmin"

export default function AdminDashboard() {
  const { data } = useAdminOverview()
  const stats = data?.stats
  const netProfit = stats?.netProfitInr ?? 0
  const collected = stats?.totalSaasCollectedInr ?? 0
  const expenses = stats?.platformExpensesInr ?? 0

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Dashboard"
        description="Monitor SaaS revenue, platform expenses, net profit & loss, and gym growth."
        action={<CreateTenantDialog />}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="SaaS Collected"
          value={`₹${collected.toLocaleString("en-IN")}`}
          subtitle={`MRR: ₹${(stats?.mrrInr ?? 0).toLocaleString("en-IN")}/mo`}
          icon={Wallet}
          tone="success"
        />
        <StatCard
          title="Platform Expenses"
          value={`₹${expenses.toLocaleString("en-IN")}`}
          subtitle="Hosting, ops & marketing"
          icon={Receipt}
          tone="danger"
        />
        <StatCard
          title={netProfit >= 0 ? "Net Profit" : "Net Loss"}
          value={`${netProfit < 0 ? "-" : ""}₹${Math.abs(netProfit).toLocaleString("en-IN")}`}
          subtitle="SaaS Collected − Expenses"
          icon={netProfit >= 0 ? TrendingUp : TrendingDown}
          tone={netProfit >= 0 ? "success" : "danger"}
        />
        <StatCard
          title="Pending SaaS Dues"
          value={`₹${(stats?.pendingSaasDuesInr ?? 0).toLocaleString("en-IN")}`}
          subtitle={`${stats?.paidGyms ?? 0} paid · ${stats?.totalGyms ?? 0} total gyms`}
          icon={Clock}
          tone="warning"
        />
      </div>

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

      <div className="rounded-lg border bg-card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold">Platform Profit & Loss</h2>
            <p className="text-xs text-muted-foreground">
              Net SaaS earnings after deducting platform operational expenses.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/admin/payments">
              <Button variant="outline" size="xs">
                View SaaS Payments
              </Button>
            </Link>
            <Link to="/admin/expenses">
              <Button variant="outline" size="xs">
                Manage Expenses
              </Button>
            </Link>
          </div>
        </div>

        <div className="divide-y divide-border/50 text-sm">
          <div className="flex items-center justify-between py-2.5">
            <span className="text-muted-foreground">Total SaaS Revenue Collected</span>
            <span className="font-semibold text-emerald-500">
              +₹{collected.toLocaleString("en-IN")}
            </span>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <span className="text-muted-foreground">Total Platform Expenses</span>
            <span className="font-semibold text-rose-500">
              -₹{expenses.toLocaleString("en-IN")}
            </span>
          </div>
          <div className="flex items-center justify-between pt-3 font-semibold">
            <span>{netProfit >= 0 ? "Net Profit" : "Net Loss"}</span>
            <span className={netProfit >= 0 ? "text-emerald-500" : "text-rose-500"}>
              {netProfit < 0 ? "-" : ""}₹{Math.abs(netProfit).toLocaleString("en-IN")}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
