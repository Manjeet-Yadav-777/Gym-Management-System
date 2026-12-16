import { getApiErrorMessage } from "@/lib/apiClient";

type FormErrorAlertProps = {
  error: unknown;
};

export function FormErrorAlert({ error }: FormErrorAlertProps) {
  if (!error) return null;

  return (
    <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
      {getApiErrorMessage(error)}
    </div>
  );
}
