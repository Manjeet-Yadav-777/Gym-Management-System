import { useState, type ReactElement } from "react";
import { IndianRupee, Plus } from "lucide-react";
import { Form } from "react-final-form";
import * as yup from "yup";
import { FormErrorAlert } from "@/components/shared/FormErrorAlert";
import { FormInput } from "@/components/shared/FormInput";
import { FormSearchableSelect } from "@/components/shared/FormSearchableSelect";
import { FormSelect } from "@/components/shared/FormSelect";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useMembers } from "@/features/members/hooks/useMembers";
import type { Member } from "@/features/members/types";
import { yupValidate } from "@/lib/yupAdapter";
import { useRecordPayment } from "../hooks/usePayments";
import type { RecordPaymentInput } from "../types";

const schema = yup.object({
  memberId: yup.string().required("Select a member with pending dues"),
  amountInr: yup
    .number()
    .typeError("Enter valid amount")
    .positive("Amount must be > 0")
    .integer("Must be a whole number")
    .required("Amount is required"),
  paymentMode: yup
    .string()
    .oneOf(["UPI", "CASH", "CARD"])
    .required("Payment mode is required"),
  notes: yup.string().optional(),
});

const validate = yupValidate<RecordPaymentInput>(schema);

const paymentModeOptions = [
  { value: "UPI", label: "UPI" },
  { value: "CASH", label: "Cash" },
  { value: "CARD", label: "Card" },
];

type RecordPaymentDialogProps = {
  member?: Member;
  trigger?: ReactElement;
};

export function RecordPaymentDialog({
  member,
  trigger,
}: RecordPaymentDialogProps) {
  const [open, setOpen] = useState(false);
  const [memberSearch, setMemberSearch] = useState("");
  const { data: membersData, isLoading } = useMembers(
    member ? undefined : { search: memberSearch || undefined, limit: 20 }
  );
  const members = membersData?.items ?? [];
  const { trigger: submitPayment, isMutating, error } = useRecordPayment();

  const dueMembers = members.filter((m) => m.totalFeeInr - m.paidAmountInr > 0);

  const memberOptions = dueMembers.map((m) => {
    const due = m.totalFeeInr - m.paidAmountInr;
    return {
      value: m.id,
      label: `${m.fullName} (${m.phone}) — Due ₹${due.toLocaleString("en-IN")}`,
    };
  });

  const prefilledDue = member
    ? Math.max(0, member.totalFeeInr - member.paidAmountInr)
    : undefined;

  const onSubmit = async (values: RecordPaymentInput) => {
    try {
      await submitPayment({
        ...values,
        memberId: member ? member.id : values.memberId,
        amountInr: Number(values.amountInr),
      });
      setOpen(false);
    } catch {
      return;
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          trigger ?? (
            <Button>
              <Plus className="size-4" />
              Record Payment
            </Button>
          )
        }
      />
      <DialogContent>
        <DialogHeader className="border-b pb-4">
          <DialogTitle>
            {member ? `Log Payment — ${member.fullName}` : "Record Payment"}
          </DialogTitle>
          <DialogDescription>
            {member
              ? `Pending due: ₹${(prefilledDue ?? 0).toLocaleString("en-IN")}. Enter full or partial amount.`
              : "Log full or partial payment. Cannot exceed remaining due."}
          </DialogDescription>
        </DialogHeader>

        <FormErrorAlert error={error} />

        <Form<RecordPaymentInput>
          initialValues={{
            memberId: member?.id ?? "",
            amountInr: prefilledDue,
            paymentMode: "UPI",
          }}
          onSubmit={onSubmit}
          validate={validate}
          render={({ handleSubmit }) => (
            <form onSubmit={handleSubmit} className="space-y-4">
              {!member && (
                <FormSearchableSelect
                  name="memberId"
                  label="Member (Pending Dues)"
                  options={memberOptions}
                  placeholder="Search & select member"
                  searchPlaceholder="Type name or phone..."
                  isLoading={isLoading}
                  emptyMessage="No members with pending dues found."
                  onSearchChange={setMemberSearch}
                />
              )}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormInput
                  name="amountInr"
                  label="Amount (INR)"
                  type="number"
                  placeholder="1500"
                />
                <FormSelect
                  name="paymentMode"
                  label="Payment Mode"
                  options={paymentModeOptions}
                />
              </div>
              <FormInput
                name="notes"
                label="Notes (Optional)"
                placeholder="Partial installment / balance fee"
              />
              <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isMutating}>
                  <IndianRupee className="size-3.5" />
                  {isMutating ? "Saving..." : "Save Payment"}
                </Button>
              </div>
            </form>
          )}
        />
      </DialogContent>
    </Dialog>
  );
}
