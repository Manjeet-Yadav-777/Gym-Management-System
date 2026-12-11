import { PageHeader } from "@/components/shared/PageHeader"
import { MemberFormDialog } from "@/features/members/components/MemberFormDialog"
import { MembersTable } from "@/features/members/components/MembersTable"

export default function Members() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Members"
        description="Manage gym members, subscriptions, and QR passes."
        action={<MemberFormDialog />}
      />
      <MembersTable />
    </div>
  )
}
