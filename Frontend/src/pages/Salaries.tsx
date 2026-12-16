import { useState } from "react";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { UnderlineTabs } from "@/components/shared/UnderlineTabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExpenseFormDialog } from "@/features/expenses/components/ExpenseFormDialog";
import { useExpenses } from "@/features/expenses/hooks/useExpenses";
import type { Expense } from "@/features/expenses/types";
import { SalarySlipDialog } from "@/features/staff/components/SalarySlipDialog";
import { useStaff } from "@/features/staff/hooks/useStaff";
import type { StaffUser } from "@/features/staff/types";
import { getPayableSalaryInfo } from "@/lib/salaryUtils";

type SalariesTab = "pending" | "history";

type PendingSalaryRow = StaffUser & {
  payableThisMonth: number;
  isProRata: boolean;
  activeDays: number;
  paidThisMonth: number;
  remainingSalary: number;
};

export default function Salaries() {
  const [activeTab, setActiveTab] = useState<SalariesTab>("pending");
  const [pendingPage, setPendingPage] = useState(1);
  const [historyPage, setHistoryPage] = useState(1);
  const { data: staffData, isLoading: staffLoading } = useStaff({
    page: pendingPage,
    limit: 10,
    activeOnly: true,
  });
  const staff = staffData?.items ?? [];
  const staffMeta = staffData?.meta;
  const { data: salaryData, isLoading: salariesLoading } = useExpenses({
    category: "SALARY",
    page: historyPage,
    limit: 10,
  });
  const { data: monthSalaryData } = useExpenses({
    category: "SALARY",
    limit: 100,
  });

  const salaryPayouts = salaryData?.items ?? [];
  const salaryMeta = salaryData?.meta;

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const paidByStaff = new Map<string, number>();
  for (const e of monthSalaryData?.items ?? []) {
    if (e.staffUserId && new Date(e.paidAt) >= monthStart) {
      paidByStaff.set(
        e.staffUserId,
        (paidByStaff.get(e.staffUserId) ?? 0) + e.amountInr
      );
    }
  }

  const pendingSalaries: PendingSalaryRow[] = staff
    .filter((u) => u.role !== "OWNER" && u.isActive && u.salaryInr > 0)
    .map((u) => {
      const info = getPayableSalaryInfo(u.salaryInr, u.createdAt, now);
      const paidThisMonth = paidByStaff.get(u.id) ?? 0;
      const remainingSalary = Math.max(0, info.payable - paidThisMonth);
      return {
        ...u,
        payableThisMonth: info.payable,
        isProRata: info.isProRata,
        activeDays: info.activeDays,
        paidThisMonth,
        remainingSalary,
      };
    })
    .filter((u) => u.remainingSalary > 0);

  const pendingColumns: Column<PendingSalaryRow>[] = [
    {
      key: "name",
      header: "Staff Member",
      render: (u) => (
        <div>
          <p className="font-medium">{u.name}</p>
          <p className="text-xs text-muted-foreground">{u.role}</p>
        </div>
      ),
    },
    {
      key: "salary",
      header: "Paid / Payable",
      render: (u) => (
        <div>
          <span className="text-xs">
            ₹{u.paidThisMonth.toLocaleString("en-IN")} / ₹
            {u.payableThisMonth.toLocaleString("en-IN")}
          </span>
          {u.isProRata && (
            <p className="text-[11px] text-muted-foreground">
              Pro-rata ({u.activeDays}d of ₹
              {u.salaryInr.toLocaleString("en-IN")})
            </p>
          )}
        </div>
      ),
    },
    {
      key: "remaining",
      header: "Remaining",
      render: (u) => (
        <span className="font-semibold text-amber-500">
          ₹{u.remainingSalary.toLocaleString("en-IN")}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (u) => (
        <StatusBadge status={u.paidThisMonth > 0 ? "PARTIAL" : "UNPAID"} />
      ),
    },
    {
      key: "action",
      header: "",
      className: "text-right",
      render: (u) => (
        <ExpenseFormDialog
          dialogTitle={`Pay Salary — ${u.name}`}
          initialValues={{
            title: `${u.name} Salary`,
            category: "SALARY",
            amountInr: u.remainingSalary,
            staffUserId: u.id,
          }}
          trigger={
            <Button size="xs" variant="outline">
              Pay Salary
            </Button>
          }
        />
      ),
    },
  ];

  const historyColumns: Column<Expense>[] = [
    {
      key: "title",
      header: "Staff / Payout",
      render: (e) => (
        <div>
          <p className="font-medium">{e.title}</p>
          {e.notes && (
            <p className="text-xs text-muted-foreground">{e.notes}</p>
          )}
        </div>
      ),
    },
    {
      key: "mode",
      header: "Mode",
      render: (e) => <Badge variant="outline">{e.mode}</Badge>,
    },
    {
      key: "amount",
      header: "Amount",
      render: (e) => (
        <span className="font-semibold">
          ₹{e.amountInr.toLocaleString("en-IN")}
        </span>
      ),
    },
    {
      key: "paidAt",
      header: "Paid On",
      render: (e) => (
        <span className="text-muted-foreground">
          {new Date(e.paidAt).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })}
        </span>
      ),
    },
    {
      key: "slip",
      header: "",
      className: "text-right",
      render: (e) => <SalarySlipDialog payout={e} />,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Salaries"
        description="Track monthly staff salaries, pay full or partial payouts, and generate salary slips."
      />

      <UnderlineTabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: "pending", label: "Pending Salaries" },
          { id: "history", label: "Salary History" },
        ]}
      />

      {activeTab === "pending" ? (
        <DataTable
          columns={pendingColumns}
          data={pendingSalaries}
          getRowKey={(u) => u.id}
          isLoading={staffLoading}
          emptyMessage="All staff salaries for this month are paid!"
          pagination={
            staffMeta
              ? {
                  page: staffMeta.page,
                  totalPages: staffMeta.totalPages,
                  total: staffMeta.total,
                  pageSize: staffMeta.limit,
                  onPageChange: setPendingPage,
                }
              : undefined
          }
        />
      ) : (
        <DataTable
          columns={historyColumns}
          data={salaryPayouts}
          getRowKey={(e) => e.id}
          isLoading={salariesLoading}
          emptyMessage="No salary payouts recorded yet."
          pagination={
            salaryMeta
              ? {
                  page: salaryMeta.page,
                  totalPages: salaryMeta.totalPages,
                  total: salaryMeta.total,
                  pageSize: salaryMeta.limit,
                  onPageChange: setHistoryPage,
                }
              : undefined
          }
        />
      )}
    </div>
  );
}
