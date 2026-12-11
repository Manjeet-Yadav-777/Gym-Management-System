import { Form } from "react-final-form"
import { Link } from "react-router-dom"
import * as yup from "yup"
import { FormErrorAlert } from "@/components/shared/FormErrorAlert"
import { FormInput } from "@/components/shared/FormInput"
import { Button } from "@/components/ui/button"
import { yupValidate } from "@/lib/yupAdapter"
import { useLogin } from "../hooks/useAuth"
import type { LoginInput } from "../types"

const loginSchema = yup.object({
  email: yup.string().email("Enter a valid email").required("Email is required"),
  password: yup.string().required("Password is required"),
})

const validate = yupValidate<LoginInput>(loginSchema)

export function LoginForm() {
  const { trigger, isMutating, error } = useLogin()

  const onSubmit = async (values: LoginInput) => {
    try {
      await trigger(values)
    } catch {
      return
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight">Welcome back</h1>
        <p className="text-sm text-muted-foreground">
          Sign in to manage members, plans, and daily collections.
        </p>
      </div>

      <FormErrorAlert error={error} />

      <Form<LoginInput>
        onSubmit={onSubmit}
        validate={validate}
        render={({ handleSubmit }) => (
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormInput
              name="email"
              label="Work Email"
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
              {isMutating ? "Signing in..." : "Sign in"}
            </Button>
          </form>
        )}
      />

      <p className="text-center text-sm text-muted-foreground">
        New gym owner?{" "}
        <Link to="/signup" className="font-medium text-primary hover:underline">
          Start your free trial
        </Link>
      </p>
    </div>
  )
}
