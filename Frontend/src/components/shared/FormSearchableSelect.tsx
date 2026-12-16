import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { Field } from "react-final-form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useDebounce } from "@/hooks/useDebounce";
import type { SelectOption } from "./FormSelect";

type FormSearchableSelectProps = {
  name: string;
  label: string;
  options: SelectOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  isLoading?: boolean;
  emptyMessage?: string;
  onSearchChange?: (debouncedQuery: string) => void;
  validate?: (value: string | undefined) => string | undefined;
};

export function FormSearchableSelect({
  name,
  label,
  options,
  placeholder = "Select an option",
  searchPlaceholder = "Type to search...",
  isLoading = false,
  emptyMessage = "No matching results.",
  onSearchChange,
  validate,
}: FormSearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounce(query, 300);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    onSearchChange?.(debouncedQuery.trim());
  }, [debouncedQuery, onSearchChange]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filtered = onSearchChange
    ? options
    : options.filter((opt) =>
        opt.label.toLowerCase().includes(debouncedQuery.toLowerCase())
      );

  return (
    <Field name={name} validate={validate}>
      {({ input, meta }) => {
        const selected = options.find((opt) => opt.value === input.value);

        return (
          <div className="space-y-1.5" ref={containerRef}>
            <Label htmlFor={name}>{label}</Label>
            <div className="relative">
              <button
                id={name}
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                className="flex h-9 w-full items-center justify-between rounded-md border border-input bg-transparent px-3 py-1 text-left text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
              >
                <span
                  className={
                    selected
                      ? "truncate text-foreground"
                      : "text-muted-foreground"
                  }
                >
                  {selected ? selected.label : placeholder}
                </span>
                <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
              </button>

              {open && (
                <div className="absolute z-50 mt-1 w-full rounded-md border border-border bg-card p-2 shadow-lg">
                  <div className="relative mb-2">
                    <Search className="absolute top-2.5 left-2.5 size-3.5 text-muted-foreground" />
                    <Input
                      autoFocus
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={searchPlaceholder}
                      className="h-8 pl-8 text-xs"
                    />
                  </div>

                  <div className="max-h-48 overflow-y-auto">
                    {isLoading ? (
                      <p className="py-4 text-center text-xs text-muted-foreground">
                        Searching...
                      </p>
                    ) : filtered.length === 0 ? (
                      <p className="py-4 text-center text-xs text-muted-foreground">
                        {emptyMessage}
                      </p>
                    ) : (
                      filtered.map((opt) => {
                        const isSelected = opt.value === input.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              input.onChange(opt.value);
                              input.onBlur();
                              setOpen(false);
                            }}
                            className={`flex w-full items-center justify-between rounded-sm px-2.5 py-2 text-left text-xs transition-colors hover:bg-muted ${
                              isSelected ? "bg-muted font-medium" : ""
                            }`}
                          >
                            <span className="truncate">{opt.label}</span>
                            {isSelected && (
                              <Check className="size-3.5 shrink-0 text-primary" />
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
            {meta.touched && meta.error && (
              <p className="text-xs text-destructive">{meta.error}</p>
            )}
          </div>
        );
      }}
    </Field>
  );
}
