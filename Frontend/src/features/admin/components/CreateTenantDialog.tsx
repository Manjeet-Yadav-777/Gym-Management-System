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
import { useCreateTenantAdmin, useSaasPlans } from "../hooks/useAdmin";
import type { CreateTenantAdminInput } from "../types";

const schema = yup.object({
  gymName: yup.string().min(2, "Minimum 2 characters").required("Required"),
  city: yup.string().optional(),
  phone: yup.string().optional(),
  saasPlanId: yup.string().optional(),
  ownerName: yup.string().min(2, "Minimum 2 characters").required("Required"),
  email: yup.string().email("Enter a valid email").required("Required"),
  password: yup.string().min(6, "Minimum 6 characters").required("Required"),
});

const validate = yupValidate<CreateTenantAdminInput>(schema);

export function CreateTenantDialog() {
  const [open, setOpen] = useState(false);
  const { data: plans = [] } = useSaasPlans();
  const { trigger, isMutating, error } = useCreateTenantAdmin();

  const planOptions = plans.map((p) => ({
    value: p.id,
    label:
      p.billingType === "PER_MEMBER"
        ? `${p.name} (₹${p.priceInr}/user)`
        : `${p.name} (₹${p.priceInr.toLocaleString("en-IN")}/${p.durationDays}d)`,
  }));

  const onSubmit = async (values: CreateTenantAdminInput) => {
    try {
      await trigger({
        ...values,
        saasPlanId: values.saasPlanId || undefined,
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
            Create Gym
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader className="border-b pb-4">
          <DialogTitle>Onboard New Gym Workspace</DialogTitle>
          <DialogDescription>
            Create an isolated gym tenant and assign one of your SaaS plans.
          </DialogDescription>
        </DialogHeader>

        <FormErrorAlert error={error} />

        <Form<CreateTenantAdminInput>
          onSubmit={onSubmit}
          validate={validate}
          render={({ handleSubmit }) => (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormInput
                  name="gymName"
                  label="Gym Name"
                  placeholder="Oxyzen Gym"
                />
                <FormSelect
                  name="saasPlanId"
                  label="SaaS Plan"
                  options={planOptions}
                  placeholder="Free Trial (Default)"
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormInput name="city" label="City" placeholder="Delhi" />
                <FormInput
                  name="phone"
                  label="Phone"
                  placeholder="9876543210"
                />
              </div>
              <FormInput
                name="ownerName"
                label="Owner Name"
                placeholder="Rahul Verma"
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormInput
                  name="email"
                  label="Owner Email"
                  type="email"
                  placeholder="rahul@oxyzengym.in"
                />
                <FormInput
                  name="password"
                  label="Password"
                  type="password"
                  placeholder="••••••••"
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
                  {isMutating ? "Creating..." : "Create Gym"}
                </Button>
              </div>
            </form>
          )}
        />
      </DialogContent>
    </Dialog>
  );
}
