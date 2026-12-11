import { Form } from "react-final-form"
import { Link } from "react-router-dom"
import * as yup from "yup"
import { FormErrorAlert } from "@/components/shared/FormErrorAlert"
import { FormInput } from "@/components/shared/FormInput"
import { Button } from "@/components/ui/button"
import { yupValidate } from "@/lib/yupAdapter"
import { useSignup } from "../hooks/useAuth"
import type { SignupInput } from "../types"

const signupSchema = yup.object({
  gymName: yup
    .string()
    .min(2, "Minimum 2 characters")
    .required("Gym name is required"),
  city: yup.string().optional(),
  phone: yup
    .string()
    .matches(/^(\d{10,15})?$/, "Enter a valid phone number")
    .optional(),
  ownerName: yup
    .string()
    .min(2, "Minimum 2 characters")
    .required("Owner name is required"),
  email: yup.string().email("Enter a valid email").required("Email is required"),
  password: yup
    .string()
    .min(6, "Minimum 6 characters")
    .required("Password is required"),
})

const validate = yupValidate<SignupInput>(signupSchema)

export function SignupForm() {
  const { trigger, isMutating, error } = useSignup()

  const onSubmit = async (values: SignupInput) => {
    try {
      await trigger(values)
    } catch {
      return
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight">
          Create your gym workspace
        </h1>
        <p className="text-sm text-muted-foreground">
          Get your gym online in 60 seconds with a 14-day free trial.
        </p>
      </div>

      <FormErrorAlert error={error} />

      <Form<SignupInput>
        onSubmit={onSubmit}
        validate={validate}
        render={({ handleSubmit }) => (
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormInput
              name="gymName"
              label="Gym Name"
              placeholder="IronFit Gym & Studio"
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
              placeholder="Manjeet Yadav"
            />
            <FormInput
              name="email"
              label="Email"
              type="email"
              placeholder="owner@ironfit.in"
            />
            <FormInput
              name="password"
              label="Password"
              type="password"
              placeholder="••••••••"
            />
            <Button type="submit" className="h-9 w-full" disabled={isMutating}>
              {isMutating ? "Creating workspace..." : "Create Gym Workspace"}
            </Button>
          </form>
        )}
      />

      <p className="text-center text-sm text-muted-foreground">
        Already have a workspace?{" "}
        <Link to="/login" className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  )
}
