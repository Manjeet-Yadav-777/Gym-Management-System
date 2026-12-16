import { useState } from "react";
import {
  Download,
  IndianRupee,
  Printer,
  Receipt,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { UnderlineTabs } from "@/components/shared/UnderlineTabs";
import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/features/auth/hooks/useAuth";
import { useProfitLossReport } from "@/features/payments/hooks/usePayments";
import { downloadCsv, printProfitLossReport } from "@/lib/exportUtils";

type ReportPeriod = "month" | "overall";

export default function Reports() {
  const [period, setPeriod] = useState<ReportPeriod>("month");
  const { data: me } = useCurrentUser();
  const { data: report, isLoading } = useProfitLossReport();

  const gymName = me?.tenant?.name ?? "DumbleBee";
  const showSalaries = me?.tenant?.features?.staffAndSalaries !== false;
  const summary = period === "month" ? report?.month : report?.overall;
  const netProfit = summary?.netProfit ?? 0;

  const handleExportCsv = () => {
    if (!report || !summary) return;
    downloadCsv(
      `profit-loss-${period}.csv`,
      ["Metric", "Amount (INR)"],
      [
        ["Period", period === "month" ? "This Month" : "All Time"],
        ["Total Revenue", summary.revenue],
        ...(showSalaries
          ? ([["Staff Salaries", summary.salaries]] as [string, number][])
          : []),
        ["Other Expenses", summary.otherExpenses],
        ["Total Expenses", summary.totalExpenses],
        ["Net Profit", summary.netProfit],
        ["UPI Revenue (Month)", report.revenueByMode.UPI],
        ["Cash Revenue (Month)", report.revenueByMode.CASH],
        ["Card Revenue (Month)", report.revenueByMode.CARD],
      ]
    );
  };

  const handlePrintPdf = () => {
    if (!report || !summary) return;
    printProfitLossReport({
      gymName,
      periodLabel: period === "month" ? "This Month" : "All Time",
      revenue: summary.revenue,
      salaries: summary.salaries,
      otherExpenses: summary.otherExpenses,
      netProfit: summary.netProfit,
      revenueByMode: report.revenueByMode,
      expenseByCategory: report.expenseByCategory,
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profit & Loss"
        description="Track total collections against staff salaries and operational expenses."
        action={
          report && (
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={handleExportCsv}>
                <Download className="size-3.5" />
                Export CSV
              </Button>
              <Button size="sm" onClick={handlePrintPdf}>
                <Printer className="size-3.5" />
                Save PDF
              </Button>
            </div>
          )
        }
      />

      <UnderlineTabs
        activeTab={period}
        onChange={setPeriod}
        tabs={[
          { id: "month", label: "This Month" },
          { id: "overall", label: "All Time" },
        ]}
      />

      {isLoading ? (
        <div className="rounded-lg border bg-card p-8 text-center text-sm text-muted-foreground">
          Loading financial report...
        </div>
      ) : (
        <>
          <div
            className={`grid gap-4 sm:grid-cols-2 ${showSalaries ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}
          >
            <StatCard
              title="Total Revenue"
              value={`₹${(summary?.revenue ?? 0).toLocaleString("en-IN")}`}
              icon={IndianRupee}
              tone="success"
            />
            {showSalaries && (
              <StatCard
                title="Staff Salaries"
                value={`₹${(summary?.salaries ?? 0).toLocaleString("en-IN")}`}
                icon={Wallet}
                tone="warning"
              />
            )}
            <StatCard
              title="Other Expenses"
              value={`₹${(summary?.otherExpenses ?? 0).toLocaleString("en-IN")}`}
              icon={Receipt}
              tone="danger"
            />
            <StatCard
              title="Net Profit"
              value={`₹${netProfit.toLocaleString("en-IN")}`}
              subtitle={netProfit >= 0 ? "Profitable" : "Net loss"}
              icon={TrendingUp}
              tone={netProfit >= 0 ? "success" : "danger"}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-lg border bg-card p-5">
              <h2 className="border-b pb-3 text-sm font-semibold">
                This Month Revenue by Mode
              </h2>
              <div className="divide-y pt-2 text-sm">
                {(["UPI", "CASH", "CARD"] as const).map((mode) => (
                  <div
                    key={mode}
                    className="flex items-center justify-between py-2.5"
                  >
                    <span className="text-muted-foreground">{mode}</span>
                    <span className="font-semibold">
                      ₹
                      {(report?.revenueByMode[mode] ?? 0).toLocaleString(
                        "en-IN"
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-lg border bg-card p-5">
              <h2 className="border-b pb-3 text-sm font-semibold">
                This Month Expenses by Category
              </h2>
              <div className="divide-y pt-2 text-sm">
                {(showSalaries
                  ? ([
                      "SALARY",
                      "RENT",
                      "UTILITIES",
                      "MAINTENANCE",
                      "OTHER",
                    ] as const)
                  : (["RENT", "UTILITIES", "MAINTENANCE", "OTHER"] as const)
                ).map((cat) => (
                  <div
                    key={cat}
                    className="flex items-center justify-between py-2.5"
                  >
                    <span className="text-muted-foreground">{cat}</span>
                    <span className="font-semibold">
                      ₹
                      {(report?.expenseByCategory[cat] ?? 0).toLocaleString(
                        "en-IN"
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
