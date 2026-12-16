import { Field } from "react-final-form";
import { Label } from "@/components/ui/label";

export type SelectOption = {
  value: string;
  label: string;
};

type FormSelectProps = {
  name: string;
  label: string;
  options: SelectOption[];
  placeholder?: string;
  validate?: (value: string | undefined) => string | undefined;
};

export function FormSelect({
  name,
  label,
  options,
  placeholder = "Select an option",
  validate,
}: FormSelectProps) {
  return (
    <Field name={name} validate={validate}>
      {({ input, meta }) => (
        <div className="space-y-1.5">
          <Label htmlFor={name}>{label}</Label>
          <select
            {...input}
            id={name}
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30"
          >
            <option value="">{placeholder}</option>
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {meta.touched && meta.error && (
            <p className="text-xs text-destructive">{meta.error}</p>
          )}
        </div>
      )}
    </Field>
  );
}
