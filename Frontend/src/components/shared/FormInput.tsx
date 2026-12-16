import { Field } from "react-final-form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type FormInputProps = {
  name: string;
  label: string;
  type?: string;
  placeholder?: string;
  validate?: (value: string | undefined) => string | undefined;
};

export function FormInput({
  name,
  label,
  type = "text",
  placeholder,
  validate,
}: FormInputProps) {
  return (
    <Field name={name} validate={validate}>
      {({ input, meta }) => (
        <div className="space-y-1.5">
          <Label htmlFor={name}>{label}</Label>
          <Input
            {...input}
            id={name}
            type={type}
            placeholder={placeholder}
            onWheel={
              type === "number" ? (e) => e.currentTarget.blur() : undefined
            }
          />
          {meta.touched && meta.error && (
            <p className="text-xs text-destructive">{meta.error}</p>
          )}
        </div>
      )}
    </Field>
  );
}
