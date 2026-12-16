import { useState } from "react";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { Form } from "react-final-form";
import * as yup from "yup";
import { FormErrorAlert } from "@/components/shared/FormErrorAlert";
import { FormInput } from "@/components/shared/FormInput";
import { Button } from "@/components/ui/button";
import { yupValidate } from "@/lib/yupAdapter";
import {
  useForgotPassword,
  useLogin,
  useResetPassword,
} from "../hooks/useAuth";
import type { LoginInput } from "../types";

type AuthView = "login" | "forgot" | "reset";

const loginSchema = yup.object({
  email: yup
    .string()
    .email("Enter a valid email")
    .required("Email is required"),
  password: yup.string().required("Password is required"),
});

const forgotSchema = yup.object({
  email: yup
    .string()
    .email("Enter a valid email")
    .required("Email is required"),
});

const resetSchema = yup.object({
  token: yup.string().required("Reset token is required"),
  newPassword: yup
    .string()
    .min(6, "Minimum 6 characters")
    .required("New password is required"),
});

const validateLogin = yupValidate<LoginInput>(loginSchema);
const validateForgot = yupValidate<{ email: string }>(forgotSchema);
const validateReset = yupValidate<{ token: string; newPassword: string }>(
  resetSchema
);

export function LoginForm() {
  const [view, setView] = useState<AuthView>("login");
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [prefilledToken, setPrefilledToken] = useState("");

  const {
    trigger: login,
    isMutating: isLoggingIn,
    error: loginError,
  } = useLogin();
  const {
    trigger: forgotPassword,
    isMutating: isSendingReset,
    error: forgotError,
  } = useForgotPassword();
  const {
    trigger: resetPassword,
    isMutating: isResetting,
    error: resetError,
  } = useResetPassword();

  const handleLogin = async (values: LoginInput) => {
    try {
      await login(values);
    } catch {
      return;
    }
  };

  const handleForgot = async (values: { email: string }) => {
    try {
      const res = await forgotPassword(values);
      setResetMessage(res.message);
      if (res.devResetToken) {
        setPrefilledToken(res.devResetToken);
      }
      setView("reset");
    } catch {
      return;
    }
  };

  const handleReset = async (values: {
    token: string;
    newPassword: string;
  }) => {
    try {
      await resetPassword(values);
      setResetMessage("Password updated! Sign in with your new password.");
      setPrefilledToken("");
      setView("login");
    } catch {
      return;
    }
  };

  if (view === "forgot") {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">Forgot password</h1>
          <p className="text-sm text-muted-foreground">
            Enter your work email to receive a password reset token.
          </p>
        </div>

        <FormErrorAlert error={forgotError} />

        <Form<{ email: string }>
          onSubmit={handleForgot}
          validate={validateForgot}
          render={({ handleSubmit }) => (
            <form onSubmit={handleSubmit} className="space-y-5">
              <FormInput
                name="email"
                label="Work Email"
                type="email"
                placeholder="owner@dumblebee.in"
              />
              <Button
                type="submit"
                className="h-10 w-full"
                disabled={isSendingReset}
              >
                {isSendingReset ? "Sending..." : "Continue"}
              </Button>
            </form>
          )}
        />

        <button
          type="button"
          onClick={() => setView("login")}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Back to sign in
        </button>
      </div>
    );
  }

  if (view === "reset") {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">Reset password</h1>
          <p className="text-sm text-muted-foreground">
            Enter your reset token and choose a new password.
          </p>
        </div>

        {resetMessage && (
          <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-500">
            {resetMessage}
          </div>
        )}

        <FormErrorAlert error={resetError} />

        <Form<{ token: string; newPassword: string }>
          key={prefilledToken}
          initialValues={{ token: prefilledToken, newPassword: "" }}
          onSubmit={handleReset}
          validate={validateReset}
          render={({ handleSubmit }) => (
            <form onSubmit={handleSubmit} className="space-y-5">
              <FormInput
                name="token"
                label="Reset Token"
                placeholder="Paste reset token"
              />
              <FormInput
                name="newPassword"
                label="New Password"
                type="password"
                placeholder="Minimum 6 characters"
              />
              <Button
                type="submit"
                className="h-10 w-full"
                disabled={isResetting}
              >
                {isResetting ? "Resetting..." : "Update Password"}
              </Button>
            </form>
          )}
        />

        <button
          type="button"
          onClick={() => {
            setResetMessage(null);
            setView("login");
          }}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Back to sign in
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">Welcome back</h1>
        <p className="text-sm text-muted-foreground">
          Sign in to manage your gym workspace.
        </p>
      </div>

      {resetMessage && (
        <div className="flex items-center gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-500">
          <CheckCircle2 className="size-4 shrink-0" />
          <span>{resetMessage}</span>
        </div>
      )}

      <FormErrorAlert error={loginError} />

      <Form<LoginInput>
        onSubmit={handleLogin}
        validate={validateLogin}
        render={({ handleSubmit }) => (
          <form onSubmit={handleSubmit} className="space-y-5">
            <FormInput
              name="email"
              label="Work Email"
              type="email"
              placeholder="owner@ironfit.in"
            />
            <div className="space-y-1.5">
              <FormInput
                name="password"
                label="Password"
                type="password"
                placeholder="••••••••"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setResetMessage(null);
                    setView("forgot");
                  }}
                  className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  Forgot password?
                </button>
              </div>
            </div>
            <Button
              type="submit"
              className="h-10 w-full"
              disabled={isLoggingIn}
            >
              {isLoggingIn ? "Signing in..." : "Sign in"}
            </Button>
          </form>
        )}
      />
    </div>
  );
}
