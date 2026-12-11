import { useState } from "react"
import { MessageCircle, QrCode, Search, Trash2 } from "lucide-react"
import { DataTable, type Column } from "@/components/shared/DataTable"
import { StatusBadge } from "@/components/shared/StatusBadge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { RenewMemberDialog } from "@/features/payments/components/RenewMemberDialog"
import { useDebounce } from "@/hooks/useDebounce"
import { getRenewalWhatsAppUrl } from "@/lib/whatsapp"
import { useDeleteMember, useMembers } from "../hooks/useMembers"
import type { Member } from "../types"

function formatDate(iso: string | null) {
  if (!iso) return "—"
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
}

function getInitials(name: string) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join("")
}

export function MembersTable() {
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState("")
  const [page, setPage] = useState(1)
  const debouncedSearch = useDebounce(search, 300)
  const { data, isLoading } = useMembers({
    search: debouncedSearch.trim() || undefined,
    status: status || undefined,
    page,
    limit: 10,
  })
  const members = data?.items ?? []
  const meta = data?.meta
  const { trigger: deleteMember, isMutating: isDeleting } = useDeleteMember()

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
    {
      key: "qrCode",
      header: "QR Pass",
      render: (m) => (
        <span className="inline-flex items-center gap-1.5 rounded-md border bg-muted/40 px-2 py-0.5 font-mono text-xs">
          <QrCode className="size-3 text-muted-foreground" />
          {m.qrCode ?? "—"}
        </span>
      ),
    },
    {
      key: "fee",
      header: "Fee / Balance",
      render: (m) => {
        const due = Math.max(0, m.totalFeeInr - m.paidAmountInr)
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
        )
      },
    },
    {
      key: "expiryDate",
      header: "Expiry",
      render: (m) => (
        <span className="text-muted-foreground">{formatDate(m.expiryDate)}</span>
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
          <RenewMemberDialog member={m} />
          <a
            href={getRenewalWhatsAppUrl(m.phone, m.fullName, m.expiryDate)}
            target="_blank"
            rel="noreferrer"
            title="Send WhatsApp reminder"
          >
            <Button variant="ghost" size="icon-sm" type="button">
              <MessageCircle className="size-4 text-emerald-500" />
            </Button>
          </a>
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={isDeleting}
            onClick={() => deleteMember(m.id)}
            aria-label="Delete member"
          >
            <Trash2 className="size-4 text-muted-foreground hover:text-destructive" />
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border bg-card p-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute top-2 left-2.5 size-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search member by name or phone..."
            className="pl-8"
          />
        </div>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value)
            setPage(1)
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
  )
}
