import { useState } from "react";
import { Pencil, Search, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCurrentUser } from "@/features/auth/hooks/useAuth";
import { useDebounce } from "@/hooks/useDebounce";
import { useDeleteMember, useMembers } from "../hooks/useMembers";
import type { Member } from "../types";
import { MemberFormDialog } from "./MemberFormDialog";
import { MemberIdCardDialog } from "./MemberIdCardDialog";

function formatDate(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getInitials(name: string) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join("");
}

export function MembersTable() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 300);
  const { data, isLoading } = useMembers({
    search: debouncedSearch.trim() || undefined,
    status: status || undefined,
    page,
    limit: 10,
  });
  const members = data?.items ?? [];
  const meta = data?.meta;
  const { data: me } = useCurrentUser();
  const showIdCards = me?.tenant?.features?.idCards !== false;
  const { trigger: deleteMember, isMutating: isDeleting } = useDeleteMember();

  const columns: Column<Member>[] = [
    {
      key: "fullName",
      header: "Member",
      render: (m) => (
        <div className="flex items-center gap-3">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
            {getInitials(m.fullName)}
          </div>
          <div>
            <p className="font-medium">{m.fullName}</p>
            <p className="text-xs text-muted-foreground">{m.phone}</p>
          </div>
        </div>
      ),
    },
    ...(showIdCards
      ? [
          {
            key: "qrCode",
            header: "ID Card",
            render: (m: Member) => <MemberIdCardDialog member={m} />,
          },
        ]
      : []),
    {
      key: "fee",
      header: "Fee / Balance",
      render: (m) => {
        const due = Math.max(0, m.totalFeeInr - m.paidAmountInr);
        return (
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium">
                ₹{m.paidAmountInr.toLocaleString("en-IN")} / ₹
                {m.totalFeeInr.toLocaleString("en-IN")}
              </span>
              <StatusBadge status={m.paymentStatus} />
            </div>
            {due > 0 && (
              <p className="text-[11px] text-muted-foreground">
                Due: ₹{due.toLocaleString("en-IN")}
              </p>
            )}
          </div>
        );
      },
    },
    {
      key: "expiryDate",
      header: "Expiry",
      render: (m) => (
        <span className="text-muted-foreground">
          {formatDate(m.expiryDate)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (m) => <StatusBadge status={m.status} />,
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (m) => (
        <div className="flex items-center justify-end gap-1.5">
          <MemberFormDialog
            member={m}
            trigger={
              <Button variant="ghost" size="icon-sm" aria-label="Edit member">
                <Pencil className="size-4 text-muted-foreground" />
              </Button>
            }
          />
          <ConfirmDialog
            title={`Delete ${m.fullName}?`}
            description={
              m.totalFeeInr - m.paidAmountInr > 0
                ? `Warning: ₹${(m.totalFeeInr - m.paidAmountInr).toLocaleString("en-IN")} balance is still due for ${m.fullName}. Deleting removes their profile, though past paid receipts stay in Profit & Loss.`
                : "This will remove the member profile. Their past payments, invoices, and Profit & Loss records will remain preserved."
            }
            confirmLabel="Delete Member"
            variant="danger"
            isLoading={isDeleting}
            onConfirm={() => deleteMember(m.id)}
            trigger={
              <Button
                variant="ghost"
                size="icon-sm"
                disabled={isDeleting}
                aria-label="Delete member"
              >
                <Trash2 className="size-4 text-muted-foreground hover:text-destructive" />
              </Button>
            }
          />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border bg-card p-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute top-2 left-2.5 size-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search member by name or phone..."
            className="pl-8"
          />
        </div>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="h-8 rounded-lg border border-input bg-transparent px-3 text-sm outline-none dark:bg-input/30"
        >
          <option value="">All Status</option>
          <option value="ACTIVE">Active</option>
          <option value="EXPIRED">Expired</option>
          <option value="FROZEN">Frozen</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        data={members}
        getRowKey={(m) => m.id}
        isLoading={isLoading}
        emptyMessage="No members found. Click 'Add Member' to onboard your first member."
        renderMobileCard={(m) => {
          const due = Math.max(0, m.totalFeeInr - m.paidAmountInr);
          return (
            <div>
              <div className="flex items-start justify-between gap-3 border-b border-border/60 px-4 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                    {getInitials(m.fullName)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-medium">{m.fullName}</p>
                    <p className="text-xs text-muted-foreground">{m.phone}</p>
                  </div>
                </div>
                <div className="shrink-0 pt-0.5">
                  <StatusBadge status={m.status} />
                </div>
              </div>

              <div className="divide-y divide-border/50 px-4 text-xs">
                <div className="flex items-center justify-between gap-4 py-2.5">
                  <span className="text-muted-foreground">Fee Paid</span>
                  <span className="font-medium">
                    ₹{m.paidAmountInr.toLocaleString("en-IN")} / ₹
                    {m.totalFeeInr.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4 py-2.5">
                  <span className="text-muted-foreground">Payment</span>
                  <div className="flex items-center gap-2">
                    {due > 0 && (
                      <span className="font-medium text-amber-500">
                        Due ₹{due.toLocaleString("en-IN")}
                      </span>
                    )}
                    <StatusBadge status={m.paymentStatus} />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-4 py-2.5">
                  <span className="text-muted-foreground">Expiry</span>
                  <span className="font-medium">
                    {formatDate(m.expiryDate)}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-border/60 bg-muted/20 px-4 py-2.5">
                {showIdCards ? <MemberIdCardDialog member={m} /> : <span />}
                <div className="flex items-center gap-1">
                  <MemberFormDialog
                    member={m}
                    trigger={
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Edit member"
                      >
                        <Pencil className="size-4 text-muted-foreground" />
                      </Button>
                    }
                  />
                  <ConfirmDialog
                    title={`Delete ${m.fullName}?`}
                    description={
                      due > 0
                        ? `Warning: ₹${due.toLocaleString("en-IN")} balance is still due for ${m.fullName}. Deleting removes their profile, though past paid receipts stay in Profit & Loss.`
                        : "This will remove the member profile. Their past payments, invoices, and Profit & Loss records will remain preserved."
                    }
                    confirmLabel="Delete Member"
                    variant="danger"
                    isLoading={isDeleting}
                    onConfirm={() => deleteMember(m.id)}
                    trigger={
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        disabled={isDeleting}
                        aria-label="Delete member"
                      >
                        <Trash2 className="size-4 text-muted-foreground hover:text-destructive" />
                      </Button>
                    }
                  />
                </div>
              </div>
            </div>
          );
        }}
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
