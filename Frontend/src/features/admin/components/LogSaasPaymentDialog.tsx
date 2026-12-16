import { useState, type ReactElement } from "react";
import { IndianRupee } from "lucide-react";
import { Form } from "react-final-form";
import * as yup from "yup";
import { FormErrorAlert } from "@/components/shared/FormErrorAlert";
import { FormInput } from "@/components/shared/FormInput";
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
import { yupValidate } from "@/lib/yupAdapter";
import { useRecordSaasPayment } from "../hooks/useAdmin";
import type { AdminTenantRow, RecordSaasPaymentInput } from "../types";

const schema = yup.object({
  amountInr: yup
    .number()
    .typeError("Enter valid amount")
    .positive("Amount must be > 0")
    .integer("Must be whole number")
    .required("Amount is required"),
  paymentMode: yup
    .string()
    .oneOf(["UPI", "CASH", "CARD"])
    .required("Payment mode is required"),
  notes: yup.string().optional(),
});

const validate = yupValidate<Omit<RecordSaasPaymentInput, "tenantId">>(schema);

const modeOptions = [
  { value: "UPI", label: "UPI" },
  { value: "CASH", label: "Cash" },
  { value: "CARD", label: "Card" },
];

export function LogSaasPaymentDialog({
  tenant,
  trigger,
}: {
  tenant: AdminTenantRow;
  trigger?: ReactElement;
}) {
  const [open, setOpen] = useState(false);
  const { trigger: submitPayment, isMutating, error } = useRecordSaasPayment();
  const due = Math.max(0, tenant.totalBilledInr - tenant.paidAmountInr);

  const onSubmit = async (values: Omit<RecordSaasPaymentInput, "tenantId">) => {
    try {
      await submitPayment({
        ...values,
        tenantId: tenant.id,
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
            <Button size="xs" variant="outline">
              Log Payment
            </Button>
          )
        }
      />
      <DialogContent>
        <DialogHeader className="border-b pb-4">
          <DialogTitle>Log SaaS Payment — {tenant.name}</DialogTitle>
          <DialogDescription>
            Pending SaaS due: ₹{due.toLocaleString("en-IN")}. Enter full or
            partial amount.
          </DialogDescription>
        </DialogHeader>

        <FormErrorAlert error={error} />

        <Form<Omit<RecordSaasPaymentInput, "tenantId">>
          key={`${open}-${tenant.id}-${due}`}
          initialValues={{ amountInr: due, paymentMode: "UPI" }}
          onSubmit={onSubmit}
          validate={validate}
          render={({ handleSubmit }) => (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormInput
                  name="amountInr"
                  label="Amount (INR)"
                  type="number"
                  placeholder="1999"
                />
                <FormSelect
                  name="paymentMode"
                  label="Payment Mode"
                  options={modeOptions}
                />
              </div>
              <FormInput
                name="notes"
                label="Notes (Optional)"
                placeholder="Monthly SaaS subscription"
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
