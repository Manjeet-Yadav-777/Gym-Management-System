import { Download, Upload } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/features/auth/hooks/useAuth";
import { MemberFormDialog } from "@/features/members/components/MemberFormDialog";
import { MembersTable } from "@/features/members/components/MembersTable";
import { useMembers } from "@/features/members/hooks/useMembers";
import { downloadCsv } from "@/lib/exportUtils";

export default function Members() {
  const navigate = useNavigate();
  const { data: currentUser } = useCurrentUser();
  const { data } = useMembers({ limit: 100 });
  const members = data?.items ?? [];
  const canBulkUpload =
    currentUser?.user.role === "OWNER" || currentUser?.user.role === "MANAGER";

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
    );
  };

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
            {canBulkUpload && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/members/bulk-upload")}
              >
                <Upload className="size-3.5" />
                Bulk Upload CSV
              </Button>
            )}
            <MemberFormDialog />
          </div>
        }
      />
      <MembersTable />
    </div>
  );
}
