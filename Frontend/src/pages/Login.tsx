import { Field, Form } from "react-final-form"
import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

type LoginValues = {
  email: string
  password: string
}

const required = (value: string | undefined) =>
  value?.trim() ? undefined : "Required"

export default function Login() {
  const navigate = useNavigate()

  const onSubmit = (values: LoginValues) => {
    console.log("Login submit:", values)
    navigate("/")
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm space-y-6 rounded-xl border bg-card p-6 shadow-sm">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold">Login</h1>
          <p className="text-sm text-muted-foreground">
            Sign in to your Gym Management account.
          </p>
        </div>

        <Form<LoginValues>
          onSubmit={onSubmit}
          render={({ handleSubmit, submitting }) => (
            <form onSubmit={handleSubmit} className="space-y-4">
              <Field name="email" validate={required}>
                {({ input, meta }) => (
                  <div className="space-y-1.5">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      {...input}
                      id="email"
                      type="email"
                      placeholder="admin@gym.com"
                    />
                    {meta.touched && meta.error && (
                      <p className="text-xs text-destructive">{meta.error}</p>
                    )}
                  </div>
                )}
              </Field>

              <Field name="password" validate={required}>
                {({ input, meta }) => (
                  <div className="space-y-1.5">
                    <Label htmlFor="password">Password</Label>
                    <Input
                      {...input}
                      id="password"
                      type="password"
                      placeholder="••••••••"
                    />
                    {meta.touched && meta.error && (
                      <p className="text-xs text-destructive">{meta.error}</p>
                    )}
                  </div>
                )}
              </Field>

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? "Signing in..." : "Sign in"}
              </Button>
            </form>
          )}
        />
      </div>
    </div>
  )
}
