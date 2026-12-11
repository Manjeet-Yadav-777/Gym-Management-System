import { useState } from "react"
import { Plus } from "lucide-react"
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
import { usePlans } from "@/features/plans/hooks/usePlans"
import { yupValidate } from "@/lib/yupAdapter"
import { useCreateMember } from "../hooks/useMembers"
import type { CreateMemberInput } from "../types"

const memberSchema = yup.object({
  fullName: yup
    .string()
    .min(2, "Minimum 2 characters")
    .required("Full name is required"),
  phone: yup
    .string()
    .matches(/^\d{10,15}$/, "Enter a valid 10-digit phone number")
    .required("Phone number is required"),
  email: yup.string().email("Enter a valid email").optional(),
  planId: yup.string().optional(),
  totalFeeInr: yup
    .number()
    .transform((v, orig) => (orig === "" || orig === undefined ? undefined : v))
    .min(0, "Cannot be negative")
    .optional(),
  notes: yup.string().optional(),
})

const validate = yupValidate<CreateMemberInput>(memberSchema)

export function MemberFormDialog() {
  const [open, setOpen] = useState(false)
  const { data: plans = [] } = usePlans()
  const { trigger, isMutating, error } = useCreateMember()

  const planOptions = plans.map((p) => ({
    value: p.id,
    label: `${p.name} (₹${p.priceInr} / ${p.durationDays}d)`,
  }))

  const onSubmit = async (values: CreateMemberInput) => {
    try {
      await trigger({
        ...values,
        totalFeeInr:
          values.totalFeeInr !== undefined && String(values.totalFeeInr) !== ""
            ? Number(values.totalFeeInr)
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
          <Button>
            <Plus className="size-4" />
            Add Member
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader className="border-b pb-4">
          <DialogTitle>Add New Member</DialogTitle>
          <DialogDescription>
            Register member with plan & fee. Log payments from Payments page.
          </DialogDescription>
        </DialogHeader>

        <FormErrorAlert error={error} />

        <Form<CreateMemberInput>
          onSubmit={onSubmit}
          validate={validate}
          render={({ handleSubmit }) => (
            <form onSubmit={handleSubmit} className="space-y-4">
              <FormInput
                name="fullName"
                label="Full Name"
                placeholder="Rahul Sharma"
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormInput
                  name="phone"
                  label="Phone"
                  placeholder="9876543210"
                />
                <FormInput
                  name="email"
                  label="Email (Optional)"
                  type="email"
                  placeholder="rahul@gmail.com"
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormSelect
                  name="planId"
                  label="Membership Plan"
                  options={planOptions}
                  placeholder="Select a plan"
                />
                <FormInput
                  name="totalFeeInr"
                  label="Fee (INR)"
                  type="number"
                  placeholder="Auto from plan"
                />
              </div>
              <FormInput
                name="notes"
                label="Notes (Optional)"
                placeholder="Morning batch / weight loss goal"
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
                  {isMutating ? "Adding member..." : "Add Member"}
                </Button>
              </div>
            </form>
          )}
        />
      </DialogContent>
    </Dialog>
  )
}
