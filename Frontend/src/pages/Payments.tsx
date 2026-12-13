import { useState } from "react";
import {
  Banknote,
  CreditCard,
  Download,
  IndianRupee,
  Smartphone,
} from "lucide-react";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { UnderlineTabs } from "@/components/shared/UnderlineTabs";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useMembers } from "@/features/members/hooks/useMembers";
import type { Member } from "@/features/members/types";
import { InvoiceDialog } from "@/features/payments/components/InvoiceDialog";
import { RecordPaymentDialog } from "@/features/payments/components/RecordPaymentDialog";
import {
  useDashboardStats,
  usePayments,
} from "@/features/payments/hooks/usePayments";
import type { PaymentRecord } from "@/features/payments/types";
import { getRenewalWhatsAppUrl } from "@/lib/whatsapp";
import { downloadCsv } from "@/lib/exportUtils";

type PaymentsTab = "installments" | "history";

export default function Payments() {
  const [activeTab, setActiveTab] = useState<PaymentsTab>("installments");
  const [installmentsPage, setInstallmentsPage] = useState(1);
  const [historyPage, setHistoryPage] = useState(1);
  const { data: stats } = useDashboardStats();
  const { data: membersData, isLoading: membersLoading } = useMembers({
    hasDue: true,
    page: installmentsPage,
    limit: 10,
  });
  const { data: paymentsData, isLoading: paymentsLoading } = usePayments(
    historyPage,
    10,
  );

  const installments = membersData?.items ?? [];
  const membersMeta = membersData?.meta;
  const payments = paymentsData?.items ?? [];
  const paymentsMeta = paymentsData?.meta;

  const installmentColumns: Column<Member>[] = [
    {
      key: "member",
      header: "Member",
      render: (m) => (
        <div>
          <p className="font-medium">{m.fullName}</p>
          <p className="text-xs text-muted-foreground">{m.phone}</p>
        </div>
      ),
    },
    {
      key: "fee",
      header: "Paid / Total",
      render: (m) => (
        <span className="text-xs">
          ₹{m.paidAmountInr.toLocaleString("en-IN")} / ₹
          {m.totalFeeInr.toLocaleString("en-IN")}
        </span>
      ),
    },
    {
      key: "due",
      header: "Balance Due",
      render: (m) => (
        <span className="font-semibold text-amber-500">
          ₹{(m.totalFeeInr - m.paidAmountInr).toLocaleString("en-IN")}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (m) => <StatusBadge status={m.paymentStatus} />,
    },
    {
      key: "nextDue",
      header: "Next Installment",
      render: (m) => (
        <span className="text-xs text-muted-foreground">
          {m.nextDueDate
            ? new Date(m.nextDueDate).toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })
            : "—"}
        </span>
      ),
    },
    {
      key: "action",
      header: "",
      className: "text-right",
      render: (m) => {
        const due = Math.max(0, m.totalFeeInr - m.paidAmountInr);
        return (
          <div className="flex items-center justify-end gap-1.5">
            <RecordPaymentDialog
              member={m}
              trigger={
                <Button size="xs" variant="outline">
                  Log Payment
                </Button>
              }
            />
            <a
              href={getRenewalWhatsAppUrl(
                m.phone,
                m.fullName,
                m.nextDueDate ?? m.expiryDate,
                due,
              )}
              target="_blank"
              rel="noreferrer"
              title="Send WhatsApp fee reminder"
            >
              <Button variant="ghost" size="icon-sm" type="button">
                <WhatsAppIcon className="size-4 text-[#25D366]" />
              </Button>
            </a>
          </div>
        );
      },
    },
  ];

  const paymentColumns: Column<PaymentRecord>[] = [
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
      key: "member",
      header: "Member",
      render: (p) => (
        <div>
          <p className="font-medium">{p.memberName}</p>
          <p className="text-xs text-muted-foreground">{p.memberPhone}</p>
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
      render: (p) => <InvoiceDialog payment={p} />,
    },
  ];

  const handleExport = () => {
    downloadCsv(
      "payment-history.csv",
      ["Invoice", "Member", "Phone", "Plan", "Mode", "Amount (INR)", "Date"],
      payments.map((p) => [
        p.invoiceNo,
        p.memberName,
        p.memberPhone,
        p.planName,
        p.mode,
        p.amountInr,
        new Date(p.paidAt).toLocaleDateString("en-IN"),
      ]),
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments & Installments"
        description="Track pending member installments, log partial/full payments, and view collections."
        action={
          payments.length > 0 ? (
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="size-3.5" />
              Export CSV
            </Button>
          ) : undefined
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="This Month"
          value={`₹${(stats?.monthCollection ?? 0).toLocaleString("en-IN")}`}
          subtitle="Total collected"
          icon={IndianRupee}
          tone="success"
        />
        <StatCard
          title="UPI (This Month)"
          value={`₹${(stats?.paymentSplit.UPI ?? 0).toLocaleString("en-IN")}`}
          icon={Smartphone}
          tone="default"
        />
        <StatCard
          title="Cash (This Month)"
          value={`₹${(stats?.paymentSplit.CASH ?? 0).toLocaleString("en-IN")}`}
          icon={Banknote}
          tone="warning"
        />
        <StatCard
          title="Card (This Month)"
          value={`₹${(stats?.paymentSplit.CARD ?? 0).toLocaleString("en-IN")}`}
          icon={CreditCard}
          tone="default"
        />
      </div>

      <div className="space-y-4">
        <UnderlineTabs<PaymentsTab>
          activeTab={activeTab}
          onChange={setActiveTab}
          tabs={[
            { id: "installments", label: "Pending Installments" },
            { id: "history", label: "Payment History" },
          ]}
        />

        {activeTab === "installments" ? (
          <DataTable
            columns={installmentColumns}
            data={installments}
            getRowKey={(m) => m.id}
            isLoading={membersLoading}
            emptyMessage="All member installments are fully paid!"
            renderMobileCard={(m) => {
              const due = Math.max(0, m.totalFeeInr - m.paidAmountInr);
              return (
                <div>
                  <div className="flex items-start justify-between gap-3 border-b border-border/60 px-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{m.fullName}</p>
                      <p className="text-xs text-muted-foreground">{m.phone}</p>
                    </div>
                    <div className="shrink-0 pt-0.5">
                      <StatusBadge status={m.paymentStatus} />
                    </div>
                  </div>

                  <div className="divide-y divide-border/50 px-4 text-xs">
                    <div className="flex items-center justify-between gap-4 py-2.5">
                      <span className="text-muted-foreground">
                        Paid / Total
                      </span>
                      <span className="font-medium">
                        ₹{m.paidAmountInr.toLocaleString("en-IN")} / ₹
                        {m.totalFeeInr.toLocaleString("en-IN")}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-4 py-2.5">
                      <span className="text-muted-foreground">Balance Due</span>
                      <span className="font-semibold text-amber-500">
                        ₹{due.toLocaleString("en-IN")}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-4 py-2.5">
                      <span className="text-muted-foreground">
                        Next Installment
                      </span>
                      <span className="font-medium">
                        {m.nextDueDate
                          ? new Date(m.nextDueDate).toLocaleDateString(
                              "en-IN",
                              {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              },
                            )
                          : "—"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 border-t border-border/60 bg-muted/20 px-4 py-2.5">
                    <a
                      href={getRenewalWhatsAppUrl(
                        m.phone,
                        m.fullName,
                        m.nextDueDate ?? m.expiryDate,
                        due,
                      )}
                      target="_blank"
                      rel="noreferrer"
                      title="Send WhatsApp fee reminder"
                    >
                      <Button variant="ghost" size="icon-sm" type="button">
                        <WhatsAppIcon className="size-4 text-[#25D366]" />
                      </Button>
                    </a>
                    <RecordPaymentDialog
                      member={m}
                      trigger={
                        <Button size="xs" variant="outline">
                          Log Payment
                        </Button>
                      }
                    />
                  </div>
                </div>
              );
            }}
            pagination={
              membersMeta
                ? {
                    page: membersMeta.page,
                    totalPages: membersMeta.totalPages,
                    total: membersMeta.total,
                    pageSize: membersMeta.limit,
                    onPageChange: setInstallmentsPage,
                  }
                : undefined
            }
          />
        ) : (
          <DataTable
            columns={paymentColumns}
            data={payments}
            getRowKey={(p) => p.id}
            isLoading={paymentsLoading}
            emptyMessage="No payments recorded yet."
            renderMobileCard={(p) => (
              <div>
                <div className="flex items-start justify-between gap-3 border-b border-border/60 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{p.memberName}</p>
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
                    <span className="text-muted-foreground">Plan</span>
                    <span className="font-medium">{p.planName}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-2.5">
                    <span className="text-muted-foreground">Mode</span>
                    <Badge variant="outline">{p.mode}</Badge>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-2.5">
                    <span className="text-muted-foreground">Date</span>
                    <span className="font-medium">
                      {new Date(p.paidAt).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-end border-t border-border/60 bg-muted/20 px-4 py-2.5">
                  <InvoiceDialog payment={p} />
                </div>
              </div>
            )}
            pagination={
              paymentsMeta
                ? {
                    page: paymentsMeta.page,
                    totalPages: paymentsMeta.totalPages,
                    total: paymentsMeta.total,
                    pageSize: paymentsMeta.limit,
                    onPageChange: setHistoryPage,
                  }
                : undefined
            }
          />
        )}
      </div>
    </div>
  );
}
