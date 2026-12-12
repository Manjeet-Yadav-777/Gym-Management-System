import { useState } from "react"
import { Form } from "react-final-form"
import * as yup from "yup"
import { FormErrorAlert } from "@/components/shared/FormErrorAlert"
import { FormInput } from "@/components/shared/FormInput"
import { PageHeader } from "@/components/shared/PageHeader"
import { Button } from "@/components/ui/button"
import {
  useChangePassword,
  useCurrentUser,
  useUpdateTenant,
} from "@/features/auth/hooks/useAuth"
import type {
  ChangePasswordInput,
  UpdateTenantInput,
} from "@/features/auth/types"
import { yupValidate } from "@/lib/yupAdapter"

const schema = yup.object({
  name: yup
    .string()
    .min(2, "Minimum 2 characters")
    .required("Gym name is required"),
  city: yup.string().optional(),
  phone: yup.string().optional(),
})

const validate = yupValidate<UpdateTenantInput>(schema)

type PasswordFormValues = {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}

const passwordSchema = yup.object({
  currentPassword: yup.string().required("Current password is required"),
  newPassword: yup
    .string()
    .min(6, "Minimum 6 characters")
    .required("New password is required"),
  confirmPassword: yup
    .string()
    .oneOf([yup.ref("newPassword")], "Passwords do not match")
    .required("Please confirm your new password"),
})

const validatePassword = yupValidate<PasswordFormValues>(passwordSchema)

export default function Settings() {
  const [saved, setSaved] = useState(false)
  const [passwordSaved, setPasswordSaved] = useState(false)
  const { data: me } = useCurrentUser()
  const { trigger, isMutating, error } = useUpdateTenant()
  const {
    trigger: changePassword,
    isMutating: isChangingPassword,
    error: passwordError,
  } = useChangePassword()

  const onSubmit = async (values: UpdateTenantInput) => {
    setSaved(false)
    try {
      await trigger(values)
      setSaved(true)
    } catch {
      return
    }
  }

  const onPasswordSubmit = async (
    values: PasswordFormValues,
    form: { reset: () => void }
  ) => {
    setPasswordSaved(false)
    try {
      const payload: ChangePasswordInput = {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      }
      await changePassword(payload)
      form.reset()
      setPasswordSaved(true)
    } catch {
      return
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Gym Settings"
        description="Manage your gym profile shown on Invoices, ID Cards, and Salary Slips."
      />

      <div className="grid max-w-4xl gap-6 lg:grid-cols-2">
        <div className="rounded-lg border bg-card p-6">
          <div className="mb-4">
            <h2 className="text-sm font-semibold">Gym Profile</h2>
            <p className="text-xs text-muted-foreground">
              Details printed on receipts and ID cards.
            </p>
          </div>
          <FormErrorAlert error={error} />
          {saved && (
            <div className="mb-4 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-500">
              Gym profile updated successfully.
            </div>
          )}

          <Form<UpdateTenantInput>
            key={me?.tenant?.id ?? "tenant"}
            initialValues={{
              name: me?.tenant?.name ?? "",
              city: me?.tenant?.city ?? "",
              phone: me?.tenant?.phone ?? "",
            }}
            onSubmit={onSubmit}
            validate={validate}
            render={({ handleSubmit }) => (
              <form onSubmit={handleSubmit} className="space-y-4">
                <FormInput
                  name="name"
                  label="Gym Name"
                  placeholder="Oxyzen Gym"
                />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormInput name="city" label="City" placeholder="Delhi" />
                  <FormInput
                    name="phone"
                    label="Contact Phone"
                    placeholder="9876543210"
                  />
                </div>
                <div className="flex justify-end border-t pt-4">
                  <Button type="submit" disabled={isMutating}>
                    {isMutating ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </form>
            )}
          />
        </div>

        <div className="rounded-lg border bg-card p-6">
          <div className="mb-4">
            <h2 className="text-sm font-semibold">Change Password</h2>
            <p className="text-xs text-muted-foreground">
              Update your account password anytime.
            </p>
          </div>
          <FormErrorAlert error={passwordError} />
          {passwordSaved && (
            <div className="mb-4 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-500">
              Password updated successfully.
            </div>
          )}

          <Form<PasswordFormValues>
            onSubmit={onPasswordSubmit}
            validate={validatePassword}
            render={({ handleSubmit }) => (
              <form onSubmit={handleSubmit} className="space-y-4">
                <FormInput
                  name="currentPassword"
                  label="Current Password"
                  type="password"
                  placeholder="••••••••"
                />
                <FormInput
                  name="newPassword"
                  label="New Password"
                  type="password"
                  placeholder="Minimum 6 characters"
                />
                <FormInput
                  name="confirmPassword"
                  label="Confirm New Password"
                  type="password"
                  placeholder="Re-enter new password"
                />
                <div className="flex justify-end border-t pt-4">
                  <Button type="submit" disabled={isChangingPassword}>
                    {isChangingPassword ? "Updating..." : "Update Password"}
                  </Button>
                </div>
              </form>
            )}
          />
        </div>
      </div>
    </div>
  )
}
