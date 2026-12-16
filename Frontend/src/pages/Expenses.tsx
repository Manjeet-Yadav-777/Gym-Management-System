import { useState } from "react";
import { Download, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { PageHeader } from "@/components/shared/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExpenseFormDialog } from "@/features/expenses/components/ExpenseFormDialog";
import {
  useDeleteExpense,
  useExpenses,
} from "@/features/expenses/hooks/useExpenses";
import type { Expense } from "@/features/expenses/types";
import { downloadCsv } from "@/lib/exportUtils";

export default function Expenses() {
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const { data, isLoading } = useExpenses({
    category: category || undefined,
    page,
    limit: 10,
  });
  const { trigger: deleteExpense, isMutating: isDeleting } = useDeleteExpense();

  const expenses = (data?.items ?? []).filter((e) => e.category !== "SALARY");
  const meta = data?.meta;

  const columns: Column<Expense>[] = [
    {
      key: "title",
      header: "Expense",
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
      key: "category",
      header: "Category",
      render: (e) => <Badge variant="outline">{e.category}</Badge>,
    },
    {
      key: "mode",
      header: "Mode",
      render: (e) => <span className="text-xs">{e.mode}</span>,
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
      header: "Date",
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
      key: "actions",
      header: "",
      className: "text-right",
      render: (e) => (
        <ConfirmDialog
          title={`Delete "${e.title}"?`}
          description={`This will permanently remove this ₹${e.amountInr.toLocaleString("en-IN")} expense and update your Profit & Loss totals.`}
          confirmLabel="Delete Expense"
          variant="danger"
          isLoading={isDeleting}
          onConfirm={() => deleteExpense(e.id)}
          trigger={
            <Button
              variant="ghost"
              size="icon-sm"
              disabled={isDeleting}
              aria-label="Delete expense"
            >
              <Trash2 className="size-4 text-muted-foreground hover:text-destructive" />
            </Button>
          }
        />
      ),
    },
  ];

  const handleExport = () => {
    downloadCsv(
      "other-expenses.csv",
      ["Title", "Category", "Mode", "Amount (INR)", "Notes", "Date"],
      expenses.map((e) => [
        e.title,
        e.category,
        e.mode,
        e.amountInr,
        e.notes ?? "",
        new Date(e.paidAt).toLocaleDateString("en-IN"),
      ])
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Other Expenses"
        description="Track gym rent, electricity, water, maintenance, and other operational costs."
        action={
          <div className="flex items-center gap-2">
            {expenses.length > 0 && (
              <Button variant="outline" size="sm" onClick={handleExport}>
                <Download className="size-3.5" />
                Export CSV
              </Button>
            )}
            <ExpenseFormDialog />
          </div>
        }
      />

      <div className="flex justify-end">
        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
          className="h-9 rounded-md border border-input bg-transparent px-3 text-sm outline-none dark:bg-input/30"
        >
          <option value="">All Categories</option>
          <option value="RENT">Rent</option>
          <option value="UTILITIES">Utilities</option>
          <option value="MAINTENANCE">Maintenance</option>
          <option value="OTHER">Other</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        data={expenses}
        getRowKey={(e) => e.id}
        isLoading={isLoading}
        emptyMessage="No expenses recorded yet."
        pagination={
          meta
            ? {
                page: meta.page,
                totalPages: meta.totalPages,
                total: meta.total,
                pageSize: meta.limit,
                onPageChange: setPage,
              }
            : undefined
        }
      />
    </div>
  );
}
