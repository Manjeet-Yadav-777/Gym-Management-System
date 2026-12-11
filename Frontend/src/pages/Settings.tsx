import { useState } from "react"
import { Form } from "react-final-form"
import * as yup from "yup"
import { FormErrorAlert } from "@/components/shared/FormErrorAlert"
import { FormInput } from "@/components/shared/FormInput"
import { PageHeader } from "@/components/shared/PageHeader"
import { Button } from "@/components/ui/button"
import { useCurrentUser, useUpdateTenant } from "@/features/auth/hooks/useAuth"
import type { UpdateTenantInput } from "@/features/auth/types"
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

export default function Settings() {
  const [saved, setSaved] = useState(false)
  const { data: me } = useCurrentUser()
  const { trigger, isMutating, error } = useUpdateTenant()

  const onSubmit = async (values: UpdateTenantInput) => {
    setSaved(false)
    try {
      await trigger(values)
      setSaved(true)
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

      <div className="max-w-lg rounded-lg border bg-card p-6">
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
    </div>
  )
}
