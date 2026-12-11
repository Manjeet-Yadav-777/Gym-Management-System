import { AuthShell } from "@/features/auth/components/AuthShell"
import { SignupForm } from "@/features/auth/components/SignupForm"

export default function Signup() {
  return (
    <AuthShell>
      <SignupForm />
    </AuthShell>
  )
}
