import { ValidationError, type AnyObjectSchema } from "yup";

export function yupValidate<T extends object>(schema: AnyObjectSchema) {
  return async (values: T): Promise<Record<string, string>> => {
    try {
      await schema.validate(values, { abortEarly: false });
      return {};
    } catch (err) {
      if (err instanceof ValidationError) {
        const errors: Record<string, string> = {};
        for (const issue of err.inner) {
          if (issue.path && !errors[issue.path]) {
            errors[issue.path] = issue.message;
          }
        }
        return errors;
      }
      return {};
    }
  };
}
