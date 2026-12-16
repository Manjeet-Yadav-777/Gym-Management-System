import { useState } from "react";
import { Plus } from "lucide-react";
import { Form } from "react-final-form";
import * as yup from "yup";
import { FormErrorAlert } from "@/components/shared/FormErrorAlert";
import { FormInput } from "@/components/shared/FormInput";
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
import { useCreatePlan } from "../hooks/usePlans";
import type { CreatePlanInput } from "../types";

const planSchema = yup.object({
  name: yup
    .string()
    .min(2, "Minimum 2 characters")
    .required("Plan name is required"),
  durationDays: yup
    .number()
    .typeError("Enter valid days")
    .positive("Must be greater than 0")
    .integer("Must be a whole number")
    .required("Duration is required"),
  priceInr: yup
    .number()
    .typeError("Enter valid price")
    .min(0, "Cannot be negative")
    .integer("Must be a whole number")
    .required("Price is required"),
  description: yup.string().optional(),
});

const validate = yupValidate<CreatePlanInput>(planSchema);

export function PlanFormDialog() {
  const [open, setOpen] = useState(false);
  const { trigger, isMutating, error } = useCreatePlan();

  const onSubmit = async (values: CreatePlanInput) => {
    try {
      await trigger({
        ...values,
        durationDays: Number(values.durationDays),
        priceInr: Number(values.priceInr),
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
            Add Plan
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader className="border-b pb-4">
          <DialogTitle>Create Membership Plan</DialogTitle>
          <DialogDescription>
            Add a plan for your gym members (e.g. Monthly, Quarterly, Annual).
          </DialogDescription>
        </DialogHeader>

        <FormErrorAlert error={error} />

        <Form<CreatePlanInput>
          onSubmit={onSubmit}
          validate={validate}
          render={({ handleSubmit }) => (
            <form onSubmit={handleSubmit} className="space-y-4">
              <FormInput
                name="name"
                label="Plan Name"
                placeholder="Quarterly Transformation"
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormInput
                  name="durationDays"
                  label="Duration (Days)"
                  type="number"
                  placeholder="90"
                />
                <FormInput
                  name="priceInr"
                  label="Price (INR)"
                  type="number"
                  placeholder="3500"
                />
              </div>
              <FormInput
                name="description"
                label="Description (Optional)"
                placeholder="Includes cardio + strength training"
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
                  {isMutating ? "Saving..." : "Save Plan"}
                </Button>
              </div>
            </form>
          )}
        />
      </DialogContent>
    </Dialog>
  );
}
