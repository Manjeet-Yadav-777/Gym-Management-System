import { Download } from "lucide-react"
import { PageHeader } from "@/components/shared/PageHeader"
import { Button } from "@/components/ui/button"
import { MemberFormDialog } from "@/features/members/components/MemberFormDialog"
import { MembersTable } from "@/features/members/components/MembersTable"
import { useMembers } from "@/features/members/hooks/useMembers"
import { downloadCsv } from "@/lib/exportUtils"

export default function Members() {
  const { data } = useMembers({ limit: 100 })
  const members = data?.items ?? []

  const handleExport = () => {
    downloadCsv(
      "gym-members.csv",
      [
        "Name",
        "Phone",
        "Email",
        "Status",
        "Payment Status",
        "Total Fee",
        "Paid",
        "Due",
        "QR Code",
      ],
      members.map((m) => [
        m.fullName,
        m.phone,
        m.email ?? "",
        m.status,
        m.paymentStatus,
        m.totalFeeInr,
        m.paidAmountInr,
        Math.max(0, m.totalFeeInr - m.paidAmountInr),
        m.qrCode ?? "",
      ])
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Members"
        description="Manage gym members, subscriptions, and QR passes."
        action={
          <div className="flex items-center gap-2">
            {members.length > 0 && (
              <Button variant="outline" size="sm" onClick={handleExport}>
                <Download className="size-3.5" />
                Export CSV
              </Button>
            )}
            <MemberFormDialog />
          </div>
        }
      />
      <MembersTable />
    </div>
  )
}
