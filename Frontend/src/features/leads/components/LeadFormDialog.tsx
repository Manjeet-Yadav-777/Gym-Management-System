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
import { useCreateLead, useUpdateLead } from "../hooks/useLeads";
import type { CreateLeadInput, Lead, LeadSource, LeadStatus } from "../types";

type LeadFormValues = CreateLeadInput;

const leadSchema = yup.object({
  fullName: yup
    .string()
    .min(2, "Minimum 2 characters")
    .required("Full name is required"),
  phone: yup
    .string()
    .matches(/^\d{10,15}$/, "Enter a valid 10-15 digit phone number")
    .required("Phone number is required"),
  email: yup.string().email("Enter a valid email").optional(),
  source: yup.string().required("Source is required"),
  status: yup.string().required("Status is required"),
  interestedPlan: yup.string().optional(),
  followUpDate: yup.string().optional(),
  notes: yup.string().optional(),
});

const validate = yupValidate<LeadFormValues>(leadSchema);

const sourceOptions: Array<{ value: LeadSource; label: string }> = [
  { value: "WALK_IN", label: "Walk-in" },
  { value: "INSTAGRAM", label: "Instagram Ad / DM" },
  { value: "FACEBOOK", label: "Facebook Ad" },
  { value: "WHATSAPP", label: "WhatsApp" },
  { value: "REFERRAL", label: "Referral" },
  { value: "WEBSITE", label: "Website" },
  { value: "OTHER", label: "Other" },
];

const statusOptions: Array<{ value: LeadStatus; label: string }> = [
  { value: "NEW", label: "New" },
  { value: "CONTACTED", label: "Contacted" },
  { value: "TRIAL", label: "In Trial" },
  { value: "CONVERTED", label: "Converted" },
  { value: "LOST", label: "Lost" },
];

type LeadFormDialogProps = {
  lead?: Lead;
  trigger?: ReactElement;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export function LeadFormDialog({
  lead,
  trigger,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
}: LeadFormDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = controlledOnOpenChange ?? setInternalOpen;
  const isEdit = Boolean(lead);
  const { data: plans = [] } = usePlans();
  const {
    trigger: createLead,
    isMutating: isCreating,
    error: createError,
  } = useCreateLead();
  const {
    trigger: updateLead,
    isMutating: isUpdating,
    error: updateError,
  } = useUpdateLead();

  const isMutating = isCreating || isUpdating;
  const error = isEdit ? updateError : createError;

  const planOptions = plans.map((p) => ({
    value: p.name,
    label: `${p.name} (₹${p.priceInr})`,
  }));

  const onSubmit = async (values: LeadFormValues) => {
    try {
      if (isEdit && lead) {
        await updateLead({
          id: lead.id,
          payload: {
            fullName: values.fullName,
            phone: values.phone,
            email: values.email ?? "",
            source: values.source,
            status: values.status,
            interestedPlan: values.interestedPlan ?? "",
            followUpDate: values.followUpDate || null,
            notes: values.notes ?? "",
          },
        });
      } else {
        await createLead(values);
      }
      setOpen(false);
    } catch {
      return;
    }
  };

  const isControlled = controlledOpen !== undefined;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {(!isControlled || trigger) && (
        <DialogTrigger
          render={
            trigger ?? (
              <Button size="sm">
                <Plus className="size-4" />
                Add Lead
              </Button>
            )
          }
        />
      )}
      <DialogContent>
        <DialogHeader className="border-b pb-4">
          <DialogTitle>{isEdit ? "Edit Lead" : "Add New Lead"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update enquiry status, follow-up date, or notes."
              : "Log a walk-in, ad, or referral enquiry to track follow-ups."}
          </DialogDescription>
        </DialogHeader>

        <FormErrorAlert error={error} />

        <Form<LeadFormValues>
          initialValues={
            lead
              ? {
                  fullName: lead.fullName,
                  phone: lead.phone,
                  email: lead.email ?? "",
                  source: lead.source,
                  status: lead.status,
                  interestedPlan: lead.interestedPlan ?? "",
                  followUpDate: lead.followUpDate
                    ? new Date(lead.followUpDate).toISOString().slice(0, 10)
                    : "",
                  notes: lead.notes ?? "",
                }
              : {
                  fullName: "",
                  phone: "",
                  email: "",
                  source: "WALK_IN",
                  status: "NEW",
                  interestedPlan: "",
                  followUpDate: "",
                  notes: "",
                }
          }
          onSubmit={onSubmit}
          validate={validate}
          render={({ handleSubmit }) => (
            <form onSubmit={handleSubmit} className="space-y-4">
              <FormInput
                name="fullName"
                label="Full Name"
                placeholder="Aman Verma"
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
                  placeholder="aman@gmail.com"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormSelect
                  name="source"
                  label="Lead Source"
                  options={sourceOptions}
                />
                <FormSelect
                  name="status"
                  label="Status"
                  options={statusOptions}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormSelect
                  name="interestedPlan"
                  label="Interested Plan (Optional)"
                  options={planOptions}
                  placeholder="Select plan"
                />
                <FormInput
                  name="followUpDate"
                  label="Follow-up Date (Optional)"
                  type="date"
                />
              </div>

              <FormInput
                name="notes"
                label="Notes (Optional)"
                placeholder="Wants evening batch + fat loss program"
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
                  {isMutating
                    ? "Saving..."
                    : isEdit
                      ? "Save Changes"
                      : "Add Lead"}
                </Button>
              </div>
            </form>
          )}
        />
      </DialogContent>
    </Dialog>
  );
}
