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
import { useCreateStaff } from "../hooks/useStaff";
import type { CreateStaffInput } from "../types";

const schema = yup.object({
  name: yup
    .string()
    .min(2, "Minimum 2 characters")
    .required("Name is required"),
  email: yup
    .string()
    .email("Enter a valid email")
    .required("Email is required"),
  password: yup
    .string()
    .min(6, "Minimum 6 characters")
    .required("Password is required"),
  role: yup.string().oneOf(["MANAGER", "TRAINER"]).required("Role is required"),
  salaryInr: yup
    .number()
    .typeError("Enter valid salary")
    .min(0, "Cannot be negative")
    .integer("Must be a whole number")
    .required("Salary is required"),
});

const validate = yupValidate<CreateStaffInput>(schema);

const roleOptions = [
  { value: "MANAGER", label: "Manager / Receptionist" },
  { value: "TRAINER", label: "Trainer" },
];

export function StaffFormDialog() {
  const [open, setOpen] = useState(false);
  const { trigger, isMutating, error } = useCreateStaff();

  const onSubmit = async (values: CreateStaffInput) => {
    try {
      await trigger({
        ...values,
        salaryInr: Number(values.salaryInr || 0),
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
            Add Staff
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader className="border-b pb-4">
          <DialogTitle>Add Staff Member</DialogTitle>
          <DialogDescription>
            Create a login for your receptionist (Manager) or trainer.
          </DialogDescription>
        </DialogHeader>

        <FormErrorAlert error={error} />

        <Form<CreateStaffInput>
          initialValues={{ role: "MANAGER", salaryInr: 0 }}
          onSubmit={onSubmit}
          validate={validate}
          render={({ handleSubmit }) => (
            <form onSubmit={handleSubmit} className="space-y-4">
              <FormInput
                name="name"
                label="Full Name"
                placeholder="Aman Verma"
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormInput
                  name="email"
                  label="Email"
                  type="email"
                  placeholder="aman@ironfit.in"
                />
                <FormInput
                  name="salaryInr"
                  label="Monthly Salary (INR)"
                  type="number"
                  placeholder="15000"
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormInput
                  name="password"
                  label="Password"
                  type="password"
                  placeholder="••••••••"
                />
                <FormSelect name="role" label="Role" options={roleOptions} />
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
                  {isMutating ? "Creating..." : "Create Account"}
                </Button>
              </div>
            </form>
          )}
        />
      </DialogContent>
    </Dialog>
  );
}
