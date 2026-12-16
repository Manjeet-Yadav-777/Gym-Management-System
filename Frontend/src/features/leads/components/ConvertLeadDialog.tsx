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
import { usePlans } from "@/features/plans/hooks/usePlans";
import { yupValidate } from "@/lib/yupAdapter";
import { useConvertLead } from "../hooks/useLeads";
import type { ConvertLeadInput, Lead } from "../types";

const convertSchema = yup.object({
  planId: yup.string().required("Membership plan is required"),
  totalFeeInr: yup
    .number()
    .transform((v, orig) => (orig === "" || orig === undefined ? undefined : v))
    .min(0, "Cannot be negative")
    .optional(),
  notes: yup.string().optional(),
});

const validate = yupValidate<ConvertLeadInput>(convertSchema);

export function ConvertLeadDialog({
  lead,
  trigger,
}: {
  lead: Lead;
  trigger?: ReactElement;
}) {
  const [open, setOpen] = useState(false);
  const { data: plans = [] } = usePlans();
  const { trigger: convertLead, isMutating, error } = useConvertLead();

  const planOptions = plans.map((p) => ({
    value: p.id,
    label: `${p.name} (₹${p.priceInr} / ${p.durationDays}d)`,
  }));

  const matchedPlan = lead.interestedPlan
    ? plans.find(
        (p) => p.name.toLowerCase() === lead.interestedPlan!.toLowerCase()
      )
    : undefined;

  const onSubmit = async (values: ConvertLeadInput) => {
    try {
      await convertLead({
        id: lead.id,
        payload: {
          planId: values.planId,
          totalFeeInr:
            values.totalFeeInr !== undefined &&
            String(values.totalFeeInr) !== ""
              ? Number(values.totalFeeInr)
              : undefined,
          notes: values.notes,
        },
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
            <Button
              size="icon-sm"
              variant="secondary"
              className="border border-zinc-300 dark:border-zinc-700"
              title="Convert to Member"
              aria-label="Convert to Member"
            >
              <Plus className="size-4" />
            </Button>
          )
        }
      />
      <DialogContent>
        <DialogHeader className="border-b pb-4">
          <DialogTitle>Convert {lead.fullName} to Member</DialogTitle>
          <DialogDescription>
            Assign a membership plan to create an active member with a QR pass.
          </DialogDescription>
        </DialogHeader>

        <FormErrorAlert error={error} />

        <Form<ConvertLeadInput>
          initialValues={{
            planId: matchedPlan?.id ?? "",
            notes: lead.notes ?? "",
          }}
          onSubmit={onSubmit}
          validate={validate}
          render={({ handleSubmit }) => (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormSelect
                  name="planId"
                  label="Membership Plan"
                  options={planOptions}
                  placeholder="Select a plan"
                />
                <FormInput
                  name="totalFeeInr"
                  label="Initial Fee (INR)"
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
                  {isMutating ? "Converting..." : "Convert to Member"}
                </Button>
              </div>
            </form>
          )}
        />
      </DialogContent>
    </Dialog>
  );
}
