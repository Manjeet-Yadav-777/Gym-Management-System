import { useState } from "react";
import { Plus } from "lucide-react";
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
import { useCreateSaasPlan } from "../hooks/useAdmin";
import type { CreateSaasPlanInput } from "../types";

const schema = yup.object({
  name: yup.string().min(2, "Minimum 2 characters").required("Required"),
  billingType: yup.string().oneOf(["FIXED", "PER_MEMBER"]).required("Required"),
  priceInr: yup
    .number()
    .typeError("Enter valid amount")
    .min(0, "Cannot be negative")
    .integer("Must be whole number")
    .required("Required"),
  durationDays: yup
    .number()
    .typeError("Enter valid days")
    .positive("Must be > 0")
    .integer("Must be whole number")
    .required("Required"),
  maxMembers: yup
    .number()
    .transform((v, orig) => (orig === "" || orig === undefined ? undefined : v))
    .positive("Must be > 0")
    .integer("Must be whole number")
    .optional(),
  description: yup.string().optional(),
});

const validate = yupValidate<CreateSaasPlanInput>(schema);

const billingTypeOptions = [
  { value: "FIXED", label: "Fixed Monthly Price" },
  { value: "PER_MEMBER", label: "Per User (Members + Staff)" },
];

export function CreateSaasPlanDialog() {
  const [open, setOpen] = useState(false);
  const { trigger, isMutating, error } = useCreateSaasPlan();

  const onSubmit = async (values: CreateSaasPlanInput) => {
    try {
      await trigger({
        ...values,
        priceInr: Number(values.priceInr),
        durationDays: Number(values.durationDays),
        maxMembers:
          values.maxMembers !== undefined && String(values.maxMembers) !== ""
            ? Number(values.maxMembers)
            : undefined,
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
          <Button>
            <Plus className="size-4" />
            Create SaaS Plan
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader className="border-b pb-4">
          <DialogTitle>Create Custom SaaS Plan</DialogTitle>
          <DialogDescription>
            Choose Fixed Monthly pricing or Per-User (Members + Staff) billing.
          </DialogDescription>
        </DialogHeader>

        <FormErrorAlert error={error} />

        <Form<CreateSaasPlanInput>
          initialValues={{ billingType: "FIXED", durationDays: 30 }}
          onSubmit={onSubmit}
          validate={validate}
          render={({ handleSubmit, values }) => {
            const isPerMember = values.billingType === "PER_MEMBER";
            return (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormInput
                    name="name"
                    label="Plan Name"
                    placeholder={
                      isPerMember ? "Per-Member Scale" : "Pro Gym Plan"
                    }
                  />
                  <FormSelect
                    name="billingType"
                    label="Billing Model"
                    options={billingTypeOptions}
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <FormInput
                    name="priceInr"
                    label={
                      isPerMember ? "Charge / User (₹)" : "Monthly Price (₹)"
                    }
                    type="number"
                    placeholder={isPerMember ? "100" : "1999"}
                  />
                  <FormInput
                    name="durationDays"
                    label="Cycle (Days)"
                    type="number"
                    placeholder="30"
                  />
                  <FormInput
                    name="maxMembers"
                    label="Max Members"
                    type="number"
                    placeholder="Unlimited"
                  />
                </div>
                <FormInput
                  name="description"
                  label="Description (Optional)"
                  placeholder={
                    isPerMember
                      ? "₹100 per user (member + staff) / month"
                      : "Flat monthly SaaS fee"
                  }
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
                    {isMutating ? "Saving..." : "Save SaaS Plan"}
                  </Button>
                </div>
              </form>
            );
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
