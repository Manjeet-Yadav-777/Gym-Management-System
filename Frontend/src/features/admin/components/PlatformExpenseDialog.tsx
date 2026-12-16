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
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { yupValidate } from "@/lib/yupAdapter";
import { useCreatePlatformExpense } from "../hooks/useAdmin";
import type { CreatePlatformExpenseInput } from "../types";

type FormValues = {
  title: string;
  category: "RENT" | "UTILITIES" | "MAINTENANCE" | "OTHER";
  amountInr: string;
  paymentMode: "CASH" | "UPI" | "CARD";
  notes: string;
};

const schema = yup.object({
  title: yup.string().trim().min(2, "Title is required").required("Required"),
  category: yup
    .string()
    .oneOf(["RENT", "UTILITIES", "MAINTENANCE", "OTHER"])
    .required("Required"),
  amountInr: yup
    .number()
    .typeError("Enter a valid amount")
    .positive("Amount must be positive")
    .required("Required"),
  paymentMode: yup.string().oneOf(["CASH", "UPI", "CARD"]).required("Required"),
  notes: yup.string().optional(),
});

const validate = yupValidate<FormValues>(schema);

export function PlatformExpenseDialog() {
  const [open, setOpen] = useState(false);
  const {
    trigger: createExpense,
    isMutating,
    error,
  } = useCreatePlatformExpense();

  const handleSubmit = async (values: FormValues) => {
    const payload: CreatePlatformExpenseInput = {
      title: values.title.trim(),
      category: values.category,
      amountInr: Number(values.amountInr),
      paymentMode: values.paymentMode,
      notes: values.notes.trim() || undefined,
    };
    await createExpense(payload);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant="outline" size="sm">
            <Plus className="size-3.5" />
            Log Platform Expense
          </Button>
        }
      />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Log Platform Expense</DialogTitle>
          <DialogDescription>
            Record server, cloud, marketing, or operational expenses for SaaS
            P&L.
          </DialogDescription>
        </DialogHeader>

        <Form<FormValues>
          onSubmit={handleSubmit}
          validate={validate}
          initialValues={{
            title: "",
            category: "UTILITIES",
            amountInr: "",
            paymentMode: "UPI",
            notes: "",
          }}
          render={({ handleSubmit: onSubmit }) => (
            <form onSubmit={onSubmit} className="space-y-4">
              <FormErrorAlert error={error} />

              <FormInput
                name="title"
                label="Expense Title"
                placeholder="e.g. Neon DB & Vercel Hosting"
              />

              <div className="grid grid-cols-2 gap-3">
                <FormSelect
                  name="category"
                  label="Category"
                  options={[
                    { value: "UTILITIES", label: "Cloud / Utilities" },
                    { value: "MAINTENANCE", label: "Maintenance" },
                    { value: "RENT", label: "Office / Infra" },
                    { value: "OTHER", label: "Marketing / Other" },
                  ]}
                />
                <FormSelect
                  name="paymentMode"
                  label="Payment Mode"
                  options={[
                    { value: "UPI", label: "UPI" },
                    { value: "CARD", label: "Card" },
                    { value: "CASH", label: "Cash" },
                  ]}
                />
              </div>

              <FormInput
                name="amountInr"
                label="Amount (₹)"
                type="number"
                placeholder="e.g. 1500"
              />

              <FormInput
                name="notes"
                label="Notes (optional)"
                placeholder="Optional reference..."
              />

              <DialogFooter>
                <Button type="submit" disabled={isMutating}>
                  {isMutating ? "Saving..." : "Save Expense"}
                </Button>
              </DialogFooter>
            </form>
          )}
        />
      </DialogContent>
    </Dialog>
  );
}
