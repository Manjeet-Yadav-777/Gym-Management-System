import { useState } from "react";
import { Download, IndianRupee, Wallet } from "lucide-react";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { UnderlineTabs } from "@/components/shared/UnderlineTabs";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LogSaasPaymentDialog } from "@/features/admin/components/LogSaasPaymentDialog";
import { SaasInvoiceDialog } from "@/features/admin/components/SaasInvoiceDialog";
import {
  useAdminOverview,
  useAdminTenants,
  useSaasPayments,
} from "@/features/admin/hooks/useAdmin";
import type { AdminTenantRow, SaasPaymentRecord } from "@/features/admin/types";
import { downloadCsv } from "@/lib/exportUtils";
import { getRenewalWhatsAppUrl } from "@/lib/whatsapp";

type SaasPaymentsTab = "pending" | "history";

export default function AdminPayments() {
  const [activeTab, setActiveTab] = useState<SaasPaymentsTab>("pending");
  const [pendingPage, setPendingPage] = useState(1);
  const [historyPage, setHistoryPage] = useState(1);
  const { data: overview } = useAdminOverview();
  const { data: pendingTenantsData, isLoading: pendingLoading } =
    useAdminTenants({
      page: pendingPage,
      limit: 10,
      pendingOnly: true,
    });
  const { data: paymentsData, isLoading: paymentsLoading } = useSaasPayments(
    historyPage,
    10,
  );

  const pendingTenants = pendingTenantsData?.items ?? [];
  const pendingMeta = pendingTenantsData?.meta;
  const payments = paymentsData?.items ?? [];
  const meta = paymentsData?.meta;

  const handleExport = () => {
    downloadCsv(
      "saas-payment-history.csv",
      ["Invoice", "Gym", "Owner", "Plan", "Mode", "Amount (INR)", "Date"],
      payments.map((p) => [
        p.invoiceNo,
        p.gymName,
        p.ownerName,
        p.planName,
        p.mode,
        p.amountInr,
        new Date(p.paidAt).toLocaleDateString("en-IN"),
      ]),
    );
  };

  const pendingColumns: Column<AdminTenantRow>[] = [
    {
      key: "name",
      header: "Gym Workspace",
      render: (t) => (
        <div>
          <p className="font-medium">{t.name}</p>
          <p className="text-xs text-muted-foreground">
            {t.ownerName} • {t.ownerEmail}
          </p>
        </div>
      ),
    },
    {
      key: "plan",
      header: "Plan",
      render: (t) => <Badge variant="outline">{t.planTier}</Badge>,
    },
    {
      key: "billed",
      header: "Paid / Billed",
      render: (t) => (
        <span className="text-xs">
          ₹{t.paidAmountInr.toLocaleString("en-IN")} / ₹
          {t.totalBilledInr.toLocaleString("en-IN")}
        </span>
      ),
    },
    {
      key: "due",
      header: "Balance Due",
      render: (t) => (
        <span className="font-semibold text-amber-500">
          ₹{(t.totalBilledInr - t.paidAmountInr).toLocaleString("en-IN")}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (t) => <StatusBadge status={t.paymentStatus} />,
    },
    {
      key: "action",
      header: "",
      className: "text-right",
      render: (t) => {
        const due = Math.max(0, t.totalBilledInr - t.paidAmountInr);
        return (
          <div className="flex items-center justify-end gap-1.5">
            <LogSaasPaymentDialog tenant={t} />
            {t.phone && (
              <a
                href={getRenewalWhatsAppUrl(
                  t.phone,
                  t.name,
                  t.nextBillingDate,
                  due,
                )}
                target="_blank"
                rel="noreferrer"
                title="Send WhatsApp SaaS reminder"
              >
                <Button variant="ghost" size="icon-sm" type="button">
                  <WhatsAppIcon className="size-4 text-[#25D366]" />
                </Button>
              </a>
            )}
          </div>
        );
      },
    },
  ];

  const historyColumns: Column<SaasPaymentRecord>[] = [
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
      key: "gym",
      header: "Gym Workspace",
      render: (p) => (
        <div>
          <p className="font-medium">{p.gymName}</p>
          <p className="text-xs text-muted-foreground">{p.ownerName}</p>
        </div>
      ),
    },
    {
      key: "plan",
      header: "Plan",
      render: (p) => <span>{p.planName}</span>,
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
        <span className="font-semibold">
          ₹{p.amountInr.toLocaleString("en-IN")}
        </span>
      ),
    },
    {
      key: "paidAt",
      header: "Date",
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
      key: "invoice",
      header: "",
      className: "text-right",
      render: (p) => <SaasInvoiceDialog payment={p} />,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments"
        description="Track gym subscription bills, log partial/full payments, and issue SaaS invoices."
        action={
          payments.length > 0 ? (
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="size-3.5" />
              Export CSV
            </Button>
          ) : undefined
        }
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard
          title="Total SaaS Collected"
          value={`₹${(overview?.stats.totalSaasCollectedInr ?? 0).toLocaleString("en-IN")}`}
          icon={IndianRupee}
          tone="success"
        />
        <StatCard
          title="Pending SaaS Dues"
          value={`₹${(overview?.stats.pendingSaasDuesInr ?? 0).toLocaleString("en-IN")}`}
          icon={Wallet}
          tone="danger"
        />
      </div>

      <UnderlineTabs<SaasPaymentsTab>
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: "pending", label: "Pending Bills" },
          { id: "history", label: "Payment History" },
        ]}
      />

      {activeTab === "pending" ? (
        <DataTable
          columns={pendingColumns}
          data={pendingTenants}
          getRowKey={(t) => t.id}
          isLoading={pendingLoading}
          emptyMessage="All gym SaaS bills are fully paid!"
          pagination={
            pendingMeta
              ? {
                  page: pendingMeta.page,
                  totalPages: pendingMeta.totalPages,
                  total: pendingMeta.total,
                  pageSize: pendingMeta.limit,
                  onPageChange: setPendingPage,
                }
              : undefined
          }
        />
      ) : (
        <DataTable
          columns={historyColumns}
          data={payments}
          getRowKey={(p) => p.id}
          isLoading={paymentsLoading}
          emptyMessage="No SaaS payments recorded yet."
          pagination={
            meta
              ? {
                  page: meta.page,
                  totalPages: meta.totalPages,
                  total: meta.total,
                  pageSize: meta.limit,
                  onPageChange: setHistoryPage,
                }
              : undefined
          }
        />
      )}
    </div>
  );
}
