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
import { useCreateMember, useUpdateMember } from "../hooks/useMembers";
import type {
  CreateMemberInput,
  Member,
  MemberStatus,
  UpdateMemberInput,
} from "../types";

type MemberFormValues = CreateMemberInput & { status?: MemberStatus };

const baseMemberFields = {
  fullName: yup
    .string()
    .min(2, "Minimum 2 characters")
    .required("Full name is required"),
  phone: yup
    .string()
    .matches(/^\d{10,15}$/, "Enter a valid 10-digit phone number")
    .required("Phone number is required"),
  email: yup.string().email("Enter a valid email").optional(),
  totalFeeInr: yup
    .number()
    .transform((v, orig) => (orig === "" || orig === undefined ? undefined : v))
    .min(0, "Cannot be negative")
    .optional(),
  status: yup.string().oneOf(["ACTIVE", "FROZEN", "EXPIRED"]).optional(),
  notes: yup.string().optional(),
};

const createMemberSchema = yup.object({
  ...baseMemberFields,
  planId: yup.string().required("Membership plan is required"),
});

const editMemberSchema = yup.object({
  ...baseMemberFields,
  planId: yup.string().optional(),
});

const validateCreate = yupValidate<MemberFormValues>(createMemberSchema);
const validateEdit = yupValidate<MemberFormValues>(editMemberSchema);

const statusOptions = [
  { value: "ACTIVE", label: "Active" },
  { value: "FROZEN", label: "Frozen (Paused)" },
  { value: "EXPIRED", label: "Expired" },
];

type MemberFormDialogProps = {
  member?: Member;
  trigger?: ReactElement;
};

export function MemberFormDialog({ member, trigger }: MemberFormDialogProps) {
  const [open, setOpen] = useState(false);
  const isEdit = Boolean(member);
  const { data: plans = [] } = usePlans();
  const {
    trigger: createMember,
    isMutating: isCreating,
    error: createError,
  } = useCreateMember();
  const {
    trigger: updateMember,
    isMutating: isUpdating,
    error: updateError,
  } = useUpdateMember();

  const isMutating = isCreating || isUpdating;
  const error = isEdit ? updateError : createError;

  const planOptions = plans.map((p) => ({
    value: p.id,
    label: `${p.name} (₹${p.priceInr} / ${p.durationDays}d)`,
  }));

  const onSubmit = async (values: MemberFormValues) => {
    try {
      if (isEdit && member) {
        const payload: UpdateMemberInput = {
          fullName: values.fullName,
          phone: values.phone,
          email: values.email || "",
          status: values.status ?? member.status,
          notes: values.notes ?? "",
        };
        await updateMember({ id: member.id, payload });
      } else {
        await createMember({
          ...values,
          totalFeeInr:
            values.totalFeeInr !== undefined &&
            String(values.totalFeeInr) !== ""
              ? Number(values.totalFeeInr)
              : undefined,
        });
      }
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
              Add Member
            </Button>
          )
        }
      />
      <DialogContent>
        <DialogHeader className="border-b pb-4">
          <DialogTitle>{isEdit ? "Edit Member" : "Add New Member"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update member details or freeze/activate membership."
              : "Register member with plan & fee. Log payments from Payments page."}
          </DialogDescription>
        </DialogHeader>

        <FormErrorAlert error={error} />

        <Form<MemberFormValues>
          initialValues={
            member
              ? {
                  fullName: member.fullName,
                  phone: member.phone,
                  email: member.email ?? "",
                  status: member.status,
                  notes: member.notes ?? "",
                }
              : undefined
          }
          onSubmit={onSubmit}
          validate={isEdit ? validateEdit : validateCreate}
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

              {isEdit ? (
                <FormSelect
                  name="status"
                  label="Membership Status"
                  options={statusOptions}
                />
              ) : (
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
              )}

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
                  {isMutating
                    ? "Saving..."
                    : isEdit
                      ? "Save Changes"
                      : "Add Member"}
                </Button>
              </div>
            </form>
          )}
        />
      </DialogContent>
    </Dialog>
  );
}
