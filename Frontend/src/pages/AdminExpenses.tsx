import { useState } from "react";
import { Download, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { PageHeader } from "@/components/shared/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PlatformExpenseDialog } from "@/features/admin/components/PlatformExpenseDialog";
import {
  useAdminExpenses,
  useDeletePlatformExpense,
} from "@/features/admin/hooks/useAdmin";
import type { PlatformExpense } from "@/features/admin/types";
import { downloadCsv } from "@/lib/exportUtils";

const CATEGORY_LABELS: Record<string, string> = {
  UTILITIES: "Cloud / Utilities",
  MAINTENANCE: "Maintenance",
  RENT: "Office / Infra",
  OTHER: "Marketing / Other",
};

export default function AdminExpenses() {
  const [page, setPage] = useState(1);
  const [category, setCategory] = useState("");
  const { data, isLoading } = useAdminExpenses({
    page,
    limit: 10,
    category: category || undefined,
  });
  const { trigger: deleteExpense, isMutating: isDeleting } =
    useDeletePlatformExpense();

  const expenses = data?.items ?? [];
  const meta = data?.meta;

  const columns: Column<PlatformExpense>[] = [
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
      render: (e) => (
        <Badge variant="outline">
          {CATEGORY_LABELS[e.category] ?? e.category}
        </Badge>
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
        <span className="font-semibold text-rose-500">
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
          description={`This will remove this ₹${e.amountInr.toLocaleString("en-IN")} platform expense and update your SaaS Profit & Loss.`}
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
      "platform-expenses.csv",
      ["Title", "Category", "Mode", "Amount (INR)", "Notes", "Date"],
      expenses.map((e) => [
        e.title,
        CATEGORY_LABELS[e.category] ?? e.category,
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
        description="Track server, cloud, marketing, and operational costs for your SaaS platform."
        action={
          <div className="flex flex-wrap items-center gap-2">
            {expenses.length > 0 && (
              <Button variant="outline" size="sm" onClick={handleExport}>
                <Download className="size-3.5" />
                Export CSV
              </Button>
            )}
            <PlatformExpenseDialog />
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
          <option value="UTILITIES">Cloud / Utilities</option>
          <option value="MAINTENANCE">Maintenance</option>
          <option value="RENT">Office / Infra</option>
          <option value="OTHER">Marketing / Other</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        data={expenses}
        getRowKey={(e) => e.id}
        isLoading={isLoading}
        emptyMessage="No platform expenses recorded yet."
        renderMobileCard={(e) => (
          <div>
            <div className="flex items-start justify-between gap-3 border-b border-border/60 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate font-medium">{e.title}</p>
                {e.notes && (
                  <p className="truncate text-xs text-muted-foreground">
                    {e.notes}
                  </p>
                )}
              </div>
              <span className="shrink-0 text-sm font-semibold text-rose-500">
                ₹{e.amountInr.toLocaleString("en-IN")}
              </span>
            </div>

            <div className="divide-y divide-border/50 px-4 text-xs">
              <div className="flex items-center justify-between gap-4 py-2.5">
                <span className="text-muted-foreground">Category</span>
                <Badge variant="outline">
                  {CATEGORY_LABELS[e.category] ?? e.category}
                </Badge>
              </div>
              <div className="flex items-center justify-between gap-4 py-2.5">
                <span className="text-muted-foreground">Mode</span>
                <Badge variant="outline">{e.mode}</Badge>
              </div>
              <div className="flex items-center justify-between gap-4 py-2.5">
                <span className="text-muted-foreground">Date</span>
                <span className="font-medium">
                  {new Date(e.paidAt).toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end border-t border-border/60 bg-muted/20 px-4 py-2">
              <ConfirmDialog
                title={`Delete "${e.title}"?`}
                description={`This will remove this ₹${e.amountInr.toLocaleString("en-IN")} platform expense and update your SaaS Profit & Loss.`}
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
            </div>
          </div>
        )}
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
