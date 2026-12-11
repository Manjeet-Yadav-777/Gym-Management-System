import { useState } from "react"
import { RefreshCw } from "lucide-react"
import { Form } from "react-final-form"
import * as yup from "yup"
import { FormErrorAlert } from "@/components/shared/FormErrorAlert"
import { FormInput } from "@/components/shared/FormInput"
import { FormSelect } from "@/components/shared/FormSelect"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import type { Member } from "@/features/members/types"
import { usePlans } from "@/features/plans/hooks/usePlans"
import { yupValidate } from "@/lib/yupAdapter"
import { useRenewMember } from "../hooks/usePayments"
import type { RenewMemberInput } from "../types"

const schema = yup.object({
  planId: yup.string().required("Select a plan"),
  paymentMode: yup
    .string()
    .oneOf(["UPI", "CASH", "CARD"])
    .required("Payment mode is required"),
  amountPaid: yup
    .number()
    .transform((v, orig) => (orig === "" || orig === undefined ? undefined : v))
    .min(0, "Cannot be negative")
    .optional(),
  notes: yup.string().optional(),
})

const validate = yupValidate<Omit<RenewMemberInput, "memberId">>(schema)

const paymentModeOptions = [
  { value: "UPI", label: "UPI" },
  { value: "CASH", label: "Cash" },
  { value: "CARD", label: "Card" },
]

export function RenewMemberDialog({ member }: { member: Member }) {
  const [open, setOpen] = useState(false)
  const { data: plans = [] } = usePlans()
  const { trigger, isMutating, error } = useRenewMember()

  const planOptions = plans.map((p) => ({
    value: p.id,
    label: `${p.name} (₹${p.priceInr} / ${p.durationDays}d)`,
  }))

  const onSubmit = async (values: Omit<RenewMemberInput, "memberId">) => {
    try {
      await trigger({
        ...values,
        memberId: member.id,
        amountPaid:
          values.amountPaid !== undefined && String(values.amountPaid) !== ""
            ? Number(values.amountPaid)
            : undefined,
      })
      setOpen(false)
    } catch {
      return
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant="outline" size="xs" className="gap-1">
            <RefreshCw className="size-3" />
            Renew
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader className="border-b pb-4">
          <DialogTitle>Renew Membership</DialogTitle>
          <DialogDescription>
            Extend membership for {member.fullName} ({member.phone}).
          </DialogDescription>
        </DialogHeader>

        <FormErrorAlert error={error} />

        <Form<Omit<RenewMemberInput, "memberId">>
          initialValues={{
            planId: member.planId ?? "",
            paymentMode: "UPI",
          }}
          onSubmit={onSubmit}
          validate={validate}
          render={({ handleSubmit }) => (
            <form onSubmit={handleSubmit} className="space-y-4">
              <FormSelect
                name="planId"
                label="Membership Plan"
                options={planOptions}
                placeholder="Select a plan"
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormSelect
                  name="paymentMode"
                  label="Payment Mode"
                  options={paymentModeOptions}
                />
                <FormInput
                  name="amountPaid"
                  label="Amount Paid (INR)"
                  type="number"
                  placeholder="Auto from plan"
                />
              </div>
              <FormInput
                name="notes"
                label="Notes (Optional)"
                placeholder="Renewal payment"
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
                  {isMutating ? "Renewing..." : "Confirm Renewal"}
                </Button>
              </div>
            </form>
          )}
        />
      </DialogContent>
    </Dialog>
  )
}
