import type { ReactNode } from "react";
import { useId } from "react";

interface FieldRenderProps {
  id: string;
  describedBy?: string;
}

interface FormFieldProps {
  label: string;
  error?: string;
  className?: string;
  labelClassName?: string;
  children: (props: FieldRenderProps) => ReactNode;
}

/** A label, control and error message wired together with a generated id. */
export function FormField({
  label,
  error,
  className = "space-y-2",
  labelClassName,
  children,
}: FormFieldProps) {
  const id = useId();
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className={className}>
      <label htmlFor={id} className={labelClassName}>
        {label}
      </label>
      {children({ id, describedBy: errorId })}
      {error && (
        <p id={errorId} role="alert" className="text-red-500 text-xs">
          {error}
        </p>
      )}
    </div>
  );
}
