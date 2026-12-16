import { useState, type ReactElement } from "react";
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
import { useCreateExpense } from "../hooks/useExpenses";
import type { CreateExpenseInput } from "../types";

const schema = yup.object({
  title: yup.string().min(2, "Title is required").required("Title is required"),
  category: yup
    .string()
    .oneOf(["SALARY", "RENT", "UTILITIES", "MAINTENANCE", "OTHER"])
    .required("Category is required"),
  amountInr: yup
    .number()
    .typeError("Enter valid amount")
    .positive("Amount must be > 0")
    .integer("Must be a whole number")
    .required("Amount is required"),
  mode: yup
    .string()
    .oneOf(["UPI", "CASH", "CARD"])
    .required("Mode is required"),
  notes: yup.string().optional(),
});

const validate = yupValidate<CreateExpenseInput>(schema);

const categoryOptions = [
  { value: "SALARY", label: "Staff Salary" },
  { value: "RENT", label: "Gym Rent" },
  { value: "UTILITIES", label: "Electricity / Water / WiFi" },
  { value: "MAINTENANCE", label: "Equipment Maintenance" },
  { value: "OTHER", label: "Other Expense" },
];

const modeOptions = [
  { value: "UPI", label: "UPI" },
  { value: "CASH", label: "Cash" },
  { value: "CARD", label: "Card" },
];

type ExpenseFormDialogProps = {
  initialValues?: Partial<CreateExpenseInput>;
  dialogTitle?: string;
  trigger?: ReactElement;
};

export function ExpenseFormDialog({
  initialValues,
  dialogTitle = "Add Expense",
  trigger,
}: ExpenseFormDialogProps) {
  const [open, setOpen] = useState(false);
  const { trigger: createExpense, isMutating, error } = useCreateExpense();

  const onSubmit = async (values: CreateExpenseInput) => {
    try {
      await createExpense({
        ...values,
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
              Add Expense
            </Button>
          )
        }
      />
      <DialogContent>
        <DialogHeader className="border-b pb-4">
          <DialogTitle>{dialogTitle}</DialogTitle>
          <DialogDescription>
            Record staff salary, rent, utilities, or maintenance costs.
          </DialogDescription>
        </DialogHeader>

        <FormErrorAlert error={error} />

        <Form<CreateExpenseInput>
          key={`${open}-${initialValues?.staffUserId ?? ""}-${initialValues?.amountInr ?? ""}`}
          initialValues={{
            category: "OTHER",
            mode: "UPI",
            ...initialValues,
          }}
          onSubmit={onSubmit}
          validate={validate}
          render={({ handleSubmit }) => (
            <form onSubmit={handleSubmit} className="space-y-4">
              <FormInput
                name="title"
                label="Title"
                placeholder="Electricity Bill / Aman Salary"
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormSelect
                  name="category"
                  label="Category"
                  options={categoryOptions}
                />
                <FormInput
                  name="amountInr"
                  label="Amount (INR)"
                  type="number"
                  placeholder="5000"
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormSelect
                  name="mode"
                  label="Payment Mode"
                  options={modeOptions}
                />
                <FormInput
                  name="notes"
                  label="Notes (Optional)"
                  placeholder="December payout"
                />
              </div>
              <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isMutating}>
                  {isMutating ? "Saving..." : "Save Expense"}
                </Button>
              </div>
            </form>
          )}
        />
      </DialogContent>
    </Dialog>
  );
}
